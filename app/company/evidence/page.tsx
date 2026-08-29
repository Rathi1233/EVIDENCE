"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";

type Application = {
  id: number;
  job_id: number;
  candidate_id: string;
  status: string | null;
  applied_at: string;
};

type Candidate = {
  id: string;
  full_name: string | null;
  email: string | null;
  target_role: string | null;
  location: string | null;
};

type Job = {
  id: number;
  title: string;
  location: string | null;
  work_type: string | null;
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

type CandidateEvidenceSummary = {
  application: Application;
  candidate: Candidate | null;
  job: Job | null;
  evidence: Evidence[];
  score: number | null;
};

export default function CompanyEvidencePage() {
  const searchParams = useSearchParams();

  const applicationIdParam =
    searchParams.get("applicationId");

  const applicationId =
    applicationIdParam
      ? Number(applicationIdParam)
      : null;

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  const [summary, setSummary] =
    useState<CandidateEvidenceSummary[]>([]);

  const [selectedApplication, setSelectedApplication] =
    useState<Application | null>(null);

  const [selectedCandidate, setSelectedCandidate] =
    useState<Candidate | null>(null);

  const [selectedJob, setSelectedJob] =
    useState<Job | null>(null);

  const [selectedQuestions, setSelectedQuestions] =
    useState<Question[]>([]);

  const [selectedAnswers, setSelectedAnswers] =
    useState<Answer[]>([]);

  const [selectedEvidence, setSelectedEvidence] =
    useState<Evidence[]>([]);

  useEffect(() => {
    loadPage();
  }, [applicationId]);

  async function loadPage() {
    try {
      setLoading(true);
      setError("");

      setSummary([]);
      setSelectedApplication(null);
      setSelectedCandidate(null);
      setSelectedJob(null);
      setSelectedQuestions([]);
      setSelectedAnswers([]);
      setSelectedEvidence([]);

      // =====================================================
      // 1. AUTH
      // =====================================================

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        window.location.href = "/login";
        return;
      }

      // =====================================================
      // 2. COMPANY JOBS
      // =====================================================

      const {
        data: jobsData,
        error: jobsError,
      } = await supabase
        .from("jobs")
        .select(
          "id, title, location, work_type"
        )
        .eq(
          "company_id",
          user.id
        );

      if (jobsError) {
        throw new Error(
          jobsError.message
        );
      }

      const companyJobs =
        (jobsData || []) as Job[];

      if (companyJobs.length === 0) {
        setLoading(false);
        return;
      }

      const jobIds =
        companyJobs.map(
          (job) => job.id
        );

      // =====================================================
      // 3. COMPANY APPLICATIONS
      // =====================================================

      const {
        data: applicationsData,
        error: applicationsError,
      } = await supabase
        .from("applications")
        .select(
          "id, job_id, candidate_id, status, applied_at"
        )
        .in(
          "job_id",
          jobIds
        )
        .order(
          "applied_at",
          {
            ascending: false,
          }
        );

      if (applicationsError) {
        throw new Error(
          applicationsError.message
        );
      }

      const companyApplications =
        (applicationsData || []) as Application[];

      if (
        companyApplications.length === 0
      ) {
        setLoading(false);
        return;
      }

      // =====================================================
      // 4. CANDIDATE PROFILES
      // =====================================================

      const candidateIds = [
        ...new Set(
          companyApplications.map(
            (application) =>
              application.candidate_id
          )
        ),
      ];

      const {
        data: candidatesData,
        error: candidatesError,
      } = await supabase
        .from("profiles")
        .select(
          "id, full_name, email, target_role, location"
        )
        .in(
          "id",
          candidateIds
        )
        .eq(
          "role",
          "candidate"
        );

      if (candidatesError) {
        throw new Error(
          candidatesError.message
        );
      }

      const candidates =
        (candidatesData || []) as Candidate[];

      // =====================================================
      // 5. DETAIL MODE
      // =====================================================

      if (applicationId !== null) {
        const application =
          companyApplications.find(
            (item) =>
              item.id === applicationId
          );

        if (!application) {
          throw new Error(
            "Application not found for this company."
          );
        }

        const candidate =
          candidates.find(
            (item) =>
              item.id ===
              application.candidate_id
          ) || null;

        const job =
          companyJobs.find(
            (item) =>
              item.id ===
              application.job_id
          ) || null;

        if (!job) {
          throw new Error(
            "The job associated with this application was not found."
          );
        }

        setSelectedApplication(
          application
        );

        setSelectedCandidate(
          candidate
        );

        setSelectedJob(job);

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
            "application_id",
            application.id
          )
          .order(
            "question_id",
            {
              ascending: true,
            }
          );

        if (evidenceError) {
          throw new Error(
            evidenceError.message
          );
        }

        const loadedEvidence =
          (evidenceData || []) as Evidence[];

        setSelectedEvidence(
          loadedEvidence
        );

        if (
          loadedEvidence.length === 0
        ) {
          setLoading(false);
          return;
        }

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

        setSelectedQuestions(
          (questionData || []) as Question[]
        );

        // ---------------------------------------------
        // ANSWERS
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
            "application_id",
            application.id
          )
          .eq(
            "candidate_id",
            application.candidate_id
          );

        if (answerError) {
          throw new Error(
            answerError.message
          );
        }

        setSelectedAnswers(
          (answerData || []) as Answer[]
        );

        setLoading(false);
        return;
      }

      // =====================================================
      // 6. OVERVIEW MODE
      // =====================================================

      const applicationIds =
        companyApplications.map(
          (application) =>
            application.id
        );

      const {
        data: evidenceData,
        error: evidenceError,
      } = await supabase
        .from("evidence")
        .select(
          "id, application_id, question_id, candidate_id, score, evidence_strength, explanation, criterion_scores, strengths, gaps, evaluated_at"
        )
        .in(
          "application_id",
          applicationIds
        )
        .order(
          "question_id",
          {
            ascending: true,
          }
        );

      if (evidenceError) {
        throw new Error(
          evidenceError.message
        );
      }

      const allEvidence =
        (evidenceData || []) as Evidence[];

      const combined =
        companyApplications.map(
          (application) => {
            const candidate =
              candidates.find(
                (item) =>
                  item.id ===
                  application.candidate_id
              ) || null;

            const job =
              companyJobs.find(
                (item) =>
                  item.id ===
                  application.job_id
              ) || null;

            const applicationEvidence =
              allEvidence.filter(
                (item) =>
                  item.application_id ===
                  application.id
              );

            let score: number | null =
              null;

            if (
              applicationEvidence.length >
              0
            ) {
              const total =
                applicationEvidence.reduce(
                  (sum, item) =>
                    sum +
                    Number(
                      item.score || 0
                    ),
                  0
                );

              score = Number(
                (
                  total /
                  applicationEvidence.length
                ).toFixed(1)
              );
            }

            return {
              application,
              candidate,
              job,
              evidence:
                applicationEvidence,
              score,
            };
          }
        );

      setSummary(
        combined
      );
    } catch (err) {
      console.error(
        "Company evidence page error:",
        err
      );

      setError(
        err instanceof Error
          ? err.message
          : "Could not load evidence."
      );
    } finally {
      setLoading(false);
    }
  }

  // =========================================================
  // DETAIL MODE DATA
  // =========================================================

  const detailScore =
    useMemo(() => {
      if (
        selectedEvidence.length ===
        0
      ) {
        return null;
      }

      const total =
        selectedEvidence.reduce(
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
          selectedEvidence.length
        ).toFixed(1)
      );
    }, [selectedEvidence]);

  function getQuestion(
    questionId: number
  ) {
    return selectedQuestions.find(
      (question) =>
        question.id ===
        questionId
    );
  }

  function getAnswer(
    questionId: number
  ) {
    return selectedAnswers.find(
      (answer) =>
        answer.question_id ===
        questionId
    );
  }

  // =========================================================
  // UI
  // =========================================================

  return (
    <main className="min-h-screen bg-[#f8f8f5] text-[#111111]">

      {/* =====================================================
          NAVBAR
      ===================================================== */}

      <header className="sticky top-0 z-50 border-b border-black/10 bg-[#f8f8f5]/95 backdrop-blur">

        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 md:px-8">

          <Link
            href="/"
            className="text-lg font-semibold tracking-[0.25em]"
          >
            EVIDENCE
          </Link>

          <nav className="hidden items-center gap-8 md:flex">

            <Link
              href="/company"
              className="text-sm text-gray-500 hover:text-black"
            >
              Dashboard
            </Link>

            <Link
              href="/company/jobs"
              className="text-sm text-gray-500 hover:text-black"
            >
              Jobs
            </Link>

            <Link
              href="/company/candidates"
              className="text-sm text-gray-500 hover:text-black"
            >
              Candidates
            </Link>

            <Link
              href="/company/evidence"
              className="text-sm font-medium text-black"
            >
              Evidence
            </Link>

          </nav>

          <Link
            href="/company"
            className="rounded-full border border-black/15 bg-white px-5 py-2.5 text-sm transition hover:bg-black hover:text-white"
          >
            Company
          </Link>

        </div>

      </header>


      {/* =====================================================
          MAIN
      ===================================================== */}

      <section className="mx-auto max-w-7xl px-5 py-12 md:px-8 md:py-16">

        {error && (
          <div className="mb-8 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-600">
            {error}
          </div>
        )}


        {loading ? (

          <div className="rounded-3xl border border-black/10 bg-white p-12 text-center">

            <p className="text-sm text-gray-500">
              Loading evidence...
            </p>

          </div>

        ) : applicationId === null ? (

          /* =================================================
             EVIDENCE OVERVIEW
          ================================================== */

          <>

            <div className="mb-10">

              <p className="text-xs uppercase tracking-[0.3em] text-[#607a9b]">
                Hiring intelligence
              </p>

              <h1 className="mt-3 font-serif text-5xl md:text-6xl">
                Candidate evidence.
              </h1>

              <p className="mt-4 max-w-2xl text-base leading-7 text-gray-500">
                Inspect the evidence behind every evaluated
                candidate and understand why the score follows.
              </p>

            </div>


            {summary.length === 0 ? (

              <div className="rounded-3xl border border-dashed border-black/15 bg-white p-12 text-center">

                <h2 className="font-serif text-3xl">
                  No candidate evidence yet.
                </h2>

                <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-gray-500">
                  Candidate evidence will appear here after
                  assessments are completed and evaluated.
                </p>

                <Link
                  href="/company/candidates"
                  className="mt-7 inline-flex rounded-full bg-black px-6 py-3 text-sm font-medium text-white"
                >
                  View candidates →
                </Link>

              </div>

            ) : (

              <div className="space-y-5">

                {summary.map(
                  (item) => {

                    const isEvaluated =
                      item.application.status?.toLowerCase() ===
                        "evaluated" &&
                      item.evidence.length >
                        0;

                    return (
                      <div
                        key={
                          item.application.id
                        }
                        className="rounded-3xl border border-black/10 bg-white p-7"
                      >

                        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">

                          <div>

                            <p className="text-xs uppercase tracking-[0.25em] text-[#607a9b]">
                              Candidate
                            </p>

                            <h2 className="mt-2 text-2xl font-semibold">
                              {item.candidate?.full_name ||
                                "Candidate"}
                            </h2>

                            <p className="mt-1 text-sm text-gray-500">
                              {item.job?.title ||
                                "Role"}
                            </p>

                            {item.candidate?.email && (
                              <p className="mt-1 text-xs text-gray-400">
                                {item.candidate.email}
                              </p>
                            )}

                          </div>


                          <div className="flex flex-wrap items-center gap-3">

                            <span
                              className={`rounded-full px-4 py-2 text-xs font-semibold ${
                                isEvaluated
                                  ? "bg-[#b7ff32] text-black"
                                  : "bg-[#f0f0eb] text-gray-700"
                              }`}
                            >
                              {item.application.status
                                ?.replaceAll(
                                  "_",
                                  " "
                                )
                                .toUpperCase() ||
                                "APPLIED"}
                            </span>


                            {isEvaluated && (
                              <span className="text-2xl font-semibold">
                                {item.score?.toFixed(
                                  1
                                )}{" "}
                                <span className="text-sm font-normal text-gray-400">
                                  /10
                                </span>
                              </span>
                            )}

                          </div>

                        </div>


                        <div className="mt-6 flex flex-col gap-4 border-t border-black/10 pt-5 sm:flex-row sm:items-center sm:justify-between">

                          <div className="text-sm text-gray-500">

                            {isEvaluated
                              ? `${item.evidence.length} questions evaluated`
                              : "Assessment not evaluated yet"}

                          </div>


                          {isEvaluated ? (

                            <Link
                              href={`/company/evidence?applicationId=${item.application.id}`}
                              className="font-medium underline underline-offset-4"
                            >
                              Inspect evidence →
                            </Link>

                          ) : (

                            <span className="text-sm text-gray-400">
                              Evidence pending
                            </span>

                          )}

                        </div>

                      </div>
                    );
                  }
                )}

              </div>

            )}

          </>

        ) : (

          /* =================================================
             DETAIL VIEW
          ================================================== */

          <>

            <div className="mb-10">

              <Link
                href="/company/evidence"
                className="text-sm text-gray-500 underline underline-offset-4"
              >
                ← Back to evidence
              </Link>

              <div className="mt-8 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">

                <div>

                  <p className="text-xs uppercase tracking-[0.3em] text-[#607a9b]">
                    Candidate evidence
                  </p>

                  <h1 className="mt-3 font-serif text-5xl md:text-6xl">
                    {selectedCandidate?.full_name ||
                      "Candidate"}
                  </h1>

                  <p className="mt-3 text-base text-gray-500">
                    {selectedJob?.title ||
                      "Assessment"}
                  </p>

                  {selectedCandidate?.email && (
                    <p className="mt-1 text-sm text-gray-400">
                      {selectedCandidate.email}
                    </p>
                  )}

                </div>


                <div className="rounded-3xl bg-black px-7 py-6 text-white">

                  <p className="text-xs uppercase tracking-[0.2em] text-white/50">
                    Overall evidence score
                  </p>

                  <p className="mt-2 text-5xl font-semibold">

                    {detailScore !== null
                      ? detailScore.toFixed(
                          1
                        )
                      : "—"}

                    <span className="ml-1 text-lg font-normal text-white/40">
                      /10
                    </span>

                  </p>

                  <p className="mt-2 text-xs text-white/40">
                    {selectedEvidence.length} questions evaluated
                  </p>

                </div>

              </div>

            </div>


            {selectedEvidence.length === 0 ? (

              <div className="rounded-3xl border border-dashed border-black/15 bg-white p-12 text-center">

                <h2 className="font-serif text-3xl">
                  Evidence is not available yet.
                </h2>

                <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-gray-500">
                  This candidate has not completed an evaluated
                  assessment for this application.
                </p>

              </div>

            ) : (

              <div className="space-y-7">

                {selectedEvidence.map(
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

                        {/* QUESTION */}

                        <div className="flex flex-col gap-5 md:flex-row md:items-start md:justify-between">

                          <div>

                            <p className="text-xs uppercase tracking-[0.25em] text-[#607a9b]">
                              Question{" "}
                              {question?.question_number ||
                                "—"}
                            </p>

                            <h2 className="mt-3 max-w-4xl text-2xl font-semibold leading-8">
                              {question?.question ||
                                "Question unavailable"}
                            </h2>

                          </div>


                          <div className="flex shrink-0 items-center gap-3">

                            <span
                              className={`rounded-full px-4 py-2 text-xs font-semibold ${
                                item.evidence_strength ===
                                  "excellent" ||
                                item.evidence_strength ===
                                  "strong"
                                  ? "bg-[#b7ff32] text-black"
                                  : "bg-[#f0f0eb]"
                              }`}
                            >
                              {item.evidence_strength
                                ? item.evidence_strength
                                    .charAt(
                                      0
                                    )
                                    .toUpperCase() +
                                  item.evidence_strength.slice(
                                    1
                                  )
                                : "Evaluated"}
                            </span>

                            <span className="rounded-full border border-black/10 px-4 py-2 text-sm font-semibold">
                              {Number(
                                item.score || 0
                              ).toFixed(1)}{" "}
                              / 10
                            </span>

                          </div>

                        </div>


                        {/* RESPONSE */}

                        <div className="mt-8 rounded-2xl border border-black/10 bg-[#f8f8f5] p-6">

                          <p className="text-xs uppercase tracking-[0.2em] text-[#607a9b]">
                            Candidate response
                          </p>

                          <p className="mt-4 whitespace-pre-line text-sm leading-7 text-[#34363d]">
                            {answer?.answer ||
                              "Candidate answer unavailable."}
                          </p>

                        </div>


                        {/* EXPLANATION */}

                        <div className="mt-7">

                          <p className="text-xs uppercase tracking-[0.2em] text-[#607a9b]">
                            Why this score?
                          </p>

                          <p className="mt-3 max-w-4xl text-sm leading-7 text-[#34363d]">
                            {item.explanation ||
                              "No explanation was recorded."}
                          </p>

                        </div>


                        {/* STRENGTHS / GAPS */}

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
                                No specific strengths recorded.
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
                                    className="border-b border-black/10 p-5 last:border-b-0"
                                  >

                                    <div className="flex items-start justify-between gap-5">

                                      <p className="text-sm font-medium">
                                        {criterion.criterion ||
                                          `Criterion ${
                                            index +
                                            1
                                          }`}
                                      </p>

                                      <span className="shrink-0 text-sm font-semibold">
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

            )}

          </>

        )}

      </section>

    </main>
  );
}