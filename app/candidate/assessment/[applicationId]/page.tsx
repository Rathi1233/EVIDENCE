"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Application = {
  id: number;
  job_id: number;
  candidate_id: string;
  status: string;
  applied_at: string;
};

type Job = {
  id: number;
  title: string;
  description: string | null;
  location: string | null;
  work_type: string | null;
};

type Question = {
  id: number;
  job_id: number;
  question_number: number;
  question: string;
};

export default function CandidateAssessmentPage() {
  const params = useParams();
  const router = useRouter();

  const applicationId = Number(
    params.applicationId
  );

  const [application, setApplication] =
    useState<Application | null>(null);

  const [job, setJob] =
    useState<Job | null>(null);

  const [questions, setQuestions] =
    useState<Question[]>([]);

  const [answers, setAnswers] =
    useState<Record<number, string>>({});

  const [loading, setLoading] =
    useState(true);

  const [submitting, setSubmitting] =
    useState(false);

  const [submitted, setSubmitted] =
    useState(false);

  const [evaluating, setEvaluating] =
    useState(false);

  const [evaluationComplete, setEvaluationComplete] =
    useState(false);

  const [evaluationScore, setEvaluationScore] =
    useState<number | null>(null);

  const [error, setError] =
    useState("");

  const [success, setSuccess] =
    useState("");

  useEffect(() => {
    if (!Number.isNaN(applicationId)) {
      loadAssessment();
    }
  }, [applicationId]);

  // ==========================================================
  // LOAD ASSESSMENT
  // ==========================================================

  async function loadAssessment() {
    try {
      setLoading(true);
      setError("");
      setSuccess("");

      // ------------------------------------------------------
      // 1. GET LOGGED-IN USER
      // ------------------------------------------------------

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        router.push("/login");
        return;
      }

      // ------------------------------------------------------
      // 2. VERIFY CANDIDATE ROLE
      // ------------------------------------------------------

      const {
        data: profile,
        error: profileError,
      } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

      if (profileError || !profile) {
        setError(
          "Your profile could not be found."
        );
        return;
      }

      if (profile.role !== "candidate") {
        router.push("/company");
        return;
      }

      // ------------------------------------------------------
      // 3. GET THIS APPLICATION
      // ------------------------------------------------------

      const {
        data: applicationData,
        error: applicationError,
      } = await supabase
        .from("applications")
        .select(
          "id, job_id, candidate_id, status, applied_at"
        )
        .eq("id", applicationId)
        .eq("candidate_id", user.id)
        .single();

      if (
        applicationError ||
        !applicationData
      ) {
        setError(
          "This assessment does not exist or does not belong to you."
        );
        return;
      }

      setApplication(
        applicationData as Application
      );

      // ------------------------------------------------------
      // 4. HANDLE ALREADY SUBMITTED / EVALUATED
      // ------------------------------------------------------

      if (
        applicationData.status ===
          "assessment" ||
        applicationData.status ===
          "evaluated"
      ) {
        setSubmitted(true);
      }

      if (
        applicationData.status ===
        "evaluated"
      ) {
        setEvaluationComplete(true);

        // Try to retrieve the overall score
        const {
          data: existingEvidence,
          error: evidenceError,
        } = await supabase
          .from("evidence")
          .select("score")
          .eq(
            "application_id",
            applicationId
          );

        if (
          !evidenceError &&
          existingEvidence &&
          existingEvidence.length > 0
        ) {
          const total =
            existingEvidence.reduce(
              (sum, item) =>
                sum +
                Number(
                  item.score || 0
                ),
              0
            );

          const average =
            total /
            existingEvidence.length;

          setEvaluationScore(
            Number(
              average.toFixed(1)
            )
          );
        }
      }

      // ------------------------------------------------------
      // 5. GET JOB
      // ------------------------------------------------------

      const {
        data: jobData,
        error: jobError,
      } = await supabase
        .from("jobs")
        .select(
          "id, title, description, location, work_type"
        )
        .eq(
          "id",
          applicationData.job_id
        )
        .single();

      if (
        jobError ||
        !jobData
      ) {
        setError(
          "The job associated with this application was not found."
        );
        return;
      }

      setJob(
        jobData as Job
      );

      // ------------------------------------------------------
      // 6. GET EXACTLY THIS JOB'S QUESTIONS
      // ------------------------------------------------------

      const {
        data: questionData,
        error: questionError,
      } = await supabase
        .from("assessment_questions")
        .select(
          "id, job_id, question_number, question"
        )
        .eq(
          "job_id",
          applicationData.job_id
        )
        .order(
          "question_number",
          {
            ascending: true,
          }
        );

      if (questionError) {
        console.error(
          "Question loading error:",
          questionError
        );

        setError(
          "Could not load assessment questions."
        );
        return;
      }

      if (
        !questionData ||
        questionData.length !== 3
      ) {
        setError(
          "This job's assessment is not ready yet. The company must provide exactly 3 questions."
        );
        return;
      }

      setQuestions(
        questionData as Question[]
      );

      // ------------------------------------------------------
      // 7. LOAD EXISTING ANSWERS
      // ------------------------------------------------------

      const {
        data: existingAnswers,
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
          user.id
        );

      if (answersError) {
        console.error(
          "Existing answers error:",
          answersError
        );
      } else if (
        existingAnswers
      ) {
        const answerMap: Record<
          number,
          string
        > = {};

        existingAnswers.forEach(
          (item) => {
            answerMap[
              item.question_id
            ] = item.answer;
          }
        );

        setAnswers(
          answerMap
        );
      }
    } catch (err) {
      console.error(
        "Assessment loading error:",
        err
      );

      setError(
        "Something went wrong while loading the assessment."
      );
    } finally {
      setLoading(false);
    }
  }

  // ==========================================================
  // ANSWER UPDATE
  // ==========================================================

  function updateAnswer(
    questionId: number,
    value: string
  ) {
    if (
      submitted ||
      evaluating ||
      evaluationComplete
    ) {
      return;
    }

    setAnswers(
      (current) => ({
        ...current,
        [questionId]:
          value,
      })
    );
  }

  // ==========================================================
  // EVALUATION FUNCTION
  // ==========================================================

  async function runEvaluation() {
    if (!application) {
      setError(
        "Application information is missing."
      );
      return false;
    }

    setEvaluating(true);
    setError("");

    try {
      const response =
        await fetch(
          "/api/evaluate-application",
          {
            method: "POST",
            headers: {
              "Content-Type":
                "application/json",
            },
            body: JSON.stringify({
              applicationId:
                application.id,
            }),
          }
        );

      let data: any = null;

      try {
        data =
          await response.json();
      } catch {
        data = null;
      }

      if (
        !response.ok ||
        !data?.success
      ) {
        console.error(
          "Evaluation API error:",
          data
        );

        setError(
          data?.error ||
            "Your assessment was submitted, but automatic evaluation failed."
        );

        return false;
      }

      const score =
        Number(
          data.overallScore
        );

      setEvaluationComplete(
        true
      );

      setEvaluationScore(
        Number.isFinite(score)
          ? Number(
              score.toFixed(1)
            )
          : null
      );

      setSuccess(
        Number.isFinite(score)
          ? `Assessment evaluated successfully. Overall score: ${score.toFixed(
              1
            )} / 10`
          : "Assessment evaluated successfully."
      );

      return true;
    } catch (err) {
      console.error(
        "Automatic evaluation error:",
        err
      );

      setError(
        "Your assessment was submitted successfully, but automatic evaluation could not be completed."
      );

      return false;
    } finally {
      setEvaluating(false);
    }
  }

  // ==========================================================
  // SUBMIT ASSESSMENT
  // ==========================================================

  async function handleSubmit() {
    // --------------------------------------------------------
    // PREVENT SECOND SUBMISSION
    // --------------------------------------------------------

    if (
      submitted ||
      evaluating ||
      evaluationComplete
    ) {
      return;
    }

    setError("");
    setSuccess("");

    if (!application) {
      setError(
        "Application information is missing."
      );
      return;
    }

    if (questions.length !== 3) {
      setError(
        "Exactly 3 assessment questions are required."
      );
      return;
    }

    // --------------------------------------------------------
    // CHECK ALL ANSWERS
    // --------------------------------------------------------

    const missingAnswer =
      questions.some(
        (question) =>
          !answers[
            question.id
          ] ||
          !answers[
            question.id
          ].trim()
      );

    if (missingAnswer) {
      setError(
        "Please answer all 3 questions before submitting."
      );
      return;
    }

    setSubmitting(true);

    try {
      // ------------------------------------------------------
      // 1. GET CURRENT USER
      // ------------------------------------------------------

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (
        userError ||
        !user
      ) {
        router.push("/login");
        return;
      }

      // ------------------------------------------------------
      // 2. VERIFY APPLICATION
      // ------------------------------------------------------

      const {
        data: ownedApplication,
        error: ownedError,
      } = await supabase
        .from("applications")
        .select(
          "id, job_id, candidate_id, status"
        )
        .eq(
          "id",
          application.id
        )
        .eq(
          "candidate_id",
          user.id
        )
        .single();

      if (
        ownedError ||
        !ownedApplication
      ) {
        setError(
          "You are not authorized to submit this assessment."
        );
        return;
      }

      // ------------------------------------------------------
      // 3. BLOCK ONLY COMPLETED EVALUATION
      // ------------------------------------------------------

      if (
        ownedApplication.status ===
        "evaluated"
      ) {
        setSubmitted(true);
        setEvaluationComplete(
          true
        );

        setSuccess(
          "This assessment has already been evaluated."
        );

        return;
      }

      // ------------------------------------------------------
      // 4. IF ALREADY SUBMITTED BUT NOT EVALUATED
      // ------------------------------------------------------

      if (
        ownedApplication.status ===
        "assessment"
      ) {
        setSubmitted(true);

        setSuccess(
          "This assessment has already been submitted. Attempting evaluation..."
        );

        await runEvaluation();

        if (
          !evaluationComplete
        ) {
          // Keep candidate on page if
          // evaluation failed.
        }

        return;
      }

      // ------------------------------------------------------
      // 5. PREPARE ANSWERS
      // ------------------------------------------------------

      const rows =
        questions.map(
          (question) => ({
            application_id:
              application.id,
            question_id:
              question.id,
            candidate_id:
              user.id,
            answer:
              answers[
                question.id
              ].trim(),
          })
        );

      // ------------------------------------------------------
      // 6. SAVE ANSWERS
      // ------------------------------------------------------

      const {
        error: saveError,
      } = await supabase
        .from(
          "assessment_answers"
        )
        .insert(rows);

      if (saveError) {
        console.error(
          "Answer save error:",
          saveError
        );

        setError(
          saveError.message
        );

        return;
      }

      // ------------------------------------------------------
      // 7. UPDATE APPLICATION STATUS
      // ------------------------------------------------------

      const {
        error: statusError,
      } = await supabase
        .from("applications")
        .update({
          status:
            "assessment",
        })
        .eq(
          "id",
          application.id
        )
        .eq(
          "candidate_id",
          user.id
        );

      if (statusError) {
        console.error(
          "Status update error:",
          statusError
        );

        setError(
          "Your answers were saved, but the assessment status could not be updated."
        );

        return;
      }

      // ------------------------------------------------------
      // 8. LOCK FORM
      // ------------------------------------------------------

      setSubmitted(true);

      setSuccess(
        "Assessment submitted. Your responses are now being evaluated..."
      );

      // ------------------------------------------------------
      // 9. AUTOMATICALLY EVALUATE
      // ------------------------------------------------------

      const evaluated =
        await runEvaluation();

      // ------------------------------------------------------
      // 10. REDIRECT AFTER SUCCESS
      // ------------------------------------------------------

      if (evaluated) {
        setTimeout(() => {
          router.push(
            "/candidate/evidence"
          );

          router.refresh();
        }, 1200);
      }
    } catch (err) {
      console.error(
        "Assessment submission error:",
        err
      );

      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while submitting the assessment."
      );
    } finally {
      setSubmitting(false);
    }
  }

  // ==========================================================
  // RETRY EVALUATION
  // ==========================================================

  async function handleRetryEvaluation() {
    if (
      !application ||
      evaluationComplete ||
      evaluating
    ) {
      return;
    }

    setError("");
    setSuccess("");

    const success =
      await runEvaluation();

    if (success) {
      setTimeout(() => {
        router.push(
          "/candidate/evidence"
        );

        router.refresh();
      }, 1200);
    }
  }

  // ==========================================================
  // LOADING
  // ==========================================================

  if (loading) {
    return (
      <main className="min-h-screen bg-[#f8f8f5] text-[#111111]">

        <div className="flex min-h-screen items-center justify-center">

          <p className="text-sm text-gray-500">
            Loading your assessment...
          </p>

        </div>

      </main>
    );
  }

  // ==========================================================
  // INITIAL ERROR
  // ==========================================================

  if (
    error &&
    !application
  ) {
    return (
      <main className="min-h-screen bg-[#f8f8f5] text-[#111111]">

        <section className="mx-auto max-w-3xl px-6 py-20">

          <Link
            href="/candidate"
            className="text-sm text-[#607a9b] underline underline-offset-4"
          >
            ← Back to dashboard
          </Link>

          <div className="mt-8 rounded-3xl border border-red-200 bg-red-50 p-8">

            <p className="text-sm leading-6 text-red-600">
              {error}
            </p>

          </div>

        </section>

      </main>
    );
  }

  // ==========================================================
  // MAIN UI
  // ==========================================================

  return (
    <main className="min-h-screen bg-[#f8f8f5] text-[#111111]">

      {/* =====================================================
          HEADER
      ===================================================== */}

      <header className="border-b border-black/10">

        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">

          <Link
            href="/candidate"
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
              className="font-medium text-black"
            >
              Applications
            </Link>

            <Link
              href="/candidate/evidence"
              className="text-gray-600 hover:text-black"
            >
              Evidence
            </Link>

          </nav>

          <Link
            href="/candidate/profile"
            className="rounded-full border border-black/15 px-5 py-2.5 text-sm"
          >
            Profile
          </Link>

        </div>

      </header>


      {/* =====================================================
          CONTENT
      ===================================================== */}

      <section className="mx-auto max-w-4xl px-6 py-12 md:py-14">

        <Link
          href="/candidate/applications"
          className="text-sm text-[#607a9b] underline underline-offset-4"
        >
          ← Back to applications
        </Link>


        {/* ===================================================
            TITLE
        ==================================================== */}

        <div className="mt-8">

          <p className="text-xs uppercase tracking-[0.3em] text-[#607a9b]">
            Candidate assessment
          </p>

          <h1 className="mt-3 font-serif text-5xl">

            {evaluationComplete
              ? "Assessment evaluated."
              : submitted
              ? "Assessment submitted."
              : "Show your evidence."}

          </h1>

          {job && (
            <div className="mt-4">

              <p className="text-lg font-medium">
                {job.title}
              </p>

              <p className="mt-1 text-sm text-[#607a9b]">
                {job.location ||
                  "Location not specified"}
                {" · "}
                {job.work_type ||
                  "Work type not specified"}
              </p>

            </div>
          )}

          <p className="mt-4 max-w-2xl text-sm leading-6 text-gray-500">

            {evaluationComplete
              ? "Your responses have been evaluated and the evidence is ready to inspect."
              : submitted
              ? "Your three responses have been recorded. The assessment is locked while the evaluation is completed."
              : "Answer all three questions using your own reasoning and experience. Your answers will be evaluated against the requirements defined for this role."}

          </p>

        </div>


        {/* ===================================================
            EVALUATION COMPLETE
        ==================================================== */}

        {evaluationComplete ? (

          <div className="mt-10 rounded-3xl border border-green-200 bg-green-50 p-8">

            <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">

              <div>

                <div className="flex items-center gap-3">

                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#b7ff32] font-bold">
                    ✓
                  </div>

                  <h2 className="text-lg font-semibold">
                    Evaluation complete
                  </h2>

                </div>

                <p className="mt-3 text-sm leading-6 text-green-800">
                  Your assessment has been evaluated successfully.
                  You can now inspect the evidence behind your result.
                </p>

              </div>


              {evaluationScore !== null && (
                <div className="text-left sm:text-right">

                  <p className="text-xs uppercase tracking-[0.2em] text-green-700">
                    Evidence score
                  </p>

                  <p className="mt-1 text-4xl font-semibold">
                    {evaluationScore.toFixed(
                      1
                    )}
                    <span className="ml-1 text-sm font-normal text-green-700">
                      /10
                    </span>
                  </p>

                </div>
              )}

            </div>

            <Link
              href="/candidate/evidence"
              className="mt-7 inline-flex rounded-full bg-black px-6 py-3 text-sm font-medium text-white transition hover:bg-gray-800"
            >
              View evidence →
            </Link>

          </div>

        ) : submitted ? (

          /* =================================================
             SUBMITTED / EVALUATING
          ================================================== */

          <div className="mt-10 rounded-3xl border border-green-200 bg-green-50 p-8">

            <div className="flex items-start gap-4">

              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#b7ff32] font-bold">
                {evaluating
                  ? "…"
                  : "✓"}
              </div>

              <div className="flex-1">

                <h2 className="text-lg font-semibold">
                  Assessment submitted
                </h2>

                <p className="mt-2 text-sm leading-6 text-green-800">
                  Your answers are saved successfully.
                  The assessment is now locked and cannot
                  be submitted again.
                </p>

                <p className="mt-3 text-sm text-green-700">

                  {evaluating
                    ? "Evaluation status: Evaluating..."
                    : error
                    ? "Evaluation status: Evaluation failed"
                    : success ||
                      "Evaluation status: Evaluating..."}

                </p>

                {error && (
                  <button
                    type="button"
                    onClick={
                      handleRetryEvaluation
                    }
                    disabled={
                      evaluating
                    }
                    className="mt-5 rounded-full bg-black px-5 py-2.5 text-sm font-medium text-white disabled:opacity-50"
                  >
                    {evaluating
                      ? "Retrying..."
                      : "Retry evaluation"}
                  </button>
                )}

              </div>

            </div>

          </div>

        ) : (

          /* =================================================
             QUESTIONS
          ================================================== */

          <>

            <div className="mt-10 space-y-6">

              {questions.map(
                (question) => (

                  <div
                    key={
                      question.id
                    }
                    className="rounded-3xl border border-black/10 bg-white p-7 md:p-8"
                  >

                    <div className="flex items-center justify-between gap-4">

                      <p className="text-xs uppercase tracking-[0.2em] text-[#8a9bb2]">
                        Question{" "}
                        {question.question_number}
                      </p>

                      <span className="rounded-full bg-[#f0f0eb] px-3 py-1 text-xs text-gray-500">
                        Required
                      </span>

                    </div>

                    <h2 className="mt-4 text-lg font-medium leading-7">
                      {question.question}
                    </h2>

                    <textarea
                      value={
                        answers[
                          question.id
                        ] ||
                        ""
                      }
                      onChange={(e) =>
                        updateAnswer(
                          question.id,
                          e.target.value
                        )
                      }
                      placeholder="Write your answer here..."
                      rows={9}
                      disabled={
                        submitting ||
                        submitted ||
                        evaluating ||
                        evaluationComplete
                      }
                      className="mt-6 w-full resize-none rounded-2xl border border-black/15 bg-[#fafafa] px-5 py-4 text-sm leading-7 outline-none transition focus:border-black focus:bg-white disabled:cursor-not-allowed disabled:bg-gray-100"
                    />

                    <p className="mt-2 text-xs text-gray-400">
                      Explain your reasoning, decisions and approach clearly.
                    </p>

                  </div>

                )
              )}

            </div>


            {/* =================================================
                NOTICE
            ================================================== */}

            <div className="mt-6 rounded-2xl border border-black/10 bg-white px-6 py-5">

              <p className="text-sm font-medium">
                Before you submit
              </p>

              <p className="mt-2 text-sm leading-6 text-gray-500">
                Make sure all three answers are complete.
                Once submitted, this assessment will be locked
                and evaluated automatically.
              </p>

            </div>


            {/* =================================================
                ERROR
            ================================================== */}

            {error && (
              <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm leading-6 text-red-600">
                {error}
              </div>
            )}


            {/* =================================================
                SUBMIT
            ================================================== */}

            <div className="mt-8">

              <button
                type="button"
                onClick={
                  handleSubmit
                }
                disabled={
                  submitting ||
                  evaluating ||
                  questions.length !==
                    3
                }
                className="w-full rounded-2xl bg-black py-4 text-sm font-medium text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting
                  ? "Submitting and evaluating..."
                  : "Submit assessment"}
              </button>

            </div>

          </>

        )}


        {/* =====================================================
            SUCCESS
        ====================================================== */}

        {success &&
          !evaluationComplete &&
          submitted &&
          !evaluating && (
            <div className="mt-6 rounded-2xl border border-green-200 bg-green-50 px-5 py-4 text-sm leading-6 text-green-700">
              {success}
            </div>
          )}

      </section>

    </main>
  );
}