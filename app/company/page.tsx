"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";

type Job = {
  id: number;
  title: string;
  location: string | null;
  work_type: string | null;
  experience: string | null;
  skills: string[] | null;
  salary: string | null;
  status: string | null;
  created_at: string;
};

type Candidate = {
  id: string;
  full_name: string | null;
  email: string | null;
  target_role: string | null;
  location: string | null;
  skills: string[] | null;
};

type Application = {
  id: number;
  job_id: number;
  candidate_id: string;
  status: string | null;
  applied_at: string;
};

type Evidence = {
  id: number;
  application_id: number;
  question_id: number;
  candidate_id: string;
  score: number | null;
  evidence_strength: string | null;
  explanation: string | null;
};

type CandidateApplication = {
  application: Application;
  candidate: Candidate | null;
  job: Job | null;
  evidence: Evidence[];
};

export default function CompanyDashboard() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [candidateApplications, setCandidateApplications] =
    useState<CandidateApplication[]>([]);

  const [loading, setLoading] = useState(true);
  const [companyName, setCompanyName] = useState("Company");
  const [error, setError] = useState("");

  useEffect(() => {
    loadCompanyDashboard();
  }, []);

  async function loadCompanyDashboard() {
    try {
      setLoading(true);
      setError("");

      // --------------------------------------------------
      // 1. GET LOGGED-IN USER
      // --------------------------------------------------

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        window.location.href = "/login";
        return;
      }

      // --------------------------------------------------
      // 2. GET COMPANY PROFILE
      // --------------------------------------------------

      const {
        data: profile,
        error: profileError,
      } = await supabase
        .from("profiles")
        .select("role, company_name, full_name")
        .eq("id", user.id)
        .single();

      if (profileError) {
        console.error("Profile error:", profileError);
      }

      if (
        profile?.role &&
        profile.role !== "company"
      ) {
        setError(
          "This page is only available to company accounts."
        );
        return;
      }

      if (profile?.company_name) {
        setCompanyName(
          profile.company_name
        );
      } else if (profile?.full_name) {
        setCompanyName(
          profile.full_name
        );
      } else if (
        user.user_metadata?.company_name
      ) {
        setCompanyName(
          user.user_metadata.company_name
        );
      }

      // --------------------------------------------------
      // 3. GET THIS COMPANY'S JOBS
      // --------------------------------------------------

      const {
        data: jobsData,
        error: jobsError,
      } = await supabase
        .from("jobs")
        .select(
          "id, title, location, work_type, experience, skills, salary, status, created_at"
        )
        .eq("company_id", user.id)
        .order("created_at", {
          ascending: false,
        });

      if (jobsError) {
        console.error(
          "Jobs error:",
          jobsError
        );

        setError(
          "Could not load your jobs."
        );

        return;
      }

      const companyJobs =
        (jobsData || []) as Job[];

      setJobs(companyJobs);

      // --------------------------------------------------
      // 4. GET APPLICATIONS
      // --------------------------------------------------

      if (
        companyJobs.length === 0
      ) {
        setApplications([]);
        setCandidateApplications([]);
        return;
      }

      const jobIds =
        companyJobs.map(
          (job) => job.id
        );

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
        .order("applied_at", {
          ascending: false,
        });

      if (applicationsError) {
        console.error(
          "Applications error:",
          applicationsError
        );

        setError(
          "Jobs loaded, but applications could not be loaded."
        );

        return;
      }

      const companyApplications =
        (applicationsData || []) as Application[];

      setApplications(
        companyApplications
      );

      // --------------------------------------------------
      // 5. GET CANDIDATE PROFILES
      // --------------------------------------------------

      const candidateIds = [
        ...new Set(
          companyApplications.map(
            (application) =>
              application.candidate_id
          )
        ),
      ];

      let candidates: Candidate[] = [];

      if (
        candidateIds.length > 0
      ) {
        const {
          data: candidatesData,
          error: candidatesError,
        } = await supabase
          .from("profiles")
          .select(
            "id, full_name, email, target_role, location, skills"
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
          console.error(
            "Candidates error:",
            candidatesError
          );

          setError(
            "Applications loaded, but candidate profiles could not be loaded."
          );

          return;
        }

        candidates =
          (candidatesData || []) as Candidate[];
      }

      // --------------------------------------------------
      // 6. GET EVIDENCE
      // --------------------------------------------------

      let evidenceData: Evidence[] = [];

      if (
        companyApplications.length > 0
      ) {
        const applicationIds =
          companyApplications.map(
            (application) =>
              application.id
          );

        const {
          data,
          error: evidenceError,
        } = await supabase
          .from("evidence")
          .select(
            "id, application_id, question_id, candidate_id, score, evidence_strength, explanation"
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
          console.error(
            "Evidence error:",
            evidenceError
          );

          // Evidence may still be protected by
          // an RLS policy for company accounts.
          // Don't prevent the dashboard from loading.
          evidenceData = [];
        } else {
          evidenceData =
            (data || []) as Evidence[];
        }
      }

      // --------------------------------------------------
      // 7. COMBINE EVERYTHING
      // --------------------------------------------------

      const combined: CandidateApplication[] =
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
              evidenceData.filter(
                (item) =>
                  item.application_id ===
                  application.id
              );

            return {
              application,
              candidate,
              job,
              evidence:
                applicationEvidence,
            };
          }
        );

      setCandidateApplications(
        combined
      );
    } catch (err) {
      console.error(
        "Company dashboard error:",
        err
      );

      setError(
        "Something went wrong while loading the dashboard."
      );
    } finally {
      setLoading(false);
    }
  }

  // --------------------------------------------------
  // REAL DASHBOARD VALUES
  // --------------------------------------------------

  const activeJobs =
    jobs.filter(
      (job) =>
        !job.status ||
        job.status === "active"
    );

  const uniqueCandidateIds =
    new Set(
      applications.map(
        (application) =>
          application.candidate_id
      )
    );

  const totalCandidates =
    uniqueCandidateIds.size;

  const evaluatedApplications =
    applications.filter(
      (application) =>
        application.status?.toLowerCase() ===
        "evaluated"
    );

  /*
   * Evidence reviewed =
   * evaluated applications / total applications
   *
   * Example:
   * 1 evaluated / 2 total = 50%
   */
  const evidenceReviewed =
    applications.length > 0
      ? Math.round(
          (evaluatedApplications.length /
            applications.length) *
            100
        )
      : 0;

  const topCandidates =
    candidateApplications.slice(
      0,
      3
    );

  // --------------------------------------------------
  // PREVIEW OF BEST AVAILABLE EVIDENCE
  // --------------------------------------------------

  const evaluatedCandidate =
    candidateApplications.find(
      (item) =>
        item.application.status?.toLowerCase() ===
          "evaluated" &&
        item.evidence.length > 0
    );

  const previewEvidence =
    evaluatedCandidate?.evidence[0] ||
    null;

  const previewScore =
    evaluatedCandidate &&
    evaluatedCandidate.evidence.length > 0
      ? evaluatedCandidate.evidence.reduce(
          (sum, item) =>
            sum +
            Number(
              item.score || 0
            ),
          0
        ) /
        evaluatedCandidate.evidence.length
      : null;

  const previewStrength =
    previewEvidence?.evidence_strength ||
    null;

  const previewApplicationId =
    evaluatedCandidate?.application.id ||
    null;

  return (
    <main className="min-h-screen bg-[#f8f8f5] text-[#111111]">

      {/* =====================================================
          NAVBAR
      ====================================================== */}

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
              className="text-sm font-medium"
            >
              Dashboard
            </Link>

            <Link
              href="/company/jobs"
              className="text-sm text-gray-500 transition hover:text-black"
            >
              Jobs
            </Link>

            <Link
              href="/company/candidates"
              className="text-sm text-gray-500 transition hover:text-black"
            >
              Candidates
            </Link>

            <Link
              href="/company/evidence"
              className="text-sm text-gray-500 transition hover:text-black"
            >
              Evidence
            </Link>

            <Link
              href="/community"
              className="text-sm text-gray-500 hover:text-black">
              Community
              </Link>

              <Link
  href="/networking"
  className="text-gray-600 hover:text-black"
>
  Networking
</Link>

          </nav>

          <Link
            href="/company/profile"
            className="rounded-full border border-black/15 bg-white px-5 py-2.5 text-sm font-medium transition hover:bg-black hover:text-white"
          >
            {companyName}
          </Link>

        </div>

      </header>


      {/* =====================================================
          MAIN
      ====================================================== */}

      <section className="mx-auto max-w-7xl px-5 py-10 md:px-8 md:py-14">

        {/* HEADING */}

        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">

          <div>

            <p className="mb-3 text-xs uppercase tracking-[0.3em] text-gray-500">
              Recruiter workspace
            </p>

            <h1 className="font-serif text-4xl leading-tight md:text-6xl">
              Hire with
              <br />
              <span className="italic">
                evidence.
              </span>
            </h1>

            <p className="mt-4 max-w-xl text-sm leading-6 text-gray-500 md:text-base">
              Post opportunities, discover candidates and inspect
              the evidence behind every hiring signal.
            </p>

          </div>

          <Link
            href="/company/jobs/new"
            className="inline-flex w-fit items-center rounded-full bg-black px-6 py-3.5 text-sm font-medium text-white transition hover:bg-gray-800"
          >
            + Post a job
          </Link>

        </div>


        {/* ERROR */}

        {error && (
          <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-600">
            {error}
          </div>
        )}


        {/* =================================================
            STATS
        ================================================== */}

        <div className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-4">

          <StatCard
            label="Active jobs"
            value={
              loading
                ? "—"
                : activeJobs.length.toString()
            }
            sub="Currently published"
          />

          <StatCard
            label="Applications"
            value={
              loading
                ? "—"
                : applications.length.toString()
            }
            sub="Applications received"
          />

          <StatCard
            label="Candidates"
            value={
              loading
                ? "—"
                : totalCandidates.toString()
            }
            sub="Unique candidates"
          />

          <StatCard
            label="Evidence reviewed"
            value={
              loading
                ? "—"
                : `${evidenceReviewed}%`
            }
            sub="Evaluated applications"
          />

        </div>


        {/* =================================================
            MAIN GRID
        ================================================== */}

        <div className="mt-10 grid gap-6 lg:grid-cols-[1.5fr_1fr]">

          {/* =================================================
              ACTIVE JOBS
          ================================================== */}

          <section className="rounded-3xl border border-black/10 bg-white p-6 md:p-8">

            <div className="flex items-center justify-between">

              <div>

                <p className="text-xs uppercase tracking-[0.25em] text-gray-400">
                  Hiring
                </p>

                <h2 className="mt-2 font-serif text-3xl">
                  Active jobs
                </h2>

              </div>

              <Link
                href="/company/jobs"
                className="text-sm underline underline-offset-4"
              >
                View all
              </Link>

            </div>


            <div className="mt-7 space-y-4">

              {loading ? (

                <div className="rounded-2xl border border-black/10 p-5">
                  <p className="text-sm text-gray-500">
                    Loading your jobs...
                  </p>
                </div>

              ) : activeJobs.length === 0 ? (

                <div className="rounded-2xl border border-dashed border-black/15 p-8 text-center">

                  <p className="font-medium">
                    No active jobs yet.
                  </p>

                  <p className="mt-2 text-sm text-gray-500">
                    Create your first vacancy to start finding candidates.
                  </p>

                  <Link
                    href="/company/jobs/new"
                    className="mt-5 inline-flex rounded-full bg-black px-5 py-2.5 text-sm font-medium text-white"
                  >
                    + Post your first job
                  </Link>

                </div>

              ) : (

                activeJobs
                  .slice(0, 3)
                  .map((job) => (

                    <JobRow
                      key={job.id}
                      title={job.title}
                      location={
                        job.location ||
                        "Location not specified"
                      }
                      workType={
                        job.work_type ||
                        "Work type not specified"
                      }
                      experience={
                        job.experience ||
                        "Experience not specified"
                      }
                      skills={
                        job.skills || []
                      }
                    />

                  ))

              )}

            </div>

          </section>


          {/* =================================================
              CANDIDATES
          ================================================== */}

          <section className="rounded-3xl border border-black/10 bg-[#111116] p-6 text-white md:p-8">

            <div className="flex items-center justify-between">

              <div>

                <p className="text-xs uppercase tracking-[0.25em] text-gray-400">
                  Applications
                </p>

                <h2 className="mt-2 font-serif text-3xl">
                  Candidates
                </h2>

              </div>

              <Link
                href="/company/candidates"
                className="text-sm text-gray-300 underline underline-offset-4"
              >
                View all
              </Link>

            </div>


            <div className="mt-7 space-y-4">

              {loading ? (

                <div className="rounded-2xl border border-white/10 p-4">
                  <p className="text-sm text-gray-400">
                    Loading candidates...
                  </p>
                </div>

              ) : topCandidates.length === 0 ? (

                <EmptyCandidateRow />

              ) : (

                topCandidates.map(
                  (item) => (

                    <CandidateRow
                      key={
                        item.application.id
                      }
                      candidate={
                        item.candidate
                      }
                      job={item.job}
                      status={
                        item.application.status
                      }
                      applicationId={
                        item.application.id
                      }
                      hasEvidence={
                        item.evidence
                          .length > 0
                      }
                    />

                  )
                )

              )}

            </div>

          </section>

        </div>


        {/* =================================================
            EVIDENCE FEATURE
        ================================================== */}

        <section className="mt-6 overflow-hidden rounded-3xl bg-[#15151b] text-white">

          <div className="grid lg:grid-cols-2">

            {/* LEFT */}

            <div className="p-7 md:p-10">

              <p className="text-xs uppercase tracking-[0.3em] text-gray-400">
                The Evidence advantage
              </p>

              <h2 className="mt-4 max-w-lg font-serif text-3xl leading-tight md:text-4xl">
                Don't just rank candidates.
                <br />
                <span className="italic">
                  See why.
                </span>
              </h2>

              <p className="mt-5 max-w-lg text-sm leading-6 text-gray-400">
                Every assessment score is connected to the candidate's
                actual response, the evaluation criteria and the reasoning
                behind the score.
              </p>

              <Link
                href={
                  previewApplicationId
                    ? `/company/evidence?applicationId=${previewApplicationId}`
                    : "/company/evidence"
                }
                className="mt-7 inline-flex rounded-full border border-white/20 px-5 py-3 text-sm transition hover:bg-white hover:text-black"
              >
                Inspect evidence →
              </Link>

            </div>


            {/* RIGHT */}

            <div className="flex items-center justify-center bg-gradient-to-br from-[#24213e] to-[#101014] p-7 md:p-10">

              <div className="w-full max-w-md rounded-3xl bg-[#f8f8f5] p-5 text-black shadow-2xl md:p-7">

                <div className="flex items-start justify-between border-b border-black/10 pb-5">

                  <div>

                    <p className="text-[10px] uppercase tracking-[0.25em] text-gray-500">
                      Candidate evidence
                    </p>

                    <h3 className="mt-2 text-xl font-semibold">
                      {evaluatedCandidate?.candidate?.full_name ||
                        "Evidence preview"}
                    </h3>

                    {evaluatedCandidate?.job && (
                      <p className="mt-1 text-sm text-gray-500">
                        {evaluatedCandidate.job.title}
                      </p>
                    )}

                  </div>

                  <div className="text-right">

                    <p className="text-[10px] uppercase tracking-[0.2em] text-gray-500">
                      Assessment
                    </p>

                    <p className="mt-1 text-3xl font-semibold">

                      {previewScore !== null
                        ? previewScore.toFixed(1)
                        : "—"}

                      <span className="text-sm text-gray-400">
                        {" "} / 10
                      </span>

                    </p>

                  </div>

                </div>


                {/* RESULTS */}

                <div className="mt-5">

                  <div className="flex justify-between text-sm">

                    <span>
                      Assessment results
                    </span>

                    <span className="font-semibold">
                      {previewScore !== null
                        ? "Evaluated"
                        : "Pending"}
                    </span>

                  </div>

                  <div className="mt-3 h-2 rounded-full bg-black/10">

                    <div
                      className="h-2 rounded-full bg-[#b7ff2a]"
                      style={{
                        width:
                          previewScore !== null
                            ? `${Math.min(
                                100,
                                previewScore *
                                  10
                              )}%`
                            : "0%",
                      }}
                    />

                  </div>

                </div>


                {/* EVIDENCE */}

                <div className="mt-6 rounded-2xl border border-black/10 bg-white p-5">

                  <div className="flex items-center justify-between">

                    <p className="text-[10px] uppercase tracking-[0.25em] text-gray-500">
                      Evidence
                    </p>

                    <span className="rounded-full bg-[#b7ff2a] px-3 py-1 text-[10px] font-semibold text-black">
                      {previewStrength
                        ? previewStrength
                            .charAt(0)
                            .toUpperCase() +
                          previewStrength.slice(1)
                        : "WAITING"}
                    </span>

                  </div>


                  {previewEvidence ? (

                    <>

                      <p className="mt-4 text-sm leading-6 text-gray-600">
                        {previewEvidence.explanation ||
                          "Candidate evidence is ready for inspection."}
                      </p>

                      <div className="my-4 h-px bg-black/10" />

                      <p className="text-[10px] uppercase tracking-[0.25em] text-gray-500">
                        Evaluation criteria
                      </p>

                      <p className="mt-2 text-sm leading-5">
                        The score is based on the candidate response
                        and the role-specific evaluation criteria.
                      </p>

                    </>

                  ) : (

                    <>
                      <p className="mt-4 text-sm leading-6 text-gray-500">
                        Candidate assessment evidence will appear here
                        after an assessment is completed and evaluated.
                      </p>

                      <div className="my-4 h-px bg-black/10" />

                      <p className="text-[10px] uppercase tracking-[0.25em] text-gray-500">
                        Evaluation criteria
                      </p>

                      <p className="mt-2 text-sm leading-5">
                        Role-specific evaluation criteria will be shown here.
                      </p>
                    </>

                  )}

                </div>

              </div>

            </div>

          </div>

        </section>


        {/* =================================================
            RECENT ACTIVITY
        ================================================== */}

        <section className="mt-10">

          <div>

            <p className="text-xs uppercase tracking-[0.25em] text-gray-400">
              Recent activity
            </p>

            <h2 className="mt-2 font-serif text-3xl">
              What's happening
            </h2>

          </div>


          <div className="mt-6 grid gap-4 md:grid-cols-3">

            <ActivityCard
              title="Jobs"
              text={
                activeJobs.length > 0
                  ? `${activeJobs.length} active job${
                      activeJobs.length === 1
                        ? ""
                        : "s"
                    } currently published.`
                  : "No jobs have been published yet."
              }
              time="Current"
            />

            <ActivityCard
              title="Applications"
              text={
                applications.length > 0
                  ? `${applications.length} application${
                      applications.length === 1
                        ? ""
                        : "s"
                    } received for your jobs.`
                  : "No applications have been received yet."
              }
              time={
                applications.length > 0
                  ? "Applications received"
                  : "Waiting"
              }
            />

            <ActivityCard
              title="Evidence"
              text={
                evaluatedApplications.length > 0
                  ? `${evaluatedApplications.length} application${
                      evaluatedApplications.length === 1
                        ? ""
                        : "s"
                    } evaluated with evidence.`
                  : "Candidate evidence will appear here after assessments are evaluated."
              }
              time={
                evaluatedApplications.length > 0
                  ? "Evidence available"
                  : "Waiting"
              }
            />

          </div>

        </section>

      </section>

    </main>
  );
}


