"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Job = {
  id: string;
  company_id: string;
  title: string;
  description: string;
  location: string;
  work_type: string;
  experience: string;
  skills: string[] | null;
  salary: string | null;
  status: string;
  created_at: string;
};

export default function CandidateJobsPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    loadJobs();
  }, []);

  async function loadJobs() {
    try {
      setLoading(true);
      setError("");

      const { data, error: jobsError } = await supabase
        .from("jobs")
        .select("*")
        .eq("status", "active")
        .order("created_at", { ascending: false });

      if (jobsError) {
        console.error("Jobs error:", jobsError);
        setError(jobsError.message);
        return;
      }

      setJobs(data || []);
    } catch (err) {
      console.error(err);
      setError("Unable to load jobs.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#f8f8f5] text-[#111111]">

      {/* NAVBAR */}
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

          </nav>

          <Link
            href="/candidate/profile"
            className="rounded-full border border-black/15 px-5 py-2.5 text-sm"
          >
            Profile
          </Link>

        </div>
      </header>


      {/* PAGE CONTENT */}
      <section className="mx-auto max-w-7xl px-6 py-14">

        {/* HEADING */}
        <div className="mb-10">

          <p className="mb-3 text-xs uppercase tracking-[0.3em] text-[#607a9b]">
            Opportunities
          </p>

          <h1 className="font-serif text-5xl md:text-6xl">
            Find your next role.
          </h1>

          <p className="mt-4 text-base text-[#607a9b]">
            Discover opportunities from companies hiring through Evidence.
          </p>

        </div>


        {/* LOADING */}
        {loading && (
          <div className="rounded-3xl border border-black/10 bg-white p-10 text-center">
            <p className="text-sm text-gray-500">
              Loading available jobs...
            </p>
          </div>
        )}


        {/* ERROR */}
        {!loading && error && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-600">
            {error}
          </div>
        )}


        {/* NO JOBS */}
        {!loading && !error && jobs.length === 0 && (
          <div className="rounded-3xl border border-black/10 bg-white p-12 text-center">

            <h2 className="font-serif text-3xl">
              No jobs available yet.
            </h2>

            <p className="mt-3 text-sm text-[#607a9b]">
              New opportunities will appear here when companies publish
              vacancies.
            </p>

          </div>
        )}


        {/* REAL JOBS FROM SUPABASE */}
        {!loading && !error && jobs.length > 0 && (
          <div className="grid gap-6 md:grid-cols-2">

            {jobs.map((job) => (

              <div
                key={job.id}
                className="rounded-3xl border border-black/10 bg-white p-7 transition hover:shadow-[0_15px_40px_rgba(0,0,0,0.06)]"
              >

                {/* TOP */}
                <div className="mb-5 flex items-start justify-between gap-4">

                  <p className="text-sm font-medium uppercase tracking-wide text-[#8a9bb2]">
                    NovaTech Solutions
                  </p>

                  <span className="rounded-full bg-[#b7ff32] px-4 py-1.5 text-xs font-semibold">
                    ACTIVE
                  </span>

                </div>


                {/* JOB TITLE */}
                <h2 className="text-2xl font-semibold">
                  {job.title}
                </h2>


                {/* LOCATION */}
                <p className="mt-2 text-sm text-[#607a9b]">
                  {job.location} · {job.work_type}
                </p>


                {/* EXPERIENCE */}
                {job.experience && (
                  <p className="mt-2 text-sm text-[#607a9b]">
                    {job.experience}
                  </p>
                )}


                {/* SALARY */}
                {job.salary && (
                  <p className="mt-3 text-sm font-medium">
                    {job.salary}
                  </p>
                )}


                {/* SKILLS */}
                {job.skills && job.skills.length > 0 && (
                  <div className="mt-5 flex flex-wrap gap-2">

                    {job.skills.slice(0, 5).map((skill) => (
                      <span
                        key={skill}
                        className="rounded-full bg-[#f1f1ed] px-3 py-1.5 text-xs text-[#607a9b]"
                      >
                        {skill}
                      </span>
                    ))}

                    {job.skills.length > 5 && (
                      <span className="rounded-full bg-[#f1f1ed] px-3 py-1.5 text-xs text-[#607a9b]">
                        +{job.skills.length - 5}
                      </span>
                    )}

                  </div>
                )}


                {/* DESCRIPTION */}
                <p className="mt-5 line-clamp-3 text-sm leading-6 text-[#607a9b]">
                  {job.description}
                </p>


                {/* VIEW JOB */}
                <Link
                  href={`/candidate/jobs/${job.id}`}
                  className="mt-6 flex w-full items-center justify-center rounded-xl bg-black py-3.5 text-sm font-medium text-white hover:bg-[#292929]"
                >
                  View job
                </Link>

              </div>

            ))}

          </div>
        )}

      </section>

    </main>
  );
}