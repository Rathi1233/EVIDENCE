"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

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
  created_at: string;
};

export default function CompanyJobsPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [companyName, setCompanyName] = useState("Company");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    loadJobs();
  }, []);

  async function loadJobs() {
    try {
      setLoading(true);
      setError("");

      // Get logged-in user
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        window.location.href = "/login";
        return;
      }

      // Get company profile
      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role, company_name, full_name")
        .eq("id", user.id)
        .single();

      if (profileError) {
        console.error("Profile error:", profileError);
      }

      // Only company accounts can access this page
      if (profile?.role !== "company") {
        window.location.href = "/candidate";
        return;
      }

      setCompanyName(
        profile.company_name ||
          profile.full_name ||
          user.user_metadata?.company_name ||
          "Company"
      );

      // Fetch only this company's jobs
      const { data, error: jobsError } = await supabase
        .from("jobs")
        .select(
          "id, title, description, location, work_type, experience, skills, salary, status, created_at"
        )
        .eq("company_id", user.id)
        .order("created_at", { ascending: false });

      if (jobsError) {
        console.error("Jobs error:", jobsError);
        setError(jobsError.message);
        return;
      }

      setJobs(data || []);
    } catch (err) {
      console.error(err);
      setError("Something went wrong while loading your jobs.");
    } finally {
      setLoading(false);
    }
  }

  async function closeJob(jobId: number) {
    const confirmed = window.confirm(
      "Are you sure you want to close this job?"
    );

    if (!confirmed) {
      return;
    }

    setError("");

    const { error: updateError } = await supabase
      .from("jobs")
      .update({ status: "closed" })
      .eq("id", jobId);

    if (updateError) {
      console.error("Close job error:", updateError);
      setError(updateError.message);
      return;
    }

    await loadJobs();
  }

  async function deleteJob(jobId: number) {
    const confirmed = window.confirm(
      "Delete this job permanently?"
    );

    if (!confirmed) {
      return;
    }

    setError("");

    const { error: deleteError } = await supabase
      .from("jobs")
      .delete()
      .eq("id", jobId);

    if (deleteError) {
      console.error("Delete job error:", deleteError);
      setError(deleteError.message);
      return;
    }

    await loadJobs();
  }

  return (
    <main className="min-h-screen bg-[#f8f8f5] text-[#111111]">

      {/* =====================================================
          NAVBAR
      ====================================================== */}

      <header className="border-b border-black/10 bg-[#f8f8f5]">

        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">

          {/* Logo */}
          <Link
            href="/company"
            className="text-lg font-semibold tracking-[0.25em]"
          >
            EVIDENCE
          </Link>

          {/* Navigation */}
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
              href="/company/applications"
              className="text-gray-600 hover:text-black"
            >
              Applications
            </Link>

            <Link
              href="/company/evidence"
              className="text-gray-600 hover:text-black"
            >
              Evidence
            </Link>

          </nav>

          {/* Company */}
          <Link
            href="/company/profile"
            className="rounded-full border border-black/15 bg-white px-5 py-2.5 text-sm font-medium"
          >
            {companyName}
          </Link>

        </div>

      </header>


      {/* =====================================================
          CONTENT
      ====================================================== */}

      <section className="mx-auto max-w-7xl px-6 py-12 md:py-14">

        {/* PAGE HEADER */}
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">

          <div>

            <p className="mb-3 text-xs uppercase tracking-[0.3em] text-[#607a9b]">
              Hiring
            </p>

            <h1 className="font-serif text-5xl">
              Your jobs.
            </h1>

            <p className="mt-3 text-[#607a9b]">
              Manage vacancies posted by {companyName}.
            </p>

          </div>

          <Link
            href="/company/jobs/new"
            className="inline-flex rounded-full bg-black px-6 py-3.5 text-sm font-medium text-white transition hover:bg-gray-800"
          >
            + Post a job
          </Link>

        </div>


        {/* ERROR */}
        {error && (
          <div className="mt-7 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm leading-6 text-red-600">
            {error}
          </div>
        )}


        {/* LOADING */}
        {loading && (
          <div className="mt-10 rounded-3xl border border-black/10 bg-white p-10 text-center">

            <p className="text-sm text-gray-500">
              Loading your jobs...
            </p>

          </div>
        )}


        {/* EMPTY STATE */}
        {!loading && !error && jobs.length === 0 && (
          <div className="mt-10 rounded-3xl border border-dashed border-black/15 bg-white p-12 text-center">

            <h2 className="font-serif text-3xl">
              No jobs yet.
            </h2>

            <p className="mt-3 text-sm text-gray-500">
              Create your first vacancy to start hiring.
            </p>

            <Link
              href="/company/jobs/new"
              className="mt-6 inline-flex rounded-full bg-black px-6 py-3 text-sm font-medium text-white"
            >
              + Post a job
            </Link>

          </div>
        )}


        {/* JOB LIST */}
        {!loading && !error && jobs.length > 0 && (

          <div className="mt-10 grid gap-6 md:grid-cols-2">

            {jobs.map((job) => (

              <div
                key={job.id}
                className="rounded-3xl border border-black/10 bg-white p-7"
              >

                {/* HEADER */}
                <div className="flex items-start justify-between gap-4">

                  <div className="min-w-0">

                    <p className="text-xs uppercase tracking-[0.2em] text-[#8a9bb2]">
                      Vacancy
                    </p>

                    <h2 className="mt-2 text-2xl font-semibold">
                      {job.title}
                    </h2>

                  </div>

                  <span
                    className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold ${
                      job.status === "active"
                        ? "bg-[#b7ff32] text-black"
                        : "bg-gray-200 text-gray-600"
                    }`}
                  >
                    {(job.status || "active").toUpperCase()}
                  </span>

                </div>


                {/* JOB INFORMATION */}
                <div className="mt-5 space-y-2 text-sm text-[#607a9b]">

                  <p>
                    {job.location || "Location not specified"}
                    {" · "}
                    {job.work_type || "Work type not specified"}
                  </p>

                  <p>
                    {job.experience || "Experience not specified"}
                  </p>

                  {job.salary && (
                    <p className="font-medium text-black">
                      {job.salary}
                    </p>
                  )}

                </div>


                {/* SKILLS */}
                {job.skills && job.skills.length > 0 && (

                  <div className="mt-5 flex flex-wrap gap-2">

                    {job.skills.map((skill) => (

                      <span
                        key={skill}
                        className="rounded-full bg-[#f0f0eb] px-3 py-1.5 text-xs text-[#607a9b]"
                      >
                        {skill}
                      </span>

                    ))}

                  </div>

                )}


                {/* DESCRIPTION */}
                <p className="mt-5 line-clamp-4 text-sm leading-6 text-gray-500">
                  {job.description}
                </p>


                {/* ACTIONS */}
                <div className="mt-6 flex flex-wrap gap-3">

                  {/* IMPORTANT:
                      Company must open company job details,
                      NOT candidate job details.
                  */}
                  <Link
                    href={`/company/jobs/${job.id}`}
                    className="rounded-xl border border-black/15 px-4 py-2.5 text-sm transition hover:bg-black hover:text-white"
                  >
                    View
                  </Link>

                  {job.status === "active" && (
                    <button
                      type="button"
                      onClick={() => closeJob(job.id)}
                      className="rounded-xl border border-black/15 px-4 py-2.5 text-sm transition hover:bg-gray-100"
                    >
                      Close job
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => deleteJob(job.id)}
                    className="rounded-xl border border-red-200 px-4 py-2.5 text-sm text-red-600 transition hover:bg-red-50"
                  >
                    Delete
                  </button>

                </div>

              </div>

            ))}

          </div>

        )}

      </section>

    </main>
  );
}