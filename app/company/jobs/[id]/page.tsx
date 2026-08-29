"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Job = {
  id: number;
  company_id: string;
  title: string;
  description: string;
  location: string | null;
  work_type: string | null;
  experience: string | null;
  skills: string[] | null;
  salary: string | null;
  status: string | null;
  created_at: string;
};

type Question = {
  id: number;
  job_id: number;
  question_number: number;
  question: string;
  expected_answer: string | null;
  evaluation_criteria: unknown;
};

export default function CompanyJobDetailsPage() {
  const params = useParams();
  const router = useRouter();

  const jobId = Number(params.id);

  const [job, setJob] = useState<Job | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [companyName, setCompanyName] = useState("Company");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!Number.isNaN(jobId)) {
      loadJob();
    }
  }, [jobId]);

  async function loadJob() {
    try {
      setLoading(true);
      setError("");

      // --------------------------------------------
      // 1. GET LOGGED-IN USER
      // --------------------------------------------

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        router.push("/login");
        return;
      }

      // --------------------------------------------
      // 2. VERIFY COMPANY ACCOUNT
      // --------------------------------------------

      const { data: profile, error: profileError } =
        await supabase
          .from("profiles")
          .select("role, company_name, full_name")
          .eq("id", user.id)
          .single();

      if (profileError || !profile) {
        setError("Company profile could not be found.");
        return;
      }

      if (profile.role !== "company") {
        router.push("/candidate");
        return;
      }

      setCompanyName(
        profile.company_name ||
          profile.full_name ||
          "Company"
      );

      // --------------------------------------------
      // 3. LOAD ONLY THIS COMPANY'S JOB
      // --------------------------------------------

      const { data: jobData, error: jobError } =
        await supabase
          .from("jobs")
          .select(
            "id, company_id, title, description, location, work_type, experience, skills, salary, status, created_at"
          )
          .eq("id", jobId)
          .eq("company_id", user.id)
          .single();

      if (jobError || !jobData) {
        setError(
          "This job does not exist or does not belong to your company."
        );
        return;
      }

      setJob(jobData);

      // --------------------------------------------
      // 4. LOAD QUESTIONS
      // --------------------------------------------

      const {
        data: questionData,
        error: questionError,
      } = await supabase
        .from("assessment_questions")
        .select(
          "id, job_id, question_number, question, expected_answer, evaluation_criteria"
        )
        .eq("job_id", jobId)
        .order("question_number", {
          ascending: true,
        });

      if (questionError) {
        console.error(
          "Questions error:",
          questionError
        );

        setError(questionError.message);
        return;
      }

      setQuestions(questionData || []);
    } catch (err) {
      console.error(err);
      setError(
        "Something went wrong while loading this job."
      );
    } finally {
      setLoading(false);
    }
  }

  // --------------------------------------------
  // CLOSE JOB
  // --------------------------------------------

  async function closeJob() {
    if (!job) {
      return;
    }

    const confirmed = window.confirm(
      "Are you sure you want to close this job?"
    );

    if (!confirmed) {
      return;
    }

    const { error: updateError } = await supabase
      .from("jobs")
      .update({ status: "closed" })
      .eq("id", job.id)
      .eq("company_id", job.company_id);

    if (updateError) {
      setError(updateError.message);
      return;
    }

    await loadJob();
  }

  // --------------------------------------------
  // LOADING
  // --------------------------------------------

  if (loading) {
    return (
      <main className="min-h-screen bg-[#f8f8f5] text-[#111111]">

        <div className="flex min-h-screen items-center justify-center">

          <p className="text-sm text-gray-500">
            Loading job details...
          </p>

        </div>

      </main>
    );
  }

  // --------------------------------------------
  // ERROR / NO JOB
  // --------------------------------------------

  if (!job) {
    return (
      <main className="min-h-screen bg-[#f8f8f5] text-[#111111]">

        <section className="mx-auto max-w-4xl px-6 py-16">

          <Link
            href="/company/jobs"
            className="text-sm text-[#607a9b] underline underline-offset-4"
          >
            ← Back to jobs
          </Link>

          <div className="mt-8 rounded-3xl border border-red-200 bg-red-50 p-8">

            <p className="text-sm text-red-600">
              {error || "Job not found."}
            </p>

          </div>

        </section>

      </main>
    );
  }

  const assessmentReady = questions.length === 3;

  return (
    <main className="min-h-screen bg-[#f8f8f5] text-[#111111]">

      {/* =================================================
          NAVBAR
      ================================================= */}

      <header className="border-b border-black/10 bg-[#f8f8f5]">

        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">

          <Link
            href="/company"
            className="text-lg font-semibold tracking-[0.25em]"
          >
            EVIDENCE
          </Link>

          <nav className="hidden items-center gap-8 text-sm md:flex">

            <Link
              href="/company"
              className="text-gray-600 hover:text-black"
            >
              Dashboard
            </Link>

            <Link
              href="/company/jobs"
              className="font-medium text-black"
            >
              Jobs
            </Link>

            <Link
              href="/company/candidates"
              className="text-gray-600 hover:text-black"
            >
              Candidates
            </Link>

            <Link
              href="/company/evidence"
              className="text-gray-600 hover:text-black"
            >
              Evidence
            </Link>

          </nav>

          <Link
            href="/company"
            className="rounded-full border border-black/15 bg-white px-5 py-2.5 text-sm"
          >
            {companyName}
          </Link>

        </div>

      </header>


      {/* =================================================
          PAGE
      ================================================= */}

      <section className="mx-auto max-w-5xl px-6 py-12">

        <Link
          href="/company/jobs"
          className="text-sm text-[#607a9b] underline underline-offset-4"
        >
          ← Back to jobs
        </Link>


        {/* =================================================
            JOB HEADER
        ================================================= */}

        <div className="mt-8 rounded-3xl border border-black/10 bg-white p-8 md:p-10">

          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-start">

            <div>

              <p className="text-xs uppercase tracking-[0.2em] text-[#8a9bb2]">
                {companyName}
              </p>

              <h1 className="mt-3 font-serif text-4xl md:text-5xl">
                {job.title}
              </h1>

              <p className="mt-4 text-[#607a9b]">
                {job.location || "Location not specified"} ·{" "}
                {job.work_type || "Work type not specified"}
              </p>

            </div>

            <span
              className={`w-fit rounded-full px-4 py-2 text-xs font-semibold ${
                job.status === "active"
                  ? "bg-[#b7ff32] text-black"
                  : "bg-gray-200 text-gray-600"
              }`}
            >
              {(job.status || "active").toUpperCase()}
            </span>

          </div>


          {/* JOB INFO */}

          <div className="mt-8 grid gap-5 border-t border-black/10 pt-8 md:grid-cols-3">

            <div>

              <p className="text-xs uppercase tracking-wide text-[#8a9bb2]">
                Experience
              </p>

              <p className="mt-2 text-sm font-medium">
                {job.experience || "Not specified"}
              </p>

            </div>

            <div>

              <p className="text-xs uppercase tracking-wide text-[#8a9bb2]">
                Salary
              </p>

              <p className="mt-2 text-sm font-medium">
                {job.salary || "Not specified"}
              </p>

            </div>

            <div>

              <p className="text-xs uppercase tracking-wide text-[#8a9bb2]">
                Assessment
              </p>

              <div className="mt-2 flex items-center gap-2">

                <p className="text-sm font-medium">
                  {questions.length} / 3 questions
                </p>

                {assessmentReady && (
                  <span className="rounded-full bg-[#b7ff32] px-2.5 py-1 text-[10px] font-semibold">
                    READY
                  </span>
                )}

              </div>

            </div>

          </div>

        </div>


        {/* =================================================
            DESCRIPTION
        ================================================= */}

        <div className="mt-6 rounded-3xl border border-black/10 bg-white p-8">

          <p className="text-xs uppercase tracking-[0.25em] text-[#607a9b]">
            About the role
          </p>

          <h2 className="mt-2 font-serif text-3xl">
            Job description
          </h2>

          <div className="mt-6 whitespace-pre-line text-sm leading-7 text-[#607a9b]">
            {job.description}
          </div>

          {job.skills && job.skills.length > 0 && (

            <div className="mt-8">

              <p className="text-xs uppercase tracking-wide text-[#8a9bb2]">
                Required skills
              </p>

              <div className="mt-3 flex flex-wrap gap-2">

                {job.skills.map((skill) => (

                  <span
                    key={skill}
                    className="rounded-full bg-[#f1f1ed] px-3 py-2 text-xs text-[#607a9b]"
                  >
                    {skill}
                  </span>

                ))}

              </div>

            </div>

          )}

        </div>


        {/* =================================================
            ASSESSMENT
        ================================================= */}

        <div className="mt-6 rounded-3xl border border-black/10 bg-white p-8">

          <div className="flex items-start justify-between gap-6">

            <div>

              <p className="text-xs uppercase tracking-[0.25em] text-[#607a9b]">
                Assessment
              </p>

              <h2 className="mt-2 font-serif text-3xl">
                Evidence questions
              </h2>

              <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-500">
                These are the questions candidates will answer
                after applying. The expected answers remain private
                and are used as the reference for AI evaluation.
              </p>

            </div>

            <span
              className={`rounded-full px-4 py-2 text-xs font-medium ${
                assessmentReady
                  ? "bg-[#b7ff32] text-black"
                  : "bg-[#f1f1ed] text-gray-500"
              }`}
            >
              {questions.length} / 3
            </span>

          </div>


          <div className="mt-7 space-y-5">

            {questions.length === 0 ? (

              <div className="rounded-2xl border border-dashed border-black/15 p-8 text-center">

                <p className="font-medium">
                  No assessment questions yet.
                </p>

                <p className="mt-2 text-sm text-gray-500">
                  Add 3 questions and expected answers to make
                  this job assessment-ready.
                </p>

              </div>

            ) : (

              questions.map((item) => {

                const hasExpectedAnswer =
                  Boolean(
                    item.expected_answer?.trim()
                  );

                const hasCriteria =
                  item.evaluation_criteria !== null &&
                  item.evaluation_criteria !== undefined;

                return (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-black/10 bg-[#fafafa] p-6"
                  >

                    {/* QUESTION */}

                    <p className="text-xs uppercase tracking-[0.2em] text-[#8a9bb2]">
                      Question {item.question_number}
                    </p>

                    <p className="mt-3 text-sm font-medium leading-6">
                      {item.question}
                    </p>


                    {/* AI REFERENCE STATUS */}

                    <div className="mt-5 rounded-xl border border-black/10 bg-white p-4">

                      <div className="flex items-center justify-between gap-4">

                        <div>

                          <p className="text-xs uppercase tracking-wide text-[#8a9bb2]">
                            AI evaluation reference
                          </p>

                          <p className="mt-2 text-sm font-medium">
                            {hasExpectedAnswer
                              ? "Reference answer configured"
                              : "Reference answer missing"}
                          </p>

                        </div>

                        <span
                          className={`rounded-full px-3 py-1 text-xs font-medium ${
                            hasExpectedAnswer
                              ? "bg-[#b7ff32] text-black"
                              : "bg-red-50 text-red-600"
                          }`}
                        >
                          {hasExpectedAnswer
                            ? "READY"
                            : "INCOMPLETE"}
                        </span>

                      </div>


                      <p className="mt-3 text-xs leading-5 text-gray-400">
                        {hasCriteria
                          ? "AI evaluation criteria have been generated for this question."
                          : "AI will derive evaluation criteria from the company's expected answer before evaluation."}
                      </p>

                    </div>

                  </div>
                );
              })

            )}

          </div>

        </div>


        {/* =================================================
            COMPANY ACTIONS
        ================================================= */}

        <div className="mt-6 rounded-3xl bg-black p-8 text-white">

          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">

            <div>

              <p className="text-xs uppercase tracking-[0.25em] text-gray-400">
                Manage vacancy
              </p>

              <h2 className="mt-2 font-serif text-3xl">
                Manage this job.
              </h2>

              <p className="mt-2 text-sm text-gray-400">
                View applicants, manage the vacancy and update
                the assessment.
              </p>

            </div>


            <div className="flex flex-wrap gap-3">

              <Link
                href="/company/applications"
                className="rounded-xl border border-white/20 px-5 py-3 text-sm hover:bg-white hover:text-black"
              >
                View applicants
              </Link>

              <Link
                href={`/company/jobs/${job.id}/edit`}
                className="rounded-xl bg-white px-5 py-3 text-sm font-medium text-black hover:bg-gray-200"
              >
                Edit assessment
              </Link>

              {job.status === "active" && (

                <button
                  type="button"
                  onClick={closeJob}
                  className="rounded-xl bg-white px-5 py-3 text-sm font-medium text-black hover:bg-gray-200"
                >
                  Close job
                </button>

              )}

            </div>

          </div>

        </div>


        {/* =================================================
            ERROR
        ================================================= */}

        {error && (
          <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-600">
            {error}
          </div>
        )}

      </section>

    </main>
  );
}