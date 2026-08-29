"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Profile = {
  id: string;
  full_name: string | null;
  email: string | null;
  target_role: string | null;
  skills: string[] | null;
  location: string | null;
  role?: string | null;
};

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
  status: string | null;
  applied_at: string;
};

type Notification = {
  id: number;
  title: string;
  message: string;
  type: string;
  related_application_id: number | null;
  is_read: boolean;
  created_at: string;
};

export default function CandidateDashboard() {
  const [profile, setProfile] =
    useState<Profile | null>(null);

  const [applications, setApplications] =
    useState<Application[]>([]);

  const [jobs, setJobs] =
    useState<Job[]>([]);

  const [evidenceScore, setEvidenceScore] =
    useState<number | null>(null);

  const [notifications, setNotifications] =
    useState<Notification[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  useEffect(() => {
    loadDashboard();
  }, []);

  // ==========================================================
  // LOAD DASHBOARD
  // ==========================================================

  async function loadDashboard() {
    try {
      setLoading(true);
      setError("");

      // ------------------------------------------------
      // 1. GET LOGGED-IN USER
      // ------------------------------------------------

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        window.location.href = "/login";
        return;
      }

      // ------------------------------------------------
      // 2. GET PROFILE
      // ------------------------------------------------

      const {
        data: profileData,
        error: profileError,
      } = await supabase
        .from("profiles")
        .select(
          "id, full_name, email, target_role, skills, location, role"
        )
        .eq("id", user.id)
        .single();

      if (profileError) {
        console.error(
          "Profile error:",
          profileError
        );

        setError(
          "Could not load your profile."
        );

        return;
      }

      if (
        profileData.role !==
        "candidate"
      ) {
        window.location.href = "/company";
        return;
      }

      setProfile(profileData);

      // ------------------------------------------------
      // 3. GET APPLICATIONS
      // ------------------------------------------------

      const {
        data: applicationData,
        error: applicationError,
      } = await supabase
        .from("applications")
        .select(
          "id, job_id, candidate_id, status, applied_at"
        )
        .eq(
          "candidate_id",
          user.id
        )
        .order("applied_at", {
          ascending: false,
        });

      if (applicationError) {
        console.error(
          "Application error:",
          applicationError
        );

        setError(
          "Could not load your applications."
        );

        return;
      }

      const loadedApplications =
        applicationData || [];

      setApplications(
        loadedApplications
      );

      // ------------------------------------------------
      // 4. GET ACTIVE JOBS
      // ------------------------------------------------

      const {
        data: jobsData,
        error: jobsError,
      } = await supabase
        .from("jobs")
        .select(
          "id, company_id, title, description, location, work_type, experience, skills, salary, status, created_at"
        )
        .eq(
          "status",
          "active"
        )
        .order("created_at", {
          ascending: false,
        })
        .limit(6);

      if (jobsError) {
        console.error(
          "Jobs error:",
          jobsError
        );

        setError(
          "Could not load available jobs."
        );

        return;
      }

      setJobs(
        jobsData || []
      );

      // ------------------------------------------------
      // 5. GET EVIDENCE
      //
      // Include both evaluated AND selected applications
      // so the evidence score does not disappear after
      // the recruiter selects the candidate.
      // ------------------------------------------------

      const evaluatedApplicationIds =
        loadedApplications
          .filter(
            (application) => {
              const status =
                application.status?.toLowerCase();

              return (
                status ===
                  "evaluated" ||
                status ===
                  "selected"
              );
            }
          )
          .map(
            (application) =>
              application.id
          );

      if (
        evaluatedApplicationIds.length ===
        0
      ) {
        setEvidenceScore(null);
      } else {
        const {
          data: evidenceData,
          error: evidenceError,
        } = await supabase
          .from("evidence")
          .select(
            "score, application_id"
          )
          .in(
            "application_id",
            evaluatedApplicationIds
          );

        if (evidenceError) {
          console.error(
            "Evidence score error:",
            evidenceError
          );

          setError(
            `Could not load evidence score: ${evidenceError.message}`
          );

          setEvidenceScore(null);
        } else if (
          evidenceData &&
          evidenceData.length > 0
        ) {
          const totalScore =
            evidenceData.reduce(
              (sum, item) =>
                sum +
                Number(
                  item.score || 0
                ),
              0
            );

          const averageScore =
            totalScore /
            evidenceData.length;

          setEvidenceScore(
            Number(
              averageScore.toFixed(
                1
              )
            )
          );
        } else {
          setEvidenceScore(null);
        }
      }

      // ------------------------------------------------
      // 6. GET NOTIFICATIONS
      // ------------------------------------------------

      const {
        data: notificationData,
        error: notificationError,
      } = await supabase
        .from("notifications")
        .select(
          "id, title, message, type, related_application_id, is_read, created_at"
        )
        .eq(
          "user_id",
          user.id
        )
        .order("created_at", {
          ascending: false,
        })
        .limit(10);

      if (notificationError) {
        console.error(
          "Notification error:",
          notificationError
        );

        // Notifications should not prevent the
        // rest of the dashboard from loading.
        setNotifications([]);
      } else {
        setNotifications(
          (notificationData ||
            []) as Notification[]
        );
      }
    } catch (err) {
      console.error(
        "Dashboard error:",
        err
      );

      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading your dashboard."
      );
    } finally {
      setLoading(false);
    }
  }

  // ==========================================================
  // CALCULATED VALUES
  // ==========================================================

  const applicationCount =
    applications.length;

  const assessmentCount =
    applications.filter(
      (application) => {
        const status =
          application.status?.toLowerCase();

        return (
          status ===
            "assessment" ||
          status ===
            "submitted" ||
          status ===
            "shortlisted" ||
          status ===
            "interview" ||
          status ===
            "evaluated" ||
          status ===
            "selected"
        );
      }
    ).length;

  const selectedApplication =
    applications.find(
      (application) =>
        application.status?.toLowerCase() ===
        "selected"
    );

  const unreadCount =
    notifications.filter(
      (notification) =>
        !notification.is_read
    ).length;

  const latestSelectionNotification =
    notifications.find(
      (notification) =>
        notification.type ===
          "selection" &&
        !notification.is_read
    );

  const profileFields = [
    profile?.full_name,
    profile?.email,
    profile?.target_role,
    profile?.skills &&
    profile.skills.length >
      0
      ? "skills"
      : null,
    profile?.location,
  ];

  const completedFields =
    profileFields.filter(
      Boolean
    ).length;

  const profileStrength =
    Math.round(
      (completedFields /
        profileFields.length) *
        100
    );

  const name =
    profile?.full_name ||
    "Candidate";

  return (
    <main className="min-h-screen bg-[#f8f8f5] text-[#111111]">

      {/* =====================================================
          NAVBAR
      ===================================================== */}

      <header className="border-b border-black/10 bg-[#f8f8f5]">

        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">

          <Link
            href="/"
            className="text-lg font-semibold tracking-[0.25em]"
          >
            EVIDENCE
          </Link>

          <nav className="hidden items-center gap-7 text-sm lg:flex">

            <Link
              href="/candidate"
              className="font-medium text-black"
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
              className="relative text-gray-600 hover:text-black"
            >
              Notifications

              {unreadCount >
                0 && (
                <span className="absolute -right-3 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#b7ff32] px-1 text-[9px] font-bold text-black">
                  {unreadCount}
                </span>
              )}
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


      {/* =====================================================
          MAIN
      ===================================================== */}

      <section className="mx-auto max-w-7xl px-6 py-14">

        {/* ===================================================
            HERO
        ==================================================== */}

        <div className="mb-10">

          <p className="mb-3 text-xs uppercase tracking-[0.3em] text-[#607a9b]">
            Candidate dashboard
          </p>

          <h1 className="font-serif text-5xl md:text-6xl">
            Welcome back, {name}.
          </h1>

          <p className="mt-4 text-base text-[#607a9b]">
            Discover opportunities and see the evidence
            behind every hiring signal.
          </p>

        </div>


        {/* ===================================================
            ERROR
        ==================================================== */}

        {error && (
          <div className="mb-8 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-600">
            {error}
          </div>
        )}


        {/* ===================================================
            SELECTION NOTIFICATION
        ==================================================== */}

        {latestSelectionNotification && (
          <div className="mb-8 rounded-3xl border border-[#b7ff32] bg-[#efffd3] p-6">

            <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">

              <div className="flex items-start gap-4">

                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#b7ff32] text-xl font-bold">
                  ✓
                </div>

                <div>

                  <p className="text-xs uppercase tracking-[0.2em] text-[#607a9b]">
                    Important update
                  </p>

                  <h2 className="mt-1 text-xl font-semibold">
                    {latestSelectionNotification.title}
                  </h2>

                  <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-700">
                    {latestSelectionNotification.message}
                  </p>

                </div>

              </div>

              <div className="flex flex-wrap gap-3">

                {latestSelectionNotification.related_application_id && (
                  <Link
                    href={`/candidate/applications/${latestSelectionNotification.related_application_id}`}
                    className="rounded-full bg-black px-5 py-3 text-sm font-medium text-white transition hover:bg-gray-800"
                  >
                    View application →
                  </Link>
                )}

                <Link
                  href="/candidate/notifications"
                  className="rounded-full border border-black/15 bg-white px-5 py-3 text-sm font-medium"
                >
                  Notifications
                </Link>

              </div>

            </div>

          </div>
        )}


        {/* ===================================================
            PROFILE COMPLETION
        ==================================================== */}

        <div className="mb-10 rounded-3xl border border-black/10 bg-white p-7">

          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">

            <div>

              <p className="font-semibold">
                Complete your profile
              </p>

              <p className="mt-1 text-sm text-[#607a9b]">
                Add more evidence to improve your job matches.
              </p>

            </div>


            <div className="flex w-full max-w-md items-center gap-5">

              <div className="flex-1">

                <div className="mb-2 flex justify-between text-sm">

                  <span className="text-[#607a9b]">
                    Profile strength
                  </span>

                  <span className="font-semibold">
                    {loading
                      ? "—"
                      : `${profileStrength}%`}
                  </span>

                </div>

                <div className="h-2 overflow-hidden rounded-full bg-gray-100">

                  <div
                    className="h-full rounded-full bg-[#b7ff32]"
                    style={{
                      width: `${profileStrength}%`,
                    }}
                  />

                </div>

              </div>


              <Link
                href="/candidate/profile"
                className="whitespace-nowrap rounded-full bg-black px-6 py-3 text-sm font-medium text-white transition hover:bg-gray-800"
              >
                Complete profile
              </Link>

            </div>

          </div>

        </div>


        {/* ===================================================
            STATS
        ==================================================== */}

        <div className="mb-12 grid gap-5 md:grid-cols-4">

          <StatCard
            label="Job matches"
            value={
              loading
                ? "—"
                : jobs.length.toString()
            }
          />

          <StatCard
            label="Applications"
            value={
              loading
                ? "—"
                : applicationCount.toString()
            }
          />

          <StatCard
            label="Assessments"
            value={
              loading
                ? "—"
                : assessmentCount.toString()
            }
          />

          <StatCard
            label="Evidence score"
            value={
              loading
                ? "—"
                : evidenceScore !==
                  null
                ? evidenceScore.toFixed(
                    1
                  )
                : "Pending"
            }
            suffix={
              !loading &&
              evidenceScore !==
                null
                ? "/10"
                : undefined
            }
          />

        </div>


        {/* ===================================================
            SELECTION STATUS
        ==================================================== */}

        {selectedApplication && (
          <section className="mb-12 rounded-3xl bg-black p-7 text-white">

            <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">

              <div>

                <p className="text-xs uppercase tracking-[0.25em] text-[#b7ff32]">
                  Hiring update
                </p>

                <h2 className="mt-2 font-serif text-3xl">
                  You've been selected.
                </h2>

                <p className="mt-2 text-sm leading-6 text-gray-400">
                  Your application has been selected by the recruiter.
                  Check your notification for the details.
                </p>

              </div>

              <Link
                href={
                  selectedApplication.id
                    ? `/candidate/applications/${selectedApplication.id}`
                    : "/candidate/applications"
                }
                className="w-fit rounded-full bg-[#b7ff32] px-6 py-3 text-sm font-semibold text-black"
              >
                View application →
              </Link>

            </div>

          </section>
        )}


        {/* ===================================================
            RECOMMENDED JOBS
        ==================================================== */}

        <section>

          <div className="mb-7 flex items-end justify-between">

            <div>

              <p className="text-xs uppercase tracking-[0.25em] text-[#607a9b]">
                Opportunities
              </p>

              <h2 className="mt-1 font-serif text-4xl">
                Jobs for you
              </h2>

            </div>

            <Link
              href="/candidate/jobs"
              className="text-sm underline underline-offset-4"
            >
              View all
            </Link>

          </div>


          {loading ? (

            <div className="rounded-3xl border border-black/10 bg-white p-10 text-center">

              <p className="text-sm text-gray-500">
                Loading jobs...
              </p>

            </div>

          ) : jobs.length === 0 ? (

            <div className="rounded-3xl border border-dashed border-black/15 bg-white p-10 text-center">

              <h3 className="font-serif text-2xl">
                No active jobs yet.
              </h3>

              <p className="mt-2 text-sm text-gray-500">
                New opportunities will appear here when
                companies publish jobs.
              </p>

              <Link
                href="/candidate/jobs"
                className="mt-5 inline-flex rounded-full bg-black px-5 py-3 text-sm font-medium text-white"
              >
                Browse jobs
              </Link>

            </div>

          ) : (

            <div className="grid gap-5 md:grid-cols-3">

              {jobs
                .slice(0, 3)
                .map((job) => (
                  <JobCard
                    key={job.id}
                    job={job}
                  />
                ))}

            </div>

          )}

        </section>


        {/* ===================================================
            APPLICATION SUMMARY
        ==================================================== */}

        <section className="mt-12">

          <div className="mb-7 flex items-end justify-between">

            <div>

              <p className="text-xs uppercase tracking-[0.25em] text-[#607a9b]">
                Your activity
              </p>

              <h2 className="mt-1 font-serif text-4xl">
                Recent applications
              </h2>

            </div>

            <Link
              href="/candidate/applications"
              className="text-sm underline underline-offset-4"
            >
              View all
            </Link>

          </div>


          {loading ? (

            <div className="rounded-3xl border border-black/10 bg-white p-8">

              <p className="text-sm text-gray-500">
                Loading applications...
              </p>

            </div>

          ) : applicationCount === 0 ? (

            <div className="rounded-3xl border border-dashed border-black/15 bg-white p-8">

              <p className="font-medium">
                You haven't applied to any jobs yet.
              </p>

              <p className="mt-2 text-sm text-gray-500">
                Browse available jobs and find an opportunity
                that matches your skills.
              </p>

            </div>

          ) : (

            <div className="grid gap-4 md:grid-cols-2">

              {applications
                .slice(0, 4)
                .map(
                  (
                    application
                  ) => {

                    const appliedJob =
                      jobs.find(
                        (job) =>
                          job.id ===
                          application.job_id
                      );

                    const status =
                      (
                        application.status ||
                        "applied"
                      ).toLowerCase();

                    const isEvaluated =
                      status ===
                        "evaluated" ||
                      status ===
                        "selected";

                    const isSelected =
                      status ===
                      "selected";

                    return (
                      <div
                        key={
                          application.id
                        }
                        className={`rounded-3xl border bg-white p-6 ${
                          isSelected
                            ? "border-[#b7ff32] ring-1 ring-[#b7ff32]"
                            : "border-black/10"
                        }`}
                      >

                        <p className="text-xs uppercase tracking-[0.2em] text-[#8a9bb2]">
                          Application
                        </p>

                        <h3 className="mt-2 text-xl font-semibold">
                          {appliedJob?.title ||
                            `Job #${application.job_id}`}
                        </h3>


                        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">

                          <span
                            className={`rounded-full px-3 py-1.5 text-xs font-medium ${
                              isSelected
                                ? "bg-[#b7ff32] text-black"
                                : isEvaluated
                                ? "bg-[#b7ff32] text-black"
                                : "bg-[#f0f0eb] text-gray-700"
                            }`}
                          >
                            {isSelected
                              ? "SELECTED"
                              : isEvaluated
                              ? "EVALUATED"
                              : status
                                  .replace(
                                    "_",
                                    " "
                                  )
                                  .toUpperCase()}
                          </span>


                          {isEvaluated ? (

                            <Link
                              href="/candidate/evidence"
                              className="text-sm underline underline-offset-4"
                            >
                              View evidence
                            </Link>

                          ) : (

                            <Link
                              href={
                                appliedJob
                                  ? `/candidate/jobs/${appliedJob.id}`
                                  : "/candidate/applications"
                              }
                              className="text-sm underline underline-offset-4"
                            >
                              View
                            </Link>

                          )}

                        </div>

                      </div>
                    );
                  }
                )}

            </div>

          )}

        </section>


        {/* ===================================================
            NOTIFICATION PREVIEW
        ==================================================== */}

        {notifications.length >
          0 && (
          <section className="mt-12">

            <div className="mb-7 flex items-end justify-between">

              <div>

                <p className="text-xs uppercase tracking-[0.25em] text-[#607a9b]">
                  Notifications
                </p>

                <h2 className="mt-1 font-serif text-4xl">
                  Recent updates
                </h2>

              </div>

              <Link
                href="/candidate/notifications"
                className="text-sm underline underline-offset-4"
              >
                View all
              </Link>

            </div>


            <div className="space-y-4">

              {notifications
                .slice(0, 2)
                .map(
                  (
                    notification
                  ) => (

                    <div
                      key={
                        notification.id
                      }
                      className={`rounded-3xl border bg-white p-6 ${
                        notification.is_read
                          ? "border-black/10"
                          : "border-[#b7ff32] ring-1 ring-[#b7ff32]"
                      }`}
                    >

                      <div className="flex items-start justify-between gap-4">

                        <div>

                          <div className="flex items-center gap-3">

                            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#b7ff32] text-sm font-bold">
                              ✓
                            </span>

                            <h3 className="font-semibold">
                              {
                                notification.title
                              }
                            </h3>

                          </div>

                          <p className="mt-3 text-sm leading-6 text-gray-600">
                            {
                              notification.message
                            }
                          </p>

                        </div>

                        {!notification.is_read && (
                          <span className="rounded-full bg-[#b7ff32] px-3 py-1 text-[10px] font-semibold">
                            NEW
                          </span>
                        )}

                      </div>

                    </div>

                  )
                )}

            </div>

          </section>
        )}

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
  suffix,
}: {
  label: string;
  value: string;
  suffix?: string;
}) {
  return (
    <div className="rounded-3xl border border-black/10 bg-white p-6">

      <p className="text-sm uppercase tracking-wide text-[#8a9bb2]">
        {label}
      </p>

      <p className="mt-3 text-4xl font-semibold">

        {value}

        {suffix && (
          <span className="ml-1 text-sm font-normal text-[#8a9bb2]">
            {suffix}
          </span>
        )}

      </p>

    </div>
  );
}