/* ============================================================
   STAT CARD
============================================================ */

function StatCard({
  label,
  value,
  sub,
}: {
  label: string;
  value: string;
  sub: string;
}) {
  return (
    <div className="rounded-3xl border border-black/10 bg-white p-5 md:p-6">

      <p className="text-xs uppercase tracking-[0.2em] text-gray-400">
        {label}
      </p>

      <p className="mt-3 text-3xl font-semibold">
        {value}
      </p>

      <p className="mt-1 text-xs text-gray-400">
        {sub}
      </p>

    </div>
  );
}


/* ============================================================
   JOB ROW
============================================================ */

function JobRow({
  title,
  location,
  workType,
  experience,
  skills,
}: {
  title: string;
  location: string;
  workType: string;
  experience: string;
  skills: string[];
}) {
  return (
    <div className="group rounded-2xl border border-black/10 p-5 transition hover:border-black/30">

      <div className="flex items-start justify-between gap-4">

        <div className="min-w-0">

          <h3 className="font-semibold">
            {title}
          </h3>

          <p className="mt-1 text-sm text-gray-500">
            {location} · {workType}
          </p>

          <p className="mt-2 text-xs text-gray-400">
            {experience}
          </p>

          {skills.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">

              {skills
                .slice(0, 4)
                .map((skill) => (
                  <span
                    key={skill}
                    className="rounded-full bg-[#f0f0eb] px-2.5 py-1 text-[10px] text-gray-600"
                  >
                    {skill}
                  </span>
                ))}

              {skills.length > 4 && (
                <span className="rounded-full bg-[#f0f0eb] px-2.5 py-1 text-[10px] text-gray-500">
                  +{skills.length - 4}
                </span>
              )}

            </div>
          )}

        </div>

        <span className="shrink-0 rounded-full bg-[#b7ff2a] px-3 py-1.5 text-xs font-semibold text-black">
          ACTIVE
        </span>

      </div>

    </div>
  );
}


