import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/supabase-server";

const MODEL = "gemini-3.6-flash";

const evaluationSchema = {
  type: "object",
  properties: {
    overall_score: {
      type: "number",
    },

    evidence_strength: {
      type: "string",
      enum: [
        "weak",
        "moderate",
        "strong",
        "excellent",
      ],
    },

    explanation: {
      type: "string",
    },

    strengths: {
      type: "array",
      items: {
        type: "string",
      },
    },

    gaps: {
      type: "array",
      items: {
        type: "string",
      },
    },

    criteria: {
      type: "array",
      items: {
        type: "object",
        properties: {
          criterion: {
            type: "string",
          },
          score: {
            type: "number",
          },
          reason: {
            type: "string",
          },
        },
        required: [
          "criterion",
          "score",
          "reason",
        ],
      },
    },
  },

  required: [
    "overall_score",
    "evidence_strength",
    "explanation",
    "strengths",
    "gaps",
    "criteria",
  ],
};

export async function POST(request: Request) {
  try {
    const {
      supabase,
      user,
      error: authError,
    } = await getAuthenticatedUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Authentication required." },
        { status: 401 }
      );
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profileError || !profile || profile.role !== "candidate") {
      return NextResponse.json(
        { error: "Only candidate accounts can request an assessment evaluation." },
        { status: 403 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        {
          error:
            "GEMINI_API_KEY is missing from .env.local.",
        },
        { status: 500 }
      );
    }

    const body = await request.json();

    const question = String(
      body.question || ""
    ).trim();

    const expectedAnswer = String(
      body.expectedAnswer || ""
    ).trim();

    const candidateAnswer = String(
      body.candidateAnswer || ""
    ).trim();

    if (
      !question ||
      !expectedAnswer ||
      !candidateAnswer
    ) {
      return NextResponse.json(
        {
          error:
            "question, expectedAnswer and candidateAnswer are required.",
        },
        { status: 400 }
      );
    }

    const ai = new GoogleGenAI({
      apiKey,
    });

    const prompt = `
You are an evidence-based technical assessment evaluator.

QUESTION:
${question}

COMPANY EXPECTED ANSWER:
${expectedAnswer}

CANDIDATE ANSWER:
${candidateAnswer}

Evaluate how well the candidate demonstrates the knowledge
and reasoning expected by the company.

Evaluate:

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
4. Judge the underlying technical understanding.
5. Do not invent unrelated requirements.
6. A long answer is not automatically better.
7. Use evidence from the candidate answer to support the score.
8. Identify concrete strengths.
9. Identify meaningful gaps.
10. Infer the important evaluation criteria from the company expected answer.
11. Do not reveal the company's expected answer.
12. Score from 0 to 10.

Return JSON only.
`;

    const response = await ai.models.generateContent({
      model: MODEL,
      contents: prompt,

      config: {
        responseMimeType: "application/json",
        responseJsonSchema: evaluationSchema,
      },
    });

    const output = response.text;

    if (!output) {
      return NextResponse.json(
        {
          error:
            "Gemini returned an empty response.",
        },
        { status: 500 }
      );
    }

    let evaluation: any;

    try {
      evaluation = JSON.parse(output);
    } catch {
      return NextResponse.json(
        {
          error:
            "Gemini returned invalid JSON.",
          rawResponse: output,
        },
        { status: 500 }
      );
    }

    const score = Number(
      evaluation.overall_score
    );

    if (
      Number.isNaN(score) ||
      score < 0 ||
      score > 10
    ) {
      return NextResponse.json(
        {
          error:
            "Gemini returned an invalid score.",
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,

      model: MODEL,

      evaluation: {
        overall_score: Number(
          score.toFixed(2)
        ),

        evidence_strength:
          evaluation.evidence_strength ||
          "moderate",

        explanation:
          String(
            evaluation.explanation || ""
          ),

        strengths:
          Array.isArray(
            evaluation.strengths
          )
            ? evaluation.strengths.map(
                (x: unknown) =>
                  String(x)
              )
            : [],

        gaps:
          Array.isArray(evaluation.gaps)
            ? evaluation.gaps.map(
                (x: unknown) =>
                  String(x)
              )
            : [],

        criteria:
          Array.isArray(
            evaluation.criteria
          )
            ? evaluation.criteria.map(
                (item: any) => ({
                  criterion:
                    String(
                      item.criterion || ""
                    ),

                  score: Math.max(
                    0,
                    Math.min(
                      10,
                      Number(
                        item.score || 0
                      )
                    )
                  ),

                  reason:
                    String(
                      item.reason || ""
                    ),
                })
              )
            : [],
      },
    });
  } catch (error: unknown) {
    console.error(
      "Single-answer evaluation error:",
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