"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";

type Evidence = {
  id: number;
  application_id: number;
  question_id: number;
  candidate_id: string;
  score: number | null;
  evidence_strength: string | null;
  explanation: string | null;
  criterion_scores: any[] | null;
  strengths: string[] | null;
  gaps: string[] | null;
  evaluated_at: string | null;
};

type Question = {
  id: number;
  question_number: number;
  question: string;
};

type Answer = {
  question_id: number;
  answer: string;
};

type Job = {
  id: number;
  title: string;
};

type Application = {
  id: number;
  job_id: number;
  status: string | null;
};

export default function CandidateEvidencePage() {
  const [evidence, setEvidence] =
    useState<Evidence[]>([]);

  const [questions, setQuestions] =
    useState<Question[]>([]);

  const [answers, setAnswers] =
    useState<Answer[]>([]);

  const [applications, setApplications] =
    useState<Application[]>([]);

  const [jobs, setJobs] =
    useState<Job[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  useEffect(() => {
    loadEvidence();
  }, []);

  async function loadEvidence() {
    try {
      setLoading(true);
      setError("");

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        window.location.href = "/login";
        return;
      }

      // ---------------------------------------------
      // APPLICATIONS
      // ---------------------------------------------

      const {
        data: applicationData,
        error: applicationError,
      } = await supabase
        .from("applications")
        .select(
          "id, job_id, status"
        )
        .eq(
          "candidate_id",
          user.id
        );

      if (applicationError) {
        throw new Error(
          applicationError.message
        );
      }

      const loadedApplications =
        applicationData || [];

      setApplications(
        loadedApplications
      );

      const evaluatedIds =
        loadedApplications
          .filter(
            (application) =>
              application.status?.toLowerCase() ===
              "evaluated"
          )
          .map(
            (application) =>
              application.id
          );

      if (
        evaluatedIds.length === 0
      ) {
        setEvidence([]);
        return;
      }

      // ---------------------------------------------
      // EVIDENCE
      // ---------------------------------------------

      const {
        data: evidenceData,
        error: evidenceError,
      } = await supabase
        .from("evidence")
        .select(
          "id, application_id, question_id, candidate_id, score, evidence_strength, explanation, criterion_scores, strengths, gaps, evaluated_at"
        )
        .eq(
          "candidate_id",
          user.id
        )
        .in(
          "application_id",
          evaluatedIds
        )
        .order("question_id", {
          ascending: true,
        });

      if (evidenceError) {
        throw new Error(
          evidenceError.message
        );
      }

      const loadedEvidence =
        evidenceData || [];

      setEvidence(
        loadedEvidence
      );

      // ---------------------------------------------
      // QUESTIONS
      // ---------------------------------------------

      const questionIds = [
        ...new Set(
          loadedEvidence.map(
            (item) =>
              item.question_id
          )
        ),
      ];

      if (
        questionIds.length > 0
      ) {
        const {
          data: questionData,
          error: questionError,
        } = await supabase
          .from(
            "assessment_questions"
          )
          .select(
            "id, question_number, question"
          )
          .in(
            "id",
            questionIds
          )
          .order(
            "question_number",
            {
              ascending: true,
            }
          );

        if (questionError) {
          throw new Error(
            questionError.message
          );
        }

        setQuestions(
          questionData || []
        );
      }

      // ---------------------------------------------
      // CANDIDATE ANSWERS
      // ---------------------------------------------

      const {
        data: answerData,
        error: answerError,
      } = await supabase
        .from(
          "assessment_answers"
        )
        .select(
          "question_id, answer"
        )
        .eq(
          "candidate_id",
          user.id
        );

      if (answerError) {
        throw new Error(
          answerError.message
        );
      }

      setAnswers(
        answerData || []
      );

      // ---------------------------------------------
      // JOBS
      // ---------------------------------------------

      const jobIds = [
        ...new Set(
          loadedApplications.map(
            (application) =>
              application.job_id
          )
        ),
      ];

      if (jobIds.length > 0) {
        const {
          data: jobData,
          error: jobError,
        } = await supabase
          .from("jobs")
          .select(
            "id, title"
          )
          .in(
            "id",
            jobIds
          );

        if (jobError) {
          throw new Error(
            jobError.message
          );
        }

        setJobs(
          jobData || []
        );
      }
    } catch (err) {
      console.error(
        "Evidence page error:",
        err
      );

      setError(
        err instanceof Error
          ? err.message
          : "Could not load your evidence."
      );
    } finally {
      setLoading(false);
    }
  }

  const overallScore =
    useMemo(() => {
      if (evidence.length === 0) {
        return null;
      }

      const total =
        evidence.reduce(
          (sum, item) =>
            sum +
            Number(
              item.score || 0
            ),
          0
        );

      return Number(
        (
          total /
          evidence.length
        ).toFixed(1)
      );
    }, [evidence]);

  function getQuestion(
    questionId: number
  ) {
    return questions.find(
      (question) =>
        question.id ===
        questionId
    );
  }

  function getAnswer(
    questionId: number
  ) {
    return answers.find(
      (answer) =>
        answer.question_id ===
        questionId
    );
  }

  function getJob(
    applicationId: number
  ) {
    const application =
      applications.find(
        (item) =>
          item.id ===
          applicationId
      );

    if (!application) {
      return null;
    }

    return jobs.find(
      (job) =>
        job.id ===
        application.job_id
    );
  }

  return (
    <main className="min-h-screen bg-[#f8f8f5] text-[#111111]">

      {/* NAVBAR */}

      <header className="border-b border-black/10 bg-[#f8f8f5]">

        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">

          <Link
            href="/"
            className="text-lg font-semibold tracking-[0.25em]"
          >
            EVIDENCE
          </Link>

          <nav className="hidden items-center gap-8 text-sm md:flex">

            <Link
              href="/candidate"
              className="text-gray-600 hover:text-black"
            >
              Dashboard
            </Link>

            <Link
              href="/candidate/jobs"
              className="text-gray-600 hover:text-black"
            >
              Jobs
            </Link>

            <Link
              href="/candidate/applications"
              className="text-gray-600 hover:text-black"
            >
              Applications
            </Link>

            <Link
              href="/candidate/evidence"
              className="font-medium text-black"
            >
              Evidence
            </Link>

          </nav>

          <Link
            href="/candidate/profile"
            className="rounded-full border border-black/15 bg-white px-5 py-2.5 text-sm transition hover:bg-black hover:text-white"
          >
            Profile
          </Link>

        </div>

      </header>


      {/* MAIN */}

      <section className="mx-auto max-w-7xl px-6 py-14">

        {/* HEADER */}

        <div className="mb-10">

          <p className="text-xs uppercase tracking-[0.3em] text-[#607a9b]">
            Your evidence
          </p>

          <h1 className="mt-3 font-serif text-5xl md:text-6xl">
            Evidence behind your score.
          </h1>

          <p className="mt-4 max-w-2xl text-base leading-7 text-[#607a9b]">
            Your completed assessments are evaluated against
            the requirements defined for each role.
          </p>

        </div>


        {error && (
          <div className="mb-8 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-600">
            {error}
          </div>
        )}


        {loading ? (

          <div className="rounded-3xl border border-black/10 bg-white p-10 text-center">
            <p className="text-sm text-gray-500">
              Loading your evidence...
            </p>
          </div>

        ) : evidence.length === 0 ? (

          <div className="rounded-3xl border border-dashed border-black/15 bg-white p-12 text-center">

            <h2 className="font-serif text-3xl">
              No evidence yet.
            </h2>

            <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-gray-500">
              Complete an assessment for an applied role.
              Once your answers are evaluated, your evidence
              will appear here.
            </p>

            <Link
              href="/candidate/applications"
              className="mt-7 inline-flex rounded-full bg-black px-6 py-3 text-sm font-medium text-white"
            >
              View applications →
            </Link>

          </div>

        ) : (

          <>

            {/* OVERALL SCORE */}

            <div className="mb-10 rounded-[28px] bg-black p-8 text-white md:p-10">

              <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">

                <div>

                  <p className="text-xs uppercase tracking-[0.25em] text-[#b7ff32]">
                    Evidence profile
                  </p>

                  <h2 className="mt-3 font-serif text-4xl md:text-5xl">
                    {getJob(
                      evidence[0]
                        .application_id
                    )?.title ||
                      "Completed assessment"}
                  </h2>

                  <p className="mt-3 text-sm text-white/50">
                    {evidence.length} questions evaluated
                  </p>

                </div>


                <div className="md:text-right">

                  <p className="text-sm text-white/50">
                    Overall evidence score
                  </p>

                  <p className="mt-1 text-5xl font-semibold">
                    {overallScore}
                    <span className="ml-1 text-lg font-normal text-white/50">
                      /10
                    </span>
                  </p>

                </div>

              </div>

            </div>


            {/* QUESTION EVIDENCE */}

            <div className="space-y-6">

              {evidence.map(
                (item) => {

                  const question =
                    getQuestion(
                      item.question_id
                    );

                  const answer =
                    getAnswer(
                      item.question_id
                    );

                  return (
                    <article
                      key={item.id}
                      className="rounded-3xl border border-black/10 bg-white p-7 md:p-9"
                    >

                      {/* QUESTION HEADER */}

                      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">

                        <div>

                          <p className="text-xs uppercase tracking-[0.25em] text-[#607a9b]">
                            Question{" "}
                            {question?.question_number ||
                              "—"}
                          </p>

                          <h2 className="mt-3 max-w-4xl text-2xl font-semibold">
                            {question?.question ||
                              "Question unavailable"}
                          </h2>

                        </div>


                        <div className="shrink-0">

                          <span className="rounded-full bg-[#b7ff32] px-4 py-2 text-sm font-semibold">
                            {Number(
                              item.score || 0
                            ).toFixed(1)}{" "}
                            / 10
                          </span>

                        </div>

                      </div>


                      {/* CANDIDATE ANSWER */}

                      <div className="mt-8 rounded-2xl border border-black/10 bg-[#f8f8f5] p-6">

                        <p className="text-xs uppercase tracking-[0.2em] text-[#607a9b]">
                          Your answer
                        </p>

                        <p className="mt-4 whitespace-pre-line text-sm leading-7 text-[#34363d]">
                          {answer?.answer ||
                            "Answer unavailable"}
                        </p>

                      </div>


                      {/* GEMINI EXPLANATION */}

                      <div className="mt-6">

                        <p className="text-xs uppercase tracking-[0.2em] text-[#607a9b]">
                          Why this score?
                        </p>

                        <p className="mt-3 text-sm leading-7 text-[#34363d]">
                          {item.explanation ||
                            "No explanation available."}
                        </p>

                      </div>


                      {/* STRENGTHS + GAPS */}

                      <div className="mt-7 grid gap-5 md:grid-cols-2">

                        <div className="rounded-2xl border border-black/10 p-5">

                          <p className="text-xs uppercase tracking-[0.2em] text-[#607a9b]">
                            Strengths
                          </p>

                          {item.strengths &&
                          item.strengths.length >
                            0 ? (

                            <div className="mt-4 space-y-2">

                              {item.strengths.map(
                                (
                                  strength,
                                  index
                                ) => (
                                  <p
                                    key={
                                      index
                                    }
                                    className="text-sm leading-6"
                                  >
                                    <span className="mr-2 text-[#77a700]">
                                      ✓
                                    </span>
                                    {strength}
                                  </p>
                                )
                              )}

                            </div>

                          ) : (

                            <p className="mt-4 text-sm text-gray-500">
                              No specific strengths listed.
                            </p>

                          )}

                        </div>


                        <div className="rounded-2xl border border-black/10 p-5">

                          <p className="text-xs uppercase tracking-[0.2em] text-[#607a9b]">
                            Gaps
                          </p>

                          {item.gaps &&
                          item.gaps.length >
                            0 ? (

                            <div className="mt-4 space-y-2">

                              {item.gaps.map(
                                (
                                  gap,
                                  index
                                ) => (
                                  <p
                                    key={
                                      index
                                    }
                                    className="text-sm leading-6"
                                  >
                                    <span className="mr-2 text-[#a66a00]">
                                      △
                                    </span>
                                    {gap}
                                  </p>
                                )
                              )}

                            </div>

                          ) : (

                            <p className="mt-4 text-sm text-gray-500">
                              No significant gaps identified.
                            </p>

                          )}

                        </div>

                      </div>


                      {/* CRITERIA */}

                      {item.criterion_scores &&
                        item.criterion_scores.length >
                          0 && (

                          <div className="mt-7">

                            <p className="text-xs uppercase tracking-[0.2em] text-[#607a9b]">
                              Evaluation criteria
                            </p>

                            <div className="mt-4 overflow-hidden rounded-2xl border border-black/10">

                              {item.criterion_scores.map(
                                (
                                  criterion: any,
                                  index
                                ) => (

                                  <div
                                    key={
                                      index
                                    }
                                    className="border-b border-black/10 p-4 last:border-b-0"
                                  >

                                    <div className="flex items-center justify-between gap-4">

                                      <p className="text-sm font-medium">
                                        {criterion.criterion ||
                                          `Criterion ${
                                            index +
                                            1
                                          }`}
                                      </p>

                                      <span className="text-sm font-semibold">
                                        {Number(
                                          criterion.score ||
                                            0
                                        ).toFixed(
                                          1
                                        )}{" "}
                                        / 10
                                      </span>

                                    </div>

                                    {criterion.reason && (
                                      <p className="mt-2 text-sm leading-6 text-gray-500">
                                        {
                                          criterion.reason
                                        }
                                      </p>
                                    )}

                                  </div>

                                )
                              )}

                            </div>

                          </div>

                        )}

                    </article>
                  );
                }
              )}

            </div>

          </>

        )}

      </section>

    </main>
  );
}