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

type Application = {
  id: number;
  job_id: number;
  candidate_id: string;
  status: string;
  applied_at: string;
};

type CandidateProfile = {
  id: string;
  full_name: string | null;
  email: string | null;
  target_role: string | null;
  skills: string[] | null;
  location: string | null;
  summary: string | null;
  years_experience: string | null;
  projects: unknown;
  experience: unknown;
  education: unknown;
};

const assistantSuggestions = [
  "Explain this role to me",
  "What should I prepare?",
  "How does my profile match?",
];

export default function CandidateJobDetailsPage() {
  const params = useParams();
  const router = useRouter();

  const jobId = Number(params.id);

  const [job, setJob] =
    useState<Job | null>(null);

  const [application, setApplication] =
    useState<Application | null>(null);

  const [profile, setProfile] =
    useState<CandidateProfile | null>(
      null
    );

  const [loading, setLoading] =
    useState(true);

  const [applying, setApplying] =
    useState(false);

  const [error, setError] =
    useState("");

  const [message, setMessage] =
    useState("");

  const [assistantOpen, setAssistantOpen] =
    useState(false);

  const [assistantQuestion, setAssistantQuestion] =
    useState("");

  const [assistantAnswer, setAssistantAnswer] =
    useState("");

  const [assistantLoading, setAssistantLoading] =
    useState(false);

  const [assistantError, setAssistantError] =
    useState("");

  useEffect(() => {
    if (!Number.isNaN(jobId)) {
      loadPage();
    }
  }, [jobId]);

  // =========================================================
  // LOAD PAGE
  // =========================================================

  async function loadPage() {
    try {
      setLoading(true);
      setError("");
      setMessage("");

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        router.push("/login");
        return;
      }

      // -----------------------------------------------------
      // PROFILE
      // -----------------------------------------------------

      const {
        data: profileData,
        error: profileError,
      } = await supabase
        .from("profiles")
        .select(
          `
            id,
            full_name,
            email,
            role,
            target_role,
            skills,
            location,
            summary,
            years_experience,
            projects,
            experience,
            education
          `
        )
        .eq("id", user.id)
        .single();

      if (
        profileError ||
        !profileData
      ) {
        setError(
          "Your profile could not be found."
        );
        return;
      }

      if (
        profileData.role !==
        "candidate"
      ) {
        router.push("/company");
        return;
      }

      setProfile(
        profileData as CandidateProfile
      );

      // -----------------------------------------------------
      // JOB
      // -----------------------------------------------------

      const {
        data: jobData,
        error: jobError,
      } = await supabase
        .from("jobs")
        .select(
          "id, company_id, title, description, location, work_type, experience, skills, salary, status, created_at"
        )
        .eq("id", jobId)
        .eq("status", "active")
        .single();

      if (
        jobError ||
        !jobData
      ) {
        setError(
          "This job does not exist or is no longer available."
        );
        return;
      }

      setJob(jobData as Job);

      // -----------------------------------------------------
      // APPLICATION
      // -----------------------------------------------------

      const {
        data: applicationData,
        error: applicationError,
      } = await supabase
        .from("applications")
        .select(
          "id, job_id, candidate_id, status, applied_at"
        )
        .eq("job_id", jobId)
        .eq("candidate_id", user.id)
        .maybeSingle();

      if (applicationError) {
        console.error(
          "Application lookup error:",
          applicationError
        );

        setError(
          "Could not check your application status."
        );

        return;
      }

      setApplication(
        applicationData || null
      );
    } catch (err) {
      console.error(
        "Job page error:",
        err
      );

      setError(
        "Something went wrong while loading this job."
      );
    } finally {
      setLoading(false);
    }
  }

  // =========================================================
  // APPLY
  // =========================================================

  async function handleApply() {
    setError("");
    setMessage("");

    if (application) {
      return;
    }

    setApplying(true);

    try {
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

      const {
        data: currentProfile,
        error: profileError,
      } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

      if (
        profileError ||
        currentProfile?.role !==
          "candidate"
      ) {
        setError(
          "Only candidate accounts can apply."
        );
        return;
      }

      const {
        data: currentJob,
        error: currentJobError,
      } = await supabase
        .from("jobs")
        .select("id")
        .eq("id", jobId)
        .eq("status", "active")
        .single();

      if (
        currentJobError ||
        !currentJob
      ) {
        setError(
          "This job is no longer accepting applications."
        );
        return;
      }

      const {
        data: newApplication,
        error: insertError,
      } = await supabase
        .from("applications")
        .insert({
          job_id: jobId,
          candidate_id: user.id,
          status: "applied",
        })
        .select(
          "id, job_id, candidate_id, status, applied_at"
        )
        .single();

      if (insertError) {
        console.error(
          "Application insert error:",
          insertError
        );

        if (
          insertError.code ===
          "23505"
        ) {
          const {
            data: existingApplication,
          } = await supabase
            .from("applications")
            .select(
              "id, job_id, candidate_id, status, applied_at"
            )
            .eq(
              "job_id",
              jobId
            )
            .eq(
              "candidate_id",
              user.id
            )
            .single();

          if (
            existingApplication
          ) {
            setApplication(
              existingApplication
            );

            if (
              existingApplication.status ===
              "evaluated"
            ) {
              setMessage(
                "You have already completed and submitted the assessment."
              );
            } else if (
              existingApplication.status ===
              "assessment"
            ) {
              setMessage(
                "Your assessment has already been submitted."
              );
            } else {
              setMessage(
                "You have already applied for this job."
              );
            }

            return;
          }
        }

        setError(
          insertError.message
        );
        return;
      }

      if (!newApplication) {
        setError(
          "Application could not be created."
        );
        return;
      }

      setApplication(
        newApplication
      );

      setMessage(
        "Application submitted successfully. Your assessment is now available."
      );
    } catch (err) {
      console.error(
        "Apply error:",
        err
      );

      setError(
        "Something went wrong while applying."
      );
    } finally {
      setApplying(false);
    }
  }

  // =========================================================
  // AI ASSISTANT
  // =========================================================

  async function askAssistant(
    question: string
  ) {
    if (
      !question.trim() ||
      !job ||
      !profile
    ) {
      return;
    }

    try {
      setAssistantLoading(true);
      setAssistantError("");
      setAssistantAnswer("");
      setAssistantQuestion(
        question
      );

      const response =
        await fetch(
          "/api/job-assistant",
          {
            method: "POST",
            headers: {
              "Content-Type":
                "application/json",
            },
            body: JSON.stringify({
              question: question.trim(),
              jobId: job.id,
              job: {
                title: job.title,
                description:
                  job.description,
                location:
                  job.location,
                work_type:
                  job.work_type,
                experience:
                  job.experience,
                skills:
                  job.skills,
                salary:
                  job.salary,
              },
              profile: {
                full_name:
                  profile.full_name,
                target_role:
                  profile.target_role,
                skills:
                  profile.skills,
                location:
                  profile.location,
                summary:
                  profile.summary,
                years_experience:
                  profile.years_experience,
                projects:
                  profile.projects,
                experience:
                  profile.experience,
                education:
                  profile.education,
              },
            }),
          }
        );

      const data =
        await response.json();

      if (
        !response.ok ||
        !data.success
      ) {
        throw new Error(
          data.error ||
            "AI assistant failed."
        );
      }

      setAssistantAnswer(
        data.answer
      );
    } catch (err) {
      console.error(
        "AI assistant error:",
        err
      );

      setAssistantError(
        err instanceof Error
          ? err.message
          : "Could not get an AI response."
      );
    } finally {
      setAssistantLoading(false);
    }
  }

  // =========================================================
  // LOADING
  // =========================================================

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

  // =========================================================
  // ERROR
  // =========================================================

  if (!job) {
    return (
      <main className="min-h-screen bg-[#f8f8f5] text-[#111111]">

        <section className="mx-auto max-w-3xl px-6 py-20">

          <Link
            href="/candidate/jobs"
            className="text-sm text-[#607a9b] underline underline-offset-4"
          >
            ← Back to jobs
          </Link>

          <div className="mt-8 rounded-3xl border border-red-200 bg-red-50 p-8">

            <p className="text-sm leading-6 text-red-600">
              {error ||
                "Job not found."}
            </p>

          </div>

        </section>

      </main>
    );
  }

  const isApplied =
    Boolean(application);

  const isAssessment =
    application?.status ===
    "assessment";

  const isEvaluated =
    application?.status ===
    "evaluated";

  return (
    <main className="min-h-screen bg-[#f8f8f5] text-[#111111]">

      {/* =====================================================
          NAVBAR
      ====================================================== */}

      <header className="border-b border-black/10 bg-[#f8f8f5]">

        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">

          <Link
            href="/candidate"
            className="text-lg font-semibold tracking-[0.25em]"
          >
            EVIDENCE
          </Link>

          <nav className="hidden items-center gap-7 text-sm md:flex">

            <Link
              href="/candidate"
              className="text-gray-600 hover:text-black"
            >
              Dashboard
            </Link>

            <Link
              href="/candidate/jobs"
              className="font-medium text-black"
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
              className="text-gray-600 hover:text-black"
            >
              Evidence
            </Link>

            <Link
              href="/community"
              className="text-gray-600 hover:text-black"
            >
              Community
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
      ====================================================== */}

      <section className="mx-auto max-w-5xl px-6 py-14">

        <Link
          href="/candidate/jobs"
          className="text-sm text-[#607a9b] underline underline-offset-4"
        >
          ← Back to jobs
        </Link>


        {/* ===================================================
            JOB HEADER
        ==================================================== */}

        <div className="mt-8 rounded-3xl border border-black/10 bg-white p-8 md:p-10">

          <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">

            <div>

              <p className="text-sm font-medium uppercase tracking-[0.18em] text-[#8a9bb2]">
                Company
              </p>

              <h1 className="mt-3 font-serif text-4xl md:text-5xl">
                {job.title}
              </h1>

              <p className="mt-4 text-base text-[#607a9b]">
                {job.location ||
                  "Location not specified"}
                {" · "}
                {job.work_type ||
                  "Work type not specified"}
              </p>

            </div>

            <span
              className={`w-fit rounded-full px-5 py-2 text-xs font-semibold ${
                job.status ===
                "active"
                  ? "bg-[#b7ff32] text-black"
                  : "bg-gray-200 text-gray-600"
              }`}
            >
              {(job.status ||
                "active"
              ).toUpperCase()}
            </span>

          </div>


          {/* JOB INFO */}

          <div className="mt-8 grid gap-6 border-t border-black/10 pt-8 md:grid-cols-3">

            <div>

              <p className="text-xs uppercase tracking-wide text-[#8a9bb2]">
                Experience
              </p>

              <p className="mt-2 text-sm font-medium">
                {job.experience ||
                  "Not specified"}
              </p>

            </div>

            <div>

              <p className="text-xs uppercase tracking-wide text-[#8a9bb2]">
                Work type
              </p>

              <p className="mt-2 text-sm font-medium">
                {job.work_type ||
                  "Not specified"}
              </p>

            </div>

            <div>

              <p className="text-xs uppercase tracking-wide text-[#8a9bb2]">
                Salary
              </p>

              <p className="mt-2 text-sm font-medium">
                {job.salary ||
                  "Not specified"}
              </p>

            </div>

          </div>

        </div>


        {/* ===================================================
            DESCRIPTION + SKILLS
        ==================================================== */}

        <div className="mt-6 grid gap-6 md:grid-cols-[1fr_300px]">

          <div className="rounded-3xl border border-black/10 bg-white p-8">

            <p className="text-xs uppercase tracking-[0.25em] text-[#607a9b]">
              About the role
            </p>

            <h2 className="mt-2 font-serif text-3xl">
              Job description
            </h2>

            <div className="mt-6 whitespace-pre-line text-sm leading-7 text-[#607a9b]">
              {job.description}
            </div>

          </div>


          <div className="rounded-3xl border border-black/10 bg-white p-8">

            <p className="text-xs uppercase tracking-[0.25em] text-[#607a9b]">
              Requirements
            </p>

            <h2 className="mt-2 font-serif text-3xl">
              Skills
            </h2>

            {job.skills &&
            job.skills.length >
              0 ? (

              <div className="mt-6 flex flex-wrap gap-2">

                {job.skills.map(
                  (skill) => (

                    <span
                      key={skill}
                      className="rounded-full bg-[#f1f1ed] px-3 py-2 text-xs text-[#607a9b]"
                    >
                      {skill}
                    </span>

                  )
                )}

              </div>

            ) : (

              <p className="mt-6 text-sm text-gray-500">
                No specific skills listed.
              </p>

            )}

          </div>

        </div>


        {/* ===================================================
            AI JOB ASSISTANT
        ==================================================== */}

        <section className="mt-6 rounded-3xl bg-[#111116] p-8 text-white md:p-9">

          <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">

            <div>

              <div className="flex items-center gap-2">

                <span className="h-2.5 w-2.5 rounded-full bg-[#b7ff32]" />

                <p className="text-xs uppercase tracking-[0.25em] text-gray-400">
                  AI job assistant
                </p>

              </div>

              <h2 className="mt-3 font-serif text-3xl md:text-4xl">
                Understand this role before you apply.
              </h2>

              <p className="mt-3 max-w-2xl text-sm leading-6 text-gray-400">
                Ask about the role, preparation, or how your
                current profile matches the job requirements.
              </p>

            </div>

            <button
              type="button"
              onClick={() =>
                setAssistantOpen(
                  !assistantOpen
                )
              }
              className="w-fit shrink-0 rounded-full bg-[#b7ff32] px-6 py-3 text-sm font-semibold text-black"
            >
              {assistantOpen
                ? "Close assistant"
                : "Ask AI about this job →"}
            </button>

          </div>


          {assistantOpen && (

            <div className="mt-8 border-t border-white/10 pt-7">

              <div className="flex flex-wrap gap-2">

                {assistantSuggestions.map(
                  (suggestion) => (

                    <button
                      key={
                        suggestion
                      }
                      type="button"
                      onClick={() =>
                        askAssistant(
                          suggestion
                        )
                      }
                      disabled={
                        assistantLoading
                      }
                      className="rounded-full border border-white/15 px-4 py-2 text-xs text-white/80 transition hover:bg-white hover:text-black disabled:opacity-50"
                    >
                      {suggestion}
                    </button>

                  )
                )}

              </div>


              <div className="mt-5">

                <textarea
                  value={
                    assistantQuestion
                  }
                  onChange={(e) =>
                    setAssistantQuestion(
                      e.target.value
                    )
                  }
                  rows={3}
                  placeholder="Ask something specific about this job..."
                  className="w-full resize-none rounded-2xl border border-white/10 bg-white/5 px-5 py-4 text-sm leading-6 text-white outline-none placeholder:text-white/30 focus:border-white/30"
                />

                <button
                  type="button"
                  onClick={() =>
                    askAssistant(
                      assistantQuestion
                    )
                  }
                  disabled={
                    assistantLoading ||
                    !assistantQuestion.trim()
                  }
                  className="mt-4 rounded-full bg-white px-5 py-2.5 text-sm font-medium text-black disabled:opacity-50"
                >
                  {assistantLoading
                    ? "Thinking..."
                    : "Ask AI"}
                </button>

              </div>


              {assistantError && (
                <div className="mt-5 rounded-2xl border border-red-300/20 bg-red-500/10 px-5 py-4 text-sm text-red-200">
                  {assistantError}
                </div>
              )}


              {assistantAnswer && (
                <div className="mt-6 rounded-2xl bg-white p-6 text-black">

                  <div className="flex items-center justify-between">

                    <p className="text-xs uppercase tracking-[0.2em] text-[#607a9b]">
                      AI guidance
                    </p>

                    <span className="rounded-full bg-[#b7ff32] px-3 py-1 text-[10px] font-semibold">
                      PERSONALIZED
                    </span>

                  </div>

                  <p className="mt-5 whitespace-pre-line text-sm leading-7 text-gray-700">
                    {assistantAnswer.replace(/\*\*/g, "")}
                  </p>

                </div>
              )}

            </div>

          )}

        </section>


        {/* ===================================================
            APPLICATION / ASSESSMENT
        ==================================================== */}

        <div className="mt-6 rounded-3xl bg-black p-8 text-white">

          {/* NOT APPLIED */}

          {!isApplied ? (

            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">

              <div>

                <p className="text-xs uppercase tracking-[0.25em] text-gray-400">
                  Interested?
                </p>

                <h2 className="mt-2 font-serif text-3xl">
                  Apply for this role.
                </h2>

                <p className="mt-2 max-w-xl text-sm leading-6 text-gray-400">
                  Submit your profile first. Once your application
                  is created, the role-specific assessment will be unlocked.
                </p>

              </div>

              <button
                type="button"
                onClick={
                  handleApply
                }
                disabled={
                  applying
                }
                className="shrink-0 rounded-xl bg-[#b7ff32] px-8 py-4 text-sm font-semibold text-black transition hover:bg-[#a8ef25] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {applying
                  ? "Applying..."
                  : "Apply now"}
              </button>

            </div>

          ) : isEvaluated ? (

            /* EVALUATED */

            <div>

              <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">

                <div>

                  <div className="flex items-center gap-3">

                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#b7ff32] text-sm font-bold text-black">
                      ✓
                    </span>

                    <p className="text-xs uppercase tracking-[0.25em] text-[#b7ff32]">
                      Evaluation complete
                    </p>

                  </div>

                  <h2 className="mt-3 font-serif text-3xl">
                    Your assessment has been evaluated.
                  </h2>

                  <p className="mt-2 max-w-xl text-sm leading-6 text-gray-400">
                    Your responses have been evaluated and
                    the evidence behind your score is ready.
                  </p>

                </div>

                <Link
                  href="/candidate/evidence"
                  className="shrink-0 rounded-xl bg-[#b7ff32] px-8 py-4 text-center text-sm font-semibold text-black transition hover:bg-[#a8ef25]"
                >
                  View evidence →
                </Link>

              </div>

              <div className="mt-7 border-t border-white/10 pt-5">

                <div className="flex flex-wrap items-center gap-x-8 gap-y-3 text-sm">

                  <div>

                    <span className="text-gray-500">
                      Status
                    </span>

                    <span className="ml-2 font-medium text-[#b7ff32]">
                      EVALUATED
                    </span>

                  </div>

                  <div>

                    <span className="text-gray-500">
                      Applied
                    </span>

                    <span className="ml-2 font-medium">
                      {new Date(
                        application!.applied_at
                      ).toLocaleDateString()}
                    </span>

                  </div>

                </div>

              </div>

            </div>

          ) : isAssessment ? (

            /* ASSESSMENT SUBMITTED */

            <div>

              <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">

                <div>

                  <div className="flex items-center gap-3">

                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#b7ff32] text-sm font-bold text-black">
                      ✓
                    </span>

                    <p className="text-xs uppercase tracking-[0.25em] text-[#b7ff32]">
                      Assessment submitted
                    </p>

                  </div>

                  <h2 className="mt-3 font-serif text-3xl">
                    Your answers are being evaluated.
                  </h2>

                  <p className="mt-2 max-w-xl text-sm leading-6 text-gray-400">
                    Your three answers have been submitted.
                    The evaluation will appear in your evidence
                    once processing is complete.
                  </p>

                </div>

                <Link
                  href="/candidate/evidence"
                  className="shrink-0 rounded-xl border border-white/20 px-7 py-4 text-center text-sm font-semibold text-white transition hover:bg-white hover:text-black"
                >
                  View evidence →
                </Link>

              </div>

              <div className="mt-7 border-t border-white/10 pt-5">

                <div className="flex flex-wrap items-center gap-x-8 gap-y-3 text-sm">

                  <div>

                    <span className="text-gray-500">
                      Status
                    </span>

                    <span className="ml-2 font-medium">
                      ASSESSMENT
                    </span>

                  </div>

                  <div>

                    <span className="text-gray-500">
                      Applied
                    </span>

                    <span className="ml-2 font-medium">
                      {new Date(
                        application!.applied_at
                      ).toLocaleDateString()}
                    </span>

                  </div>

                </div>

              </div>

            </div>

          ) : (

            /* APPLIED */

            <div>

              <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">

                <div>

                  <div className="flex items-center gap-3">

                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#b7ff32] text-sm font-bold text-black">
                      ✓
                    </span>

                    <p className="text-xs uppercase tracking-[0.25em] text-[#b7ff32]">
                      Application submitted
                    </p>

                  </div>

                  <h2 className="mt-3 font-serif text-3xl">
                    Your assessment is ready.
                  </h2>

                  <p className="mt-2 max-w-xl text-sm leading-6 text-gray-400">
                    Complete the three questions created specifically
                    for this {job.title} role.
                  </p>

                </div>

                <Link
                  href={`/candidate/assessment/${application!.id}`}
                  className="shrink-0 rounded-xl bg-[#b7ff32] px-8 py-4 text-center text-sm font-semibold text-black transition hover:bg-[#a8ef25]"
                >
                  Take assessment →
                </Link>

              </div>

              <div className="mt-7 border-t border-white/10 pt-5">

                <div className="flex flex-wrap items-center gap-x-8 gap-y-3 text-sm">

                  <div>

                    <span className="text-gray-500">
                      Status
                    </span>

                    <span className="ml-2 font-medium">
                      APPLIED
                    </span>

                  </div>

                  <div>

                    <span className="text-gray-500">
                      Applied
                    </span>

                    <span className="ml-2 font-medium">
                      {new Date(
                        application!.applied_at
                      ).toLocaleDateString()}
                    </span>

                  </div>

                </div>

              </div>

            </div>

          )}

        </div>


        {/* SUCCESS */}

        {message && (
          <div className="mt-4 rounded-2xl border border-green-200 bg-green-50 px-5 py-4 text-sm text-green-700">
            {message}
          </div>
        )}


        {/* ERROR */}

        {error && (
          <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-600">
            {error}
          </div>
        )}

      </section>

    </main>
  );
}