/* ============================================================
   CANDIDATE ROW
============================================================ */

function CandidateRow({
  candidate,
  job,
  status,
  applicationId,
  hasEvidence,
}: {
  candidate: Candidate | null;
  job: Job | null;
  status: string | null;
  applicationId: number;
  hasEvidence: boolean;
}) {
  const name =
    candidate?.full_name ||
    "Candidate";

  const role =
    candidate?.target_role ||
    job?.title ||
    "Candidate";

  const initials =
    getInitials(name);

  const normalizedStatus =
    (
      status ||
      "applied"
    ).toLowerCase();

  const isEvaluated =
    normalizedStatus ===
    "evaluated";

  return (
    <div className="rounded-2xl border border-white/10 p-4 transition hover:border-white/20">

      <div className="flex items-center gap-4">

        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#b7ff2a] text-xs font-semibold text-black">
          {initials}
        </div>

        <div className="min-w-0 flex-1">

          <p className="truncate text-sm font-medium text-white">
            {name}
          </p>

          <p className="mt-1 truncate text-xs text-gray-400">
            {role}
          </p>

          {job && (
            <p className="mt-1 truncate text-xs text-gray-500">
              Applied for {job.title}
            </p>
          )}

        </div>

        <div className="shrink-0 text-right">

          <span
            className={`rounded-full px-2.5 py-1 text-[10px] font-medium ${
              isEvaluated
                ? "bg-[#b7ff2a] text-black"
                : "bg-white/10 text-gray-300"
            }`}
          >
            {normalizedStatus}
          </span>

          <div className="mt-2">

            {isEvaluated &&
            hasEvidence ? (
              <Link
                href={`/company/evidence?applicationId=${applicationId}`}
                className="text-[11px] text-[#b7ff2a] underline underline-offset-4"
              >
                View evidence
              </Link>
            ) : (
              <span className="text-[11px] text-gray-500">
                {normalizedStatus ===
                "assessment"
                  ? "Assessment pending"
                  : "Evidence pending"}
              </span>
            )}

          </div>

        </div>

      </div>

    </div>
  );
}


