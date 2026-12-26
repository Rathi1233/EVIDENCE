import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getAuthenticatedUser } from "@/lib/supabase-server";

const MODEL = "gemini-3.6-flash";

function getServerSupabase() {
  const url =
    process.env.NEXT_PUBLIC_SUPABASE_URL;

  const serviceKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL is missing."
    );
  }

  if (!serviceKey) {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY is missing from .env.local."
    );
  }

  return createClient(
    url,
    serviceKey,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  );
}

export async function POST(request: Request) {
  try {
    const {
      supabase: userSupabase,
      user,
      error: authError,
    } = await getAuthenticatedUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "You must be signed in to evaluate an application." },
        { status: 401 }
      );
    }

    const { data: profile, error: profileError } = await userSupabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profileError || !profile || profile.role !== "candidate") {
      return NextResponse.json(
        { error: "Only candidate accounts can trigger their own assessment evaluation." },
        { status: 403 }
      );
    }

    // Use the service role only after authentication. The key remains
    // server-side and is never sent to the browser.
    const supabase = getServerSupabase();

    const geminiKey =
      process.env.GEMINI_API_KEY;

    if (!geminiKey) {
      return NextResponse.json(
        {
          error:
            "GEMINI_API_KEY is missing from .env.local.",
        },
        { status: 500 }
      );
    }

    const ai = new GoogleGenAI({
      apiKey: geminiKey,
    });

    // ------------------------------------------------
    // 2. READ APPLICATION ID
    // ------------------------------------------------

    const body =
      await request.json();

    const applicationId = Number(body?.applicationId);

    if (!Number.isSafeInteger(applicationId) || applicationId <= 0) {
      return NextResponse.json(
        { error: "A valid applicationId is required." },
        { status: 400 }
      );
    }

    // ------------------------------------------------
    // 3. GET APPLICATION
    // ------------------------------------------------

    const {
      data: application,
      error: applicationError,
    } = await supabase
      .from("applications")
      .select(
        "id, job_id, candidate_id, status"
      )
      .eq("id", applicationId)
      .single();

    if (applicationError) {
      console.error(
        "Application query error:",
        applicationError
      );

      return NextResponse.json(
        {
          error:
            `Application query failed: ${applicationError.message}`,
        },
        { status: 500 }
      );
    }

    if (!application) {
      return NextResponse.json(
        {
          error:
            `Application ${applicationId} was not found.`,
        },
        { status: 404 }
      );
    }

    if (application.status === "evaluated") {
      return NextResponse.json(
        { error: "This application has already been evaluated." },
        { status: 409 }
      );
    }

    if (application.status !== "assessment") {
      return NextResponse.json(
        { error: "The candidate must submit the assessment before evaluation." },
        { status: 409 }
      );
    }

    // Verify that this session belongs to the candidate on the application
    // or to the company that owns the job.
    const { data: job, error: jobError } = await supabase
      .from("jobs")
      .select("id, company_id")
      .eq("id", application.job_id)
      .single();

    if (jobError || !job) {
      console.error("Application job lookup failed:", jobError);
      return NextResponse.json(
        { error: "The job for this application could not be found." },
        { status: 404 }
      );
    }

    const isApplicationCandidate =
      profile.role === "candidate" && application.candidate_id === user.id;
    const isOwningCompany =
      profile.role === "company" && job.company_id === user.id;

    if (!isApplicationCandidate && !isOwningCompany) {
      return NextResponse.json(
        { error: "You are not authorised to evaluate this application." },
        { status: 403 }
      );
    }

    // ------------------------------------------------
    // 4. GET QUESTIONS
    // ------------------------------------------------

    const {
      data: questions,
      error: questionsError,
    } = await supabase
      .from("assessment_questions")
      .select(
        "id, job_id, question_number, question, expected_answer"
      )
      .eq(
        "job_id",
        application.job_id
      )
      .order("question_number", {
        ascending: true,
      });

    if (questionsError) {
      return NextResponse.json(
        {
          error:
            `Question query failed: ${questionsError.message}`,
        },
        { status: 500 }
      );
    }

    if (
      !questions ||
      questions.length !== 3
    ) {
      return NextResponse.json(
        {
          error:
            `Expected exactly 3 questions, found ${
              questions?.length || 0
            }.`,
        },
        { status: 400 }
      );
    }

    // ------------------------------------------------
    // 5. CHECK EXPECTED ANSWERS
    // ------------------------------------------------

    const missingExpected =
      questions.find(
        (q) =>
          !q.expected_answer ||
          !q.expected_answer.trim()
      );

    if (missingExpected) {
      return NextResponse.json(
        {
          error:
            `Expected answer missing for question ${missingExpected.question_number}.`,
        },
        { status: 400 }
      );
    }

    // ------------------------------------------------
    // 6. GET CANDIDATE ANSWERS
    // ------------------------------------------------

    const {
      data: answers,
      error: answersError,
    } = await supabase
      .from("assessment_answers")
      .select(
        "question_id, answer"
      )
      .eq(
        "application_id",
        applicationId
      )
      .eq(
        "candidate_id",
        application.candidate_id
      );

    if (answersError) {
      return NextResponse.json(
        {
          error:
            `Answer query failed: ${answersError.message}`,
        },
        { status: 500 }
      );
    }

    const uniqueAnsweredQuestionIds = new Set(
      (answers || []).map((answer) => answer.question_id)
    );

    if (
      !answers ||
      answers.length !== 3 ||
      uniqueAnsweredQuestionIds.size !== 3 ||
      questions.some((question) =>
        !uniqueAnsweredQuestionIds.has(question.id)
      )
    ) {
      return NextResponse.json(
        {
          error:
            `Expected exactly 3 answers, found ${
              answers?.length || 0
            }.`,
        },
        { status: 400 }
      );
    }

    // ------------------------------------------------
    // 7. EVALUATE ALL 3 ANSWERS
    // ------------------------------------------------

    const evaluations = [];

    for (const question of questions) {
      const candidateAnswer =
        answers.find(
          (item) =>
            item.question_id ===
            question.id
        );

      if (
        !candidateAnswer ||
        !candidateAnswer.answer?.trim()
      ) {
        return NextResponse.json(
          {
            error:
              `Candidate answer missing for question ${question.question_number}.`,
          },
          { status: 400 }
        );
      }

      const prompt = `
You are an evidence-based technical assessment evaluator.

QUESTION:
${question.question}

COMPANY EXPECTED ANSWER:
${question.expected_answer}

CANDIDATE ANSWER:
${candidateAnswer.answer}

Evaluate how well the candidate demonstrates the
knowledge and reasoning expected by the company.

Consider:

- technical correctness
- relevance
- completeness
- reasoning quality
- practical understanding
- important concepts covered
- important concepts missing
- trade-offs where relevant

Rules:

1. Do not require identical wording.
2. Do not reward keyword matching alone.
3. A different technically correct approach can receive a high score.
4. Judge underlying technical understanding.
5. Do not invent unrelated requirements.
6. A long answer is not automatically better.
7. Support the score with evidence from the candidate answer.
8. Identify concrete strengths and meaningful gaps.
9. Infer evaluation criteria from the expected answer.
10. Do not reveal the expected answer.
11. Score from 0 to 10.

Return ONLY JSON with:

{
  "overall_score": 0,
  "evidence_strength": "moderate",
  "explanation": "",
  "strengths": [],
  "gaps": [],
  "criteria": [
    {
      "criterion": "",
      "score": 0,
      "reason": ""
    }
  ]
}
`;

      const response =
        await ai.models.generateContent({
          model: MODEL,
          contents: prompt,

          config: {
            responseMimeType:
              "application/json",
          },
        });

      const output =
        response.text;

      if (!output) {
        throw new Error(
          `Gemini returned no response for question ${question.question_number}.`
        );
      }

      let evaluation;

      try {
        evaluation =
          JSON.parse(output);
      } catch {
        throw new Error(
          `Gemini returned invalid JSON for question ${question.question_number}.`
        );
      }

      const score = Number(evaluation?.overall_score);
      const validStrengths = ["weak", "moderate", "strong", "excellent"];

      if (
        !Number.isFinite(score) ||
        score < 0 ||
        score > 10 ||
        !validStrengths.includes(evaluation?.evidence_strength) ||
        typeof evaluation?.explanation !== "string" ||
        !evaluation.explanation.trim() ||
        !Array.isArray(evaluation?.strengths) ||
        !evaluation.strengths.every((item: unknown) => typeof item === "string") ||
        !Array.isArray(evaluation?.gaps) ||
        !evaluation.gaps.every((item: unknown) => typeof item === "string") ||
        !Array.isArray(evaluation?.criteria) ||
        !evaluation.criteria.every((item: any) =>
          item &&
          typeof item.criterion === "string" &&
          item.criterion.trim() &&
          typeof item.reason === "string" &&
          Number.isFinite(Number(item.score)) &&
          Number(item.score) >= 0 &&
          Number(item.score) <= 10
        )
      ) {
        throw new Error(
          `Gemini returned an invalid evaluation structure for question ${question.question_number}.`
        );
      }

      evaluations.push({
        questionId: question.id,

        questionNumber:
          question.question_number,

        score: Number(
          score.toFixed(2)
        ),

        evidenceStrength:
          evaluation.evidence_strength ||
          "moderate",

        explanation:
          String(
            evaluation.explanation || ""
          ),

        criteria:
          Array.isArray(
            evaluation.criteria
          )
            ? evaluation.criteria
            : [],

        strengths:
          Array.isArray(
            evaluation.strengths
          )
            ? evaluation.strengths
            : [],

        gaps:
          Array.isArray(
            evaluation.gaps
          )
            ? evaluation.gaps
            : [],
      });
    }

    // ------------------------------------------------
    // 8. CALCULATE OVERALL SCORE
    // ------------------------------------------------

    const overallScore =
      evaluations.reduce(
        (sum, item) =>
          sum + item.score,
        0
      ) / evaluations.length;

    // ------------------------------------------------
    // 9. SAVE AI-DERIVED CRITERIA
    // ------------------------------------------------

    for (const result of evaluations) {
      const { error } =
        await supabase
          .from(
            "assessment_questions"
          )
          .update({
            evaluation_criteria:
              result.criteria,
          })
          .eq(
            "id",
            result.questionId
          );

      if (error) {
        throw new Error(
          `Could not save evaluation criteria: ${error.message}`
        );
      }
    }

    // ------------------------------------------------
    // 10. REMOVE OLD EVIDENCE FOR THIS APPLICATION
    // ------------------------------------------------

    const {
      error: deleteEvidenceError,
    } = await supabase
      .from("evidence")
      .delete()
      .eq(
        "application_id",
        applicationId
      );

    if (deleteEvidenceError) {
      throw new Error(
        `Could not clear old evidence: ${deleteEvidenceError.message}`
      );
    }

    // ------------------------------------------------
    // 11. INSERT ALL 3 EVIDENCE ROWS
    // ------------------------------------------------

    const evidenceRows =
      evaluations.map(
        (result) => ({
          application_id:
            applicationId,

          question_id:
            result.questionId,

          candidate_id:
            application.candidate_id,

          score:
            result.score,

          evidence_strength:
            result.evidenceStrength,

          explanation:
            result.explanation,

          criterion_scores:
            result.criteria,

          strengths:
            result.strengths,

          gaps:
            result.gaps,

          evaluated_at:
            new Date().toISOString(),
        })
      );

    const {
      error: evidenceError,
    } = await supabase
      .from("evidence")
      .insert(evidenceRows);

    if (evidenceError) {
      throw new Error(
        `Evidence insert failed: ${evidenceError.message}`
      );
    }

    // ------------------------------------------------
    // 12. UPDATE APPLICATION STATUS
    // ------------------------------------------------

    const {
      error: statusError,
    } = await supabase
      .from("applications")
      .update({
        status: "evaluated",
      })
      .eq(
        "id",
        applicationId
      );

    if (statusError) {
      throw new Error(
        `Application status update failed: ${statusError.message}`
      );
    }

    // ------------------------------------------------
    // 13. SUCCESS
    // ------------------------------------------------

    return NextResponse.json({
      success: true,

      applicationId,

      status: "evaluated",

      overallScore:
        Number(
          overallScore.toFixed(2)
        ),

      evaluations,
    });
  } catch (error: unknown) {
    console.error(
      "Full application evaluation error:",
      error
    );

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : String(error),
      },
      { status: 500 }
    );
  }
}