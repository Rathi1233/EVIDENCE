"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Application = {
  id: number;
  job_id: number;
  candidate_id: string;
  status: string | null;
  applied_at: string;
};

type Job = {
  id: number;
  title: string;
  description: string;
  location: string | null;
  work_type: string | null;
  experience: string | null;
  skills: string[] | null;
  salary: string | null;
  status: string | null;
};

type Evidence = {
  id: number;
  application_id: number;
  question_id: number;
  score: number | null;
  evidence_strength: string | null;
};

export default function CandidateApplicationPage() {
  const params = useParams();

  const applicationId = Number(
    params?.id
  );

  const [application, setApplication] =
    useState<Application | null>(null);

  const [job, setJob] =
    useState<Job | null>(null);

  const [evidence, setEvidence] =
    useState<Evidence[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  useEffect(() => {
    if (
      Number.isFinite(applicationId)
    ) {
      loadApplication();
    }
  }, [applicationId]);

  async function loadApplication() {
    try {
      setLoading(true);
      setError("");

      // ======================================================
      // USER
      // ======================================================

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        window.location.href = "/login";
        return;
      }

      // ======================================================
      // APPLICATION
      // ======================================================

      const {
        data: applicationData,
        error: applicationError,
      } = await supabase
        .from("applications")
        .select(
          "id, job_id, candidate_id, status, applied_at"
        )
        .eq(
          "id",
          applicationId
        )
        .eq(
          "candidate_id",
          user.id
        )
        .single();

      if (applicationError) {
        throw new Error(
          applicationError.message
        );
      }

      if (!applicationData) {
        throw new Error(
          "Application not found."
        );
      }

      setApplication(
        applicationData as Application
      );

      // ======================================================
      // JOB
      // ======================================================

      const {
        data: jobData,
        error: jobError,
      } = await supabase
        .from("jobs")
        .select(
          "id, title, description, location, work_type, experience, skills, salary, status"
        )
        .eq(
          "id",
          applicationData.job_id
        )
        .single();

      if (jobError) {
        console.error(
          "Job error:",
          jobError
        );
      } else {
        setJob(
          jobData as Job
        );
      }

      // ======================================================
      // EVIDENCE
      // ======================================================

      const {
        data: evidenceData,
        error: evidenceError,
      } = await supabase
        .from("evidence")
        .select(
          "id, application_id, question_id, score, evidence_strength"
        )
        .eq(
          "application_id",
          applicationId
        );

      if (evidenceError) {
        console.error(
          "Evidence error:",
          evidenceError
        );
      } else {
        setEvidence(
          (evidenceData ||
            []) as Evidence[]
        );
      }
    } catch (err) {
      console.error(
        "Application detail error:",
        err
      );

      setError(
        err instanceof Error
          ? err.message
          : "Could not load this application."
      );
    } finally {
      setLoading(false);
    }
  }

  // ========================================================
  // LOADING
  // ========================================================

  if (loading) {
    return (
      <main className="min-h-screen bg-[#f8f8f5] text-[#111111]">

        <div className="flex min-h-screen items-center justify-center">

          <p className="text-sm text-gray-500">
            Loading application...
          </p>

        </div>

      </main>
    );
  }

  // ========================================================
  // ERROR
  // ========================================================

  if (error || !application) {
    return (
      <main className="min-h-screen bg-[#f8f8f5] text-[#111111]">

        <section className="mx-auto max-w-3xl px-6 py-16">

          <Link
            href="/candidate/applications"
            className="text-sm text-[#607a9b] underline underline-offset-4"
          >
            ← Back to applications
          </Link>

          <div className="mt-8 rounded-3xl border border-red-200 bg-red-50 p-8">

            <h1 className="font-serif text-3xl">
              Application unavailable
            </h1>

            <p className="mt-3 text-sm leading-6 text-red-700">
              {error ||
                "This application could not be found."}
            </p>

          </div>

        </section>

      </main>
    );
  }

  // ========================================================
  // STATUS
  // ========================================================

  const status =
    (
      application.status ||
      "applied"
    ).toLowerCase();

  const isSelected =
    status === "selected";

  const isEvaluated =
    status === "evaluated" ||
    status === "selected";

  const isAssessment =
    status === "assessment";

  // ========================================================
  // SCORE
  // ========================================================

  let evidenceScore: number | null =
    null;

  if (evidence.length > 0) {
    const total =
      evidence.reduce(
        (sum, item) =>
          sum +
          Number(
            item.score || 0
          ),
        0
      );

    evidenceScore = Number(
      (
        total /
        evidence.length
      ).toFixed(1)
    );
  }

  return (
    <main className="min-h-screen bg-[#f8f8f5] text-[#111111]">

      {/* ====================================================
          NAVBAR
      ==================================================== */}

      <header className="border-b border-black/10 bg-[#f8f8f5]">

        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-6">

          <Link
            href="/candidate"
            className="text-lg font-semibold tracking-[0.25em]"
          >
            EVIDENCE
          </Link>

          <nav className="hidden items-center gap-7 text-sm lg:flex">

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

            <Link
              href="/community"
              className="text-gray-600 hover:text-black"
            >
              Community
            </Link>

            <Link
              href="/networking"
              className="text-gray-600 hover:text-black"
            >
              Networking
            </Link>

            <Link
              href="/candidate/notifications"
              className="text-gray-600 hover:text-black"
            >
              Notifications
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


      {/* ====================================================
          CONTENT
      ==================================================== */}

      <section className="mx-auto max-w-5xl px-6 py-12 md:py-16">

        <Link
          href="/candidate/applications"
          className="text-sm text-[#607a9b] underline underline-offset-4"
        >
          ← Back to applications
        </Link>


        {/* HEADER */}

        <div className="mt-8">

          <p className="text-xs uppercase tracking-[0.3em] text-[#607a9b]">
            Your application
          </p>

          <h1 className="mt-3 font-serif text-5xl md:text-6xl">
            {job?.title ||
              "Application"}
          </h1>

          {job && (
            <p className="mt-4 text-base text-[#607a9b]">
              {job.location ||
                "Location not specified"}
              {" · "}
              {job.work_type ||
                "Work type not specified"}
            </p>
          )}

        </div>


        {/* ==================================================
            SELECTED BANNER
        =================================================== */}

        {isSelected && (
          <div className="mt-10 rounded-3xl border border-[#b7ff32] bg-[#efffd3] p-7">

            <div className="flex items-start gap-4">

              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#b7ff32] text-xl font-bold">
                ✓
              </div>

              <div>

                <p className="text-xs uppercase tracking-[0.2em] text-[#607a9b]">
                  Hiring update
                </p>

                <h2 className="mt-1 text-2xl font-semibold">
                  You have been selected.
                </h2>

                <p className="mt-2 text-sm leading-6 text-gray-700">
                  The recruiter has selected your application
                  for this position. Check your notifications
                  for the latest hiring update.
                </p>

              </div>

            </div>

          </div>
        )}


        {/* ==================================================
            APPLICATION STATUS
        =================================================== */}

        <div className="mt-10 rounded-3xl border border-black/10 bg-white p-7">

          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">

            <div>

              <p className="text-xs uppercase tracking-[0.2em] text-[#8a9bb2]">
                Application status
              </p>

              <span
                className={`mt-3 inline-flex rounded-full px-4 py-2 text-xs font-semibold ${
                  isSelected
                    ? "bg-[#b7ff32] text-black"
                    : isEvaluated
                    ? "bg-[#b7ff32] text-black"
                    : "bg-[#f0f0eb] text-gray-700"
                }`}
              >
                {isSelected
                  ? "SELECTED"
                  : status
                      .replace(
                        "_",
                        " "
                      )
                      .toUpperCase()}
              </span>

            </div>


            <div className="text-left md:text-right">

              <p className="text-xs uppercase tracking-[0.2em] text-[#8a9bb2]">
                Applied
              </p>

              <p className="mt-2 text-sm">
                {new Date(
                  application.applied_at
                ).toLocaleDateString()}
              </p>

            </div>

          </div>

        </div>


        {/* ==================================================
            JOB DETAILS
        =================================================== */}

        {job && (
          <div className="mt-6 rounded-3xl border border-black/10 bg-white p-7">

            <p className="text-xs uppercase tracking-[0.2em] text-[#607a9b]">
              Position
            </p>

            <h2 className="mt-2 font-serif text-3xl">
              {job.title}
            </h2>

            <div className="mt-5 grid gap-5 md:grid-cols-2">

              <Detail
                label="Location"
                value={
                  job.location ||
                  "Not specified"
                }
              />

              <Detail
                label="Work type"
                value={
                  job.work_type ||
                  "Not specified"
                }
              />

              <Detail
                label="Experience"
                value={
                  job.experience ||
                  "Not specified"
                }
              />

              <Detail
                label="Salary"
                value={
                  job.salary ||
                  "Not specified"
                }
              />

            </div>


            {job.description && (
              <div className="mt-7 border-t border-black/10 pt-6">

                <p className="text-xs uppercase tracking-[0.2em] text-[#8a9bb2]">
                  Job description
                </p>

                <p className="mt-3 whitespace-pre-line text-sm leading-7 text-gray-600">
                  {job.description}
                </p>

              </div>
            )}


            {job.skills &&
              job.skills.length >
                0 && (

              <div className="mt-6 flex flex-wrap gap-2">

                {job.skills.map(
                  (skill) => (
                    <span
                      key={skill}
                      className="rounded-full bg-[#f1f1ed] px-3 py-1.5 text-xs text-[#607a9b]"
                    >
                      {skill}
                    </span>
                  )
                )}

              </div>

            )}

          </div>
        )}


        {/* ==================================================
            EVIDENCE
        =================================================== */}

        {isEvaluated && (
          <div className="mt-6 rounded-3xl bg-black p-7 text-white">

            <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">

              <div>

                <p className="text-xs uppercase tracking-[0.2em] text-[#b7ff32]">
                  Evidence
                </p>

                <h2 className="mt-2 font-serif text-3xl">
                  Your assessment evidence
                </h2>

                <p className="mt-2 text-sm text-gray-400">
                  Your assessment has been evaluated
                  against the requirements for this role.
                </p>

              </div>


              <div className="text-left md:text-right">

                <p className="text-xs uppercase tracking-[0.2em] text-gray-400">
                  Overall score
                </p>

                <p className="mt-1 text-4xl font-semibold">

                  {evidenceScore !==
                  null
                    ? evidenceScore
                    : "—"}

                  <span className="ml-1 text-sm text-gray-400">
                    /10
                  </span>

                </p>

              </div>

            </div>


            <Link
              href="/candidate/evidence"
              className="mt-6 inline-flex rounded-full bg-[#b7ff32] px-6 py-3 text-sm font-semibold text-black"
            >
              Inspect my evidence →
            </Link>

          </div>
        )}


        {/* ==================================================
            ASSESSMENT
        =================================================== */}

        {isAssessment && (
          <div className="mt-6 rounded-3xl border border-[#b7ff32] bg-[#efffd3] p-7">

            <p className="text-xs uppercase tracking-[0.2em] text-[#607a9b]">
              Next step
            </p>

            <h2 className="mt-2 font-serif text-3xl">
              Your assessment is ready.
            </h2>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-600">
              Complete the assessment to generate the
              evidence recruiters can inspect.
            </p>

            <Link
              href={`/candidate/assessment/${application.id}`}
              className="mt-5 inline-flex rounded-full bg-black px-6 py-3 text-sm font-medium text-white"
            >
              Take assessment →
            </Link>

          </div>
        )}


        {/* ==================================================
            ACTIONS
        =================================================== */}

        <div className="mt-8 flex flex-wrap gap-3">

          <Link
            href="/candidate/applications"
            className="rounded-full border border-black/15 bg-white px-5 py-3 text-sm"
          >
            All applications
          </Link>

          {isSelected && (
            <Link
              href="/candidate/notifications"
              className="rounded-full bg-black px-5 py-3 text-sm font-medium text-white"
            >
              View notification →
            </Link>
          )}

        </div>

      </section>

    </main>
  );
}


// ============================================================
// DETAIL COMPONENT
// ============================================================

function Detail({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div>

      <p className="text-xs uppercase tracking-[0.15em] text-[#8a9bb2]">
        {label}
      </p>

      <p className="mt-2 text-sm font-medium">
        {value}
      </p>

    </div>
  );
}