/* ============================================================
   JOB CARD
============================================================ */

function JobCard({
  job,
}: {
  job: Job;
}) {
  return (
    <div className="rounded-3xl border border-black/10 bg-white p-7 transition hover:shadow-md">

      <div className="mb-5 flex items-start justify-between gap-4">

        <p className="text-sm uppercase tracking-wide text-[#8a9bb2]">
          Company
        </p>

        <span className="rounded-full bg-[#b7ff32] px-4 py-1.5 text-xs font-semibold">
          ACTIVE
        </span>

      </div>


      <h3 className="text-2xl font-semibold">
        {job.title}
      </h3>


      <p className="mt-2 text-sm text-[#607a9b]">
        {job.location ||
          "Location not specified"}
        {" · "}
        {job.work_type ||
          "Work type not specified"}
      </p>


      {job.experience && (
        <p className="mt-2 text-sm text-[#607a9b]">
          {job.experience}
        </p>
      )}


      {job.salary && (
        <p className="mt-3 text-sm font-medium">
          {job.salary}
        </p>
      )}


      {job.skills &&
        job.skills.length >
          0 && (

          <div className="mt-4 flex flex-wrap gap-2">

            {job.skills
              .slice(0, 4)
              .map(
                (skill) => (

                  <span
                    key={skill}
                    className="rounded-full bg-[#f1f1ed] px-3 py-1.5 text-xs text-[#607a9b]"
                  >
                    {skill}
                  </span>

                )
              )}

            {job.skills.length >
              4 && (
              <span className="rounded-full bg-[#f1f1ed] px-3 py-1.5 text-xs text-[#607a9b]">
                +{job.skills.length - 4}
              </span>
            )}

          </div>

        )}


      <Link
        href={`/candidate/jobs/${job.id}`}
        className="mt-6 inline-flex text-sm font-medium underline underline-offset-4"
      >
        View job →
      </Link>

    </div>
  );
}