/* ============================================================
   EMPTY CANDIDATE
============================================================ */

function EmptyCandidateRow() {
  return (
    <div className="rounded-2xl border border-white/10 p-4">

      <div className="flex items-center gap-4">

        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-xs text-gray-500">
          —
        </div>

        <div>

          <p className="text-sm font-medium text-gray-400">
            No candidates yet
          </p>

          <p className="mt-1 text-xs text-gray-600">
            Applications will appear here
          </p>

        </div>

      </div>

    </div>
  );
}


/* ============================================================
   INITIALS
============================================================ */

function getInitials(
  name: string
) {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (parts.length === 0) {
    return "C";
  }

  if (parts.length === 1) {
    return parts[0]
      .slice(0, 2)
      .toUpperCase();
  }

  return (
    parts[0][0] +
    parts[parts.length - 1][0]
  ).toUpperCase();
}


/* ============================================================
   ACTIVITY CARD
============================================================ */

function ActivityCard({
  title,
  text,
  time,
}: {
  title: string;
  text: string;
  time: string;
}) {
  return (
    <div className="rounded-3xl border border-black/10 bg-white p-6">

      <div className="flex items-center gap-2">

        <span className="h-2 w-2 rounded-full bg-[#b7ff2a]" />

        <p className="text-xs uppercase tracking-[0.2em] text-gray-400">
          {title}
        </p>

      </div>

      <p className="mt-4 text-sm leading-6">
        {text}
      </p>

      <p className="mt-4 text-xs text-gray-400">
        {time}
      </p>

    </div>
  );
}