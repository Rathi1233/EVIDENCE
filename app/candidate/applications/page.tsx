"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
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
  company_id: string;
  location: string | null;
  work_type: string | null;
  experience: string | null;
  salary: string | null;
};

export default function CandidateApplicationsPage() {
  const [applications, setApplications] =
    useState<Application[]>([]);

  const [jobs, setJobs] =
    useState<Job[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  useEffect(() => {
    loadApplications();
  }, []);

  async function loadApplications() {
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

      const {
        data: applicationData,
        error: applicationError,
      } = await supabase
        .from("applications")
        .select(
          "id, job_id, candidate_id, status, applied_at"
        )
        .eq("candidate_id", user.id)
        .order("applied_at", {
          ascending: false,
        });

      if (applicationError) {
        throw new Error(applicationError.message);
      }

      const loadedApplications =
        applicationData || [];

      setApplications(loadedApplications);

      if (loadedApplications.length === 0) {
        setJobs([]);
        return;
      }

      const jobIds = [
        ...new Set(
          loadedApplications.map(
            (application) => application.job_id
          )
        ),
      ];

      const {
        data: jobsData,
        error: jobsError,
      } = await supabase
        .from("jobs")
        .select(
          "id, title, company_id, location, work_type, experience, salary"
        )
        .in("id", jobIds);

      if (jobsError) {
        throw new Error(jobsError.message);
      }

      setJobs(jobsData || []);
    } catch (err) {
      console.error(
        "Applications page error:",
        err
      );

      setError(
        err instanceof Error
          ? err.message
          : "Could not load applications."
      );
    } finally {
      setLoading(false);
    }
  }

  function getJob(jobId: number) {
    return jobs.find(
      (job) => job.id === jobId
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
            className="rounded-full border border-black/15 bg-white px-5 py-2.5 text-sm transition hover:bg-black hover:text-white"
          >
            Profile
          </Link>

        </div>
      </header>


      {/* MAIN */}

      <section className="mx-auto max-w-7xl px-6 py-14">

        <div className="mb-12">

          <p className="text-xs uppercase tracking-[0.3em] text-[#607a9b]">
            Your activity
          </p>

          <h1 className="mt-3 font-serif text-5xl md:text-6xl">
            Applications
          </h1>

          <p className="mt-4 max-w-2xl text-base leading-7 text-[#607a9b]">
            Track the opportunities you've applied to and
            see where each assessment stands.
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
              Loading your applications...
            </p>
          </div>

        ) : applications.length === 0 ? (

          <div className="rounded-3xl border border-dashed border-black/15 bg-white p-12 text-center">

            <h2 className="font-serif text-3xl">
              No applications yet.
            </h2>

            <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-gray-500">
              Explore available opportunities and apply to
              roles that match your skills.
            </p>

            <Link
              href="/candidate/jobs"
              className="mt-7 inline-flex rounded-full bg-black px-6 py-3 text-sm font-medium text-white transition hover:bg-gray-800"
            >
              Explore jobs →
            </Link>

          </div>

        ) : (

          <div className="space-y-5">

            {applications.map((application) => {

              const job = getJob(
                application.job_id
              );

              const status =
                (
                  application.status ||
                  "applied"
                ).toLowerCase();

              const isEvaluated =
                status === "evaluated";

              const isAssessment =
                status === "assessment";

              return (
                <div
                  key={application.id}
                  className="rounded-3xl border border-black/10 bg-white p-7"
                >

                  <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">

                    <div>

                      <p className="text-xs uppercase tracking-[0.2em] text-[#8a9bb2]">
                        Application
                      </p>

                      <h2 className="mt-2 text-2xl font-semibold">
                        {job?.title ||
                          `Job #${application.job_id}`}
                      </h2>

                      {job && (
                        <p className="mt-2 text-sm text-[#607a9b]">
                          {job.location ||
                            "Location not specified"}
                          {" · "}
                          {job.work_type ||
                            "Work type not specified"}
                        </p>
                      )}

                      <p className="mt-2 text-xs text-gray-400">
                        Applied{" "}
                        {new Date(
                          application.applied_at
                        ).toLocaleDateString()}
                      </p>

                    </div>


                    <div className="flex flex-col items-start gap-3 md:items-end">

                      <span
                        className={`rounded-full px-4 py-2 text-xs font-semibold ${
                          isEvaluated
                            ? "bg-[#b7ff32] text-black"
                            : "bg-[#f0f0eb] text-gray-700"
                        }`}
                      >
                        {isEvaluated
                          ? "EVALUATED"
                          : status
                              .replaceAll(
                                "_",
                                " "
                              )
                              .toUpperCase()}
                      </span>


                      {isEvaluated ? (

                        <Link
                          href="/candidate/evidence"
                          className="text-sm font-medium underline underline-offset-4"
                        >
                          View evidence →
                        </Link>

                      ) : isAssessment ? (

                        <Link
                          href={`/candidate/assessment/${application.id}`}
                          className="text-sm font-medium underline underline-offset-4"
                        >
                          Continue assessment →
                        </Link>

                      ) : (

                        job && (
                          <Link
                            href={`/candidate/jobs/${job.id}`}
                            className="text-sm font-medium underline underline-offset-4"
                          >
                            View job →
                          </Link>
                        )

                      )}

                    </div>

                  </div>

                </div>
              );
            })}

          </div>

        )}

      </section>

    </main>
  );
}