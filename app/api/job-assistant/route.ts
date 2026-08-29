import { NextResponse } from "next/server";

type RequestBody = {
  question: string;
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
    const body =
      (await request.json()) as RequestBody;

    // ======================================================
    // VALIDATE REQUEST
    // ======================================================

    if (
      !body.question?.trim() ||
      !body.job ||
      !body.profile
    ) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Question, job and profile are required.",
        },
        { status: 400 }
      );
    }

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
${body.profile.full_name || "Not provided"}

Target role:
${body.profile.target_role || "Not provided"}

Location:
${body.profile.location || "Not provided"}

Experience:
${body.profile.years_experience || "Not provided"}

Skills:
${
  (body.profile.skills || []).join(", ") ||
  "Not provided"
}

Professional summary:
${body.profile.summary || "Not provided"}

Experience:
${JSON.stringify(
  body.profile.experience || [],
  null,
  2
)}

Projects:
${JSON.stringify(
  body.profile.projects || [],
  null,
  2
)}

Education:
${JSON.stringify(
  body.profile.education || [],
  null,
  2
)}


JOB

Title:
${body.job.title}

Location:
${body.job.location || "Not provided"}

Work type:
${body.job.work_type || "Not provided"}

Experience required:
${body.job.experience || "Not provided"}

Salary:
${body.job.salary || "Not provided"}

Required skills:
${
  (body.job.skills || []).join(", ") ||
  "Not specifically listed"
}

Description:
${body.job.description}


CANDIDATE QUESTION

${body.question.trim()}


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