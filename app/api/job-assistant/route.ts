import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/supabase-server";

type RequestBody = {
  question: string;
  jobId: number;
  job: {
    title: string;
    description: string;
    location?: string | null;
    work_type?: string | null;
    experience?: string | null;
    skills?: string[] | null;
    salary?: string | null;
  };
  profile: {
    full_name?: string | null;
    target_role?: string | null;
    skills?: string[] | null;
    location?: string | null;
    summary?: string | null;
    years_experience?: string | null;
    projects?: unknown;
    experience?: unknown;
    education?: unknown;
  };
};

export async function POST(
  request: Request
) {
  try {
    const body = (await request.json()) as Partial<RequestBody>;

    const jobId = Number(body.jobId);

    if (
      typeof body.question !== "string" ||
      !body.question.trim() ||
      body.question.length > 2000 ||
      !Number.isSafeInteger(jobId) ||
      jobId <= 0
    ) {
      return NextResponse.json(
        { success: false, error: "A question and valid jobId are required." },
        { status: 400 }
      );
    }

    const {
      supabase,
      user,
      error: authError,
    } = await getAuthenticatedUser();

    if (authError || !user) {
      return NextResponse.json(
        { success: false, error: "Authentication required." },
        { status: 401 }
      );
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("id, role, full_name, target_role, skills, location, summary, years_experience, projects, experience, education")
      .eq("id", user.id)
      .single();

    if (profileError || !profile || profile.role !== "candidate") {
      return NextResponse.json(
        { success: false, error: "Only authenticated candidates can use the job assistant." },
        { status: 403 }
      );
    }

    const { data: job, error: jobError } = await supabase
      .from("jobs")
      .select("id, title, description, location, work_type, experience, skills, salary, status")
      .eq("id", jobId)
      .eq("status", "active")
      .single();

    if (jobError || !job) {
      return NextResponse.json(
        { success: false, error: "This job is unavailable." },
        { status: 404 }
      );
    }

    // The prompt uses database-owned profile/job data. Client-supplied
    // profile and job objects are deliberately ignored.
    const trustedBody = {
      question: body.question.trim(),
      job,
      profile,
    };

    // ======================================================
    // GEMINI API KEY
    // ======================================================

    const apiKey =
      process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        {
          success: false,
          error:
            "GEMINI_API_KEY is not configured.",
        },
        { status: 500 }
      );
    }

    // ======================================================
    // PROMPT
    // ======================================================

    const prompt = `
You are the AI Job Assistant inside a modern job-search platform.

Your purpose is to help a candidate understand a specific job,
prepare for it, and understand how their current profile relates
to the role.

Use ONLY the candidate profile and job information provided below.

Do NOT:
- invent skills or experience
- claim the candidate has experience they do not have
- make hiring decisions
- exaggerate the candidate's suitability
- use Markdown formatting

Be practical, specific, and personalized.

CANDIDATE PROFILE

Name:
${trustedBody.profile.full_name || "Not provided"}

Target role:
${trustedBody.profile.target_role || "Not provided"}

Location:
${trustedBody.profile.location || "Not provided"}

Experience:
${trustedBody.profile.years_experience || "Not provided"}

Skills:
${
  (trustedBody.profile.skills || []).join(", ") ||
  "Not provided"
}

Professional summary:
${trustedBody.profile.summary || "Not provided"}

Experience:
${JSON.stringify(
  trustedBody.profile.experience || [],
  null,
  2
)}

Projects:
${JSON.stringify(
  trustedBody.profile.projects || [],
  null,
  2
)}

Education:
${JSON.stringify(
  trustedBody.profile.education || [],
  null,
  2
)}


JOB

Title:
${trustedBody.job.title}

Location:
${trustedBody.job.location || "Not provided"}

Work type:
${trustedBody.job.work_type || "Not provided"}

Experience required:
${trustedBody.job.experience || "Not provided"}

Salary:
${trustedBody.job.salary || "Not provided"}

Required skills:
${
  (trustedBody.job.skills || []).join(", ") ||
  "Not specifically listed"
}

Description:
${trustedBody.job.description}


CANDIDATE QUESTION

${trustedBody.question}


INSTRUCTIONS

Answer the candidate's question directly.

When appropriate, cover these four areas:

1. What the role is looking for
2. How the candidate currently matches
3. What the candidate should prepare
4. Specific next steps

Do not force all four sections when they are not relevant.

Use short paragraphs and numbered points when useful.

Use plain text only.
Do not use Markdown bold.
Do not use Markdown headings.
Do not use ###.
Do not use ---.
Do not use code blocks.
Do not use decorative symbols.

Keep the response complete but reasonably concise.
Finish the answer rather than stopping halfway through.
`;

    // ======================================================
    // MODEL
    // ======================================================

    const model =
      process.env.GEMINI_MODEL ||
      "gemini-3.6-flash";

    // ======================================================
    // GEMINI REQUEST
    // ======================================================

    const response =
      await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: {
            "Content-Type":
              "application/json",
          },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text: prompt,
                  },
                ],
              },
            ],
            generationConfig: {
              temperature: 0.3,
              maxOutputTokens: 1800,
            },
          }),
        }
      );

    const data =
      await response.json();

    // ======================================================
    // GEMINI ERROR
    // ======================================================

    if (!response.ok) {
      console.error(
        "Gemini job assistant error:",
        data
      );

      return NextResponse.json(
        {
          success: false,
          error:
            data?.error?.message ||
            "Gemini request failed.",
        },
        { status: response.status }
      );
    }

    // ======================================================
    // READ CANDIDATE
    // ======================================================

    const candidate =
      data?.candidates?.[0];

    // Useful for debugging truncated responses
    console.log(
      "Gemini finish reason:",
      candidate?.finishReason
    );

    // ======================================================
    // EXTRACT TEXT
    // ======================================================

    const answer =
      candidate?.content?.parts
        ?.map(
          (part: {
            text?: string;
          }) => part.text || ""
        )
        .join("")
        .trim();

    if (!answer) {
      console.error(
        "Gemini returned no text:",
        data
      );

      return NextResponse.json(
        {
          success: false,
          error:
            "Gemini returned an empty response.",
        },
        { status: 500 }
      );
    }

    // ======================================================
    // CLEAN MARKDOWN JUST IN CASE
    // ======================================================

    const cleanedAnswer =
      answer
        .replace(/\*\*/g, "")
        .replace(/^###\s*/gm, "")
        .replace(/^##\s*/gm, "")
        .replace(/^#\s*/gm, "")
        .replace(/^---\s*$/gm, "")
        .trim();

    // ======================================================
    // SUCCESS
    // ======================================================

    return NextResponse.json({
      success: true,
      answer: cleanedAnswer,
    });
  } catch (error) {
    console.error(
      "Job assistant route error:",
      error
    );

    return NextResponse.json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Something went wrong.",
      },
      { status: 500 }
    );
  }
}