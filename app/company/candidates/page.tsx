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
};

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
  skills: string[] | null;
};

type Evidence = {
  id: number;
  application_id: number;
  question_id: number;
  candidate_id: string;
  score: number | null;
  evidence_strength: string | null;
};

type CandidateRow = {
  application: Application;
  candidate: Candidate | null;
  job: Job | null;
  evidence: Evidence[];
  score: number | null;
};

export default function CompanyCandidatesPage() {
  const [rows, setRows] =
    useState<CandidateRow[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  const [message, setMessage] =
    useState("");

  const [selectingId, setSelectingId] =
    useState<number | null>(null);

  useEffect(() => {
    loadCandidates();
  }, []);

  // ==========================================================
  // LOAD CANDIDATES
  // ==========================================================

  async function loadCandidates() {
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

      // ------------------------------------------------------
      // COMPANY JOBS
      // ------------------------------------------------------

      const {
        data: jobsData,
        error: jobsError,
      } = await supabase
        .from("jobs")
        .select(
          "id, title, location, work_type, experience"
        )
        .eq("company_id", user.id)
        .order("created_at", {
          ascending: false,
        });

      if (jobsError) {
        throw new Error(
          jobsError.message
        );
      }

      const jobs =
        (jobsData || []) as Job[];

      if (jobs.length === 0) {
        setRows([]);
        return;
      }

      const jobIds = jobs.map(
        (job) => job.id
      );

      // ------------------------------------------------------
      // APPLICATIONS
      // ------------------------------------------------------

      const {
        data: applicationsData,
        error: applicationsError,
      } = await supabase
        .from("applications")
        .select(
          "id, job_id, candidate_id, status, applied_at"
        )
        .in("job_id", jobIds)
        .order("applied_at", {
          ascending: false,
        });

      if (applicationsError) {
        throw new Error(
          applicationsError.message
        );
      }

      const applications =
        (applicationsData || []) as Application[];

      if (applications.length === 0) {
        setRows([]);
        return;
      }

      // ------------------------------------------------------
      // CANDIDATE PROFILES
      // ------------------------------------------------------

      const candidateIds = [
        ...new Set(
          applications.map(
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
          "id, full_name, email, target_role, location, skills"
        )
        .in("id", candidateIds)
        .eq("role", "candidate");

      if (candidatesError) {
        throw new Error(
          candidatesError.message
        );
      }

      const candidates =
        (candidatesData || []) as Candidate[];

      // ------------------------------------------------------
      // EVIDENCE
      // ------------------------------------------------------

      const applicationIds =
        applications.map(
          (application) =>
            application.id
        );

      const {
        data: evidenceData,
        error: evidenceError,
      } = await supabase
        .from("evidence")
        .select(
          "id, application_id, question_id, candidate_id, score, evidence_strength"
        )
        .in(
          "application_id",
          applicationIds
        );

      if (evidenceError) {
        console.error(
          "Evidence error:",
          evidenceError
        );
      }

      const evidence =
        (evidenceData || []) as Evidence[];

      // ------------------------------------------------------
      // COMBINE DATA
      // ------------------------------------------------------

      const combined =
        applications.map(
          (application) => {
            const candidate =
              candidates.find(
                (item) =>
                  item.id ===
                  application.candidate_id
              ) || null;

            const job =
              jobs.find(
                (item) =>
                  item.id ===
                  application.job_id
              ) || null;

            const candidateEvidence =
              evidence.filter(
                (item) =>
                  item.application_id ===
                  application.id
              );

            let score: number | null =
              null;

            if (
              candidateEvidence.length >
              0
            ) {
              const total =
                candidateEvidence.reduce(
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
                  candidateEvidence.length
                ).toFixed(1)
              );
            }

            return {
              application,
              candidate,
              job,
              evidence:
                candidateEvidence,
              score,
            };
          }
        );

      setRows(combined);
    } catch (err) {
      console.error(
        "Candidates page error:",
        err
      );

      setError(
        err instanceof Error
          ? err.message
          : "Could not load candidates."
      );
    } finally {
      setLoading(false);
    }
  }

  // ==========================================================
  // SELECT CANDIDATE
  // ==========================================================

  async function selectCandidate(
    row: CandidateRow
  ) {
    try {
      setSelectingId(
        row.application.id
      );

      setError("");
      setMessage("");

      const candidateId =
        row.application.candidate_id;

      const applicationId =
        row.application.id;

      const jobTitle =
        row.job?.title ||
        "the role";

      const candidateName =
        row.candidate?.full_name ||
        "The candidate";

      // ------------------------------------------------------
      // SAFETY CHECK
      // ------------------------------------------------------

      if (
        row.application.status?.toLowerCase() !==
        "evaluated"
      ) {
        throw new Error(
          "Only evaluated candidates can be selected."
        );
      }

      if (row.evidence.length === 0) {
        throw new Error(
          "This candidate does not have evaluated evidence yet."
        );
      }

      // ------------------------------------------------------
      // UPDATE APPLICATION
      //
      // .select() is important because it lets us confirm
      // that the row was really updated.
      // ------------------------------------------------------

      const {
        data: updatedApplication,
        error: updateError,
      } = await supabase
        .from("applications")
        .update({
          status: "selected",
        })
        .eq(
          "id",
          applicationId
        )
        .select(
          "id, job_id, candidate_id, status, applied_at"
        )
        .single();

      if (updateError) {
        throw new Error(
          `Could not select candidate: ${updateError.message}`
        );
      }

      if (
        !updatedApplication ||
        updatedApplication.status !==
          "selected"
      ) {
        throw new Error(
          "The application was not updated to selected."
        );
      }

      // ------------------------------------------------------
      // CREATE NOTIFICATION
      // ------------------------------------------------------

      const {
        error: notificationError,
      } = await supabase
        .from("notifications")
        .insert({
          user_id:
            candidateId,

          title:
            "You have been selected!",

          message:
            `Congratulations! ${candidateName}, you have been selected for the ${jobTitle} position. Log in to Evidence to view your application and next steps.`,

          type:
            "selection",

          related_application_id:
            applicationId,

          is_read:
            false,
        });

      // ------------------------------------------------------
      // NOTIFICATION FAILURE
      //
      // Candidate is still selected even if notification
      // creation fails.
      // ------------------------------------------------------

      if (notificationError) {
        console.error(
          "Notification creation error:",
          notificationError
        );

        setMessage(
          `${candidateName} has been selected successfully, but the notification could not be created.`
        );
      } else {
        setMessage(
          `${candidateName} has been selected successfully.`
        );
      }

      // ------------------------------------------------------
      // REFRESH PAGE DATA
      // ------------------------------------------------------

      await loadCandidates();
    } catch (err) {
      console.error(
        "Select candidate error:",
        err
      );

      setError(
        err instanceof Error
          ? err.message
          : "Could not select candidate."
      );
    } finally {
      setSelectingId(null);
    }
  }

  // ==========================================================
  // SUMMARY
  // ==========================================================

  const evaluatedCount =
    rows.filter(
      (row) =>
        row.application.status?.toLowerCase() ===
          "evaluated" &&
        row.evidence.length > 0
    ).length;

  const selectedCount =
    rows.filter(
      (row) =>
        row.application.status?.toLowerCase() ===
        "selected"
    ).length;

  const averageScore =
    useMemo(() => {
      const evaluated =
        rows.filter(
          (row) =>
            row.score !== null
        );

      if (
        evaluated.length === 0
      ) {
        return null;
      }

      const total =
        evaluated.reduce(
          (sum, row) =>
            sum +
            Number(
              row.score || 0
            ),
          0
        );

      return Number(
        (
          total /
          evaluated.length
        ).toFixed(1)
      );
    }, [rows]);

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

          <nav className="hidden items-center gap-7 md:flex">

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
              className="text-sm font-medium text-black"
            >
              Candidates
            </Link>

            <Link
              href="/company/evidence"
              className="text-sm text-gray-500 hover:text-black"
            >
              Evidence
            </Link>

            <Link
              href="/community"
              className="text-sm text-gray-500 hover:text-black"
            >
              Community
            </Link>

            <Link
              href="/networking"
              className="text-sm text-gray-500 hover:text-black"
            >
              Networking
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
          CONTENT
      ====================================================== */}

      <section className="mx-auto max-w-7xl px-5 py-12 md:px-8 md:py-16">

        {/* HEADER */}

        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">

          <div>

            <p className="text-xs uppercase tracking-[0.3em] text-[#607a9b]">
              Applications
            </p>

            <h1 className="mt-3 font-serif text-5xl md:text-6xl">
              Candidates.
            </h1>

            <p className="mt-4 max-w-2xl text-base leading-7 text-gray-500">
              Review applicants, inspect their professional
              profiles and assessment evidence, then make
              informed hiring decisions.
            </p>

          </div>

          <Link
            href="/company/jobs"
            className="w-fit rounded-full bg-black px-6 py-3.5 text-sm font-medium text-white"
          >
            View jobs →
          </Link>

        </div>


        {/* ERROR */}

        {error && (
          <div className="mt-7 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-600">
            {error}
          </div>
        )}


        {/* SUCCESS */}

        {message && (
          <div className="mt-7 rounded-2xl border border-green-200 bg-green-50 px-5 py-4 text-sm text-green-700">
            {message}
          </div>
        )}


        {/* SUMMARY */}

        <div className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-4">

          <SummaryCard
            label="Applications"
            value={
              loading
                ? "—"
                : rows.length.toString()
            }
          />

          <SummaryCard
            label="Candidates"
            value={
              loading
                ? "—"
                : new Set(
                    rows.map(
                      (row) =>
                        row.application
                          .candidate_id
                    )
                  ).size.toString()
            }
          />

          <SummaryCard
            label="Evaluated"
            value={
              loading
                ? "—"
                : evaluatedCount.toString()
            }
          />

          <SummaryCard
            label="Selected"
            value={
              loading
                ? "—"
                : selectedCount.toString()
            }
          />

        </div>


        {/* CANDIDATES */}

        <section className="mt-10">

          {loading ? (

            <div className="rounded-3xl border border-black/10 bg-white p-12 text-center">

              <p className="text-sm text-gray-500">
                Loading candidates...
              </p>

            </div>

          ) : rows.length === 0 ? (

            <div className="rounded-3xl border border-dashed border-black/15 bg-white p-12 text-center">

              <h2 className="font-serif text-3xl">
                No applications yet.
              </h2>

              <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-gray-500">
                Candidates will appear here when they apply
                to your published jobs.
              </p>

            </div>

          ) : (

            <div className="space-y-5">

              {rows.map(
                (row) => {

                  const status =
                    (
                      row.application
                        .status ||
                      "applied"
                    ).toLowerCase();

                  const evaluated =
                    status ===
                      "evaluated" &&
                    row.evidence.length >
                      0;

                  const selected =
                    status ===
                    "selected";

                  const canSelect =
                    evaluated &&
                    !selected;

                  return (
                    <div
                      key={
                        row.application
                          .id
                      }
                      className={`rounded-3xl border bg-white p-7 transition ${
                        selected
                          ? "border-[#b7ff32] ring-1 ring-[#b7ff32]"
                          : "border-black/10"
                      }`}
                    >

                      {/* CANDIDATE + STATS */}

                      <div className="flex flex-col gap-7 lg:flex-row lg:items-start lg:justify-between">

                        {/* CANDIDATE */}

                        <div className="flex items-start gap-5">

                          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[#b7ff32] text-lg font-semibold">
                            {getInitials(
                              row.candidate
                                ?.full_name ||
                                "Candidate"
                            )}
                          </div>

                          <div>

                            <p className="text-xs uppercase tracking-[0.2em] text-[#607a9b]">
                              Candidate
                            </p>

                            <h2 className="mt-1 text-2xl font-semibold">
                              {row.candidate
                                ?.full_name ||
                                "Candidate"}
                            </h2>

                            <p className="mt-1 text-sm text-gray-500">
                              {row.job
                                ?.title ||
                                "Role"}
                            </p>

                            {row.candidate
                              ?.email && (
                              <p className="mt-1 text-xs text-gray-400">
                                {
                                  row
                                    .candidate
                                    .email
                                }
                              </p>
                            )}

                            {row.candidate
                              ?.target_role && (
                              <p className="mt-2 text-xs text-gray-400">
                                Target role:{" "}
                                {
                                  row
                                    .candidate
                                    .target_role
                                }
                              </p>
                            )}

                          </div>

                        </div>


                        {/* STATS */}

                        <div className="flex flex-wrap items-center gap-6">

                          <div className="text-center">

                            <p className="text-xs uppercase tracking-[0.15em] text-gray-400">
                              Status
                            </p>

                            <span
                              className={`mt-2 inline-flex rounded-full px-3 py-1.5 text-xs font-semibold ${
                                selected
                                  ? "bg-[#b7ff32] text-black"
                                  : evaluated
                                  ? "bg-[#b7ff32] text-black"
                                  : "bg-[#f0f0eb] text-gray-700"
                              }`}
                            >
                              {selected
                                ? "SELECTED"
                                : status
                                    .replaceAll(
                                      "_",
                                      " "
                                    )
                                    .toUpperCase()}
                            </span>

                          </div>


                          <div className="text-center">

                            <p className="text-xs uppercase tracking-[0.15em] text-gray-400">
                              Evidence
                            </p>

                            <p className="mt-2 text-xl font-semibold">
                              {row.score !==
                              null
                                ? `${row.score.toFixed(
                                    1
                                  )}/10`
                                : "Pending"}
                            </p>

                          </div>

                        </div>

                      </div>


                      {/* ACTIONS */}

                      <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-black/10 pt-5">

                        <div className="flex flex-wrap gap-3">

                          {/* VIEW PROFILE */}

                          {row.candidate && (
                            <Link
                              href={`/networking/${row.application.candidate_id}`}
                              className="inline-flex rounded-full border border-black/15 bg-white px-5 py-3 text-sm font-medium transition hover:bg-black hover:text-white"
                            >
                              View profile →
                            </Link>
                          )}


                          {/* INSPECT EVIDENCE */}

                          {evaluated && (
                            <Link
                              href={`/company/evidence?applicationId=${row.application.id}`}
                              className="inline-flex rounded-full border border-black/15 bg-white px-5 py-3 text-sm font-medium transition hover:bg-black hover:text-white"
                            >
                              Inspect evidence →
                            </Link>
                          )}

                        </div>


                        {/* SELECTION */}

                        <div>

                          {canSelect && (

                            <button
                              type="button"
                              disabled={
                                selectingId ===
                                row.application.id
                              }
                              onClick={() =>
                                selectCandidate(
                                  row
                                )
                              }
                              className="inline-flex rounded-full bg-black px-6 py-3 text-sm font-medium text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {selectingId ===
                              row.application.id
                                ? "Selecting..."
                                : "Select candidate"}
                            </button>

                          )}

                          {selected && (

                            <span className="inline-flex rounded-full bg-[#b7ff32] px-6 py-3 text-sm font-semibold text-black">
                              Candidate selected ✓
                            </span>

                          )}

                        </div>

                      </div>


                      {/* APPLICATION INFO */}

                      <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 border-t border-black/10 pt-5 text-xs text-gray-400">

                        <span>
                          Applied{" "}
                          {new Date(
                            row.application
                              .applied_at
                          ).toLocaleDateString()}
                        </span>

                        {row.job
                          ?.location && (
                          <span>
                            {
                              row.job
                                .location
                            }
                          </span>
                        )}

                        {selected && (
                          <span className="font-medium text-green-700">
                            Hiring decision made
                          </span>
                        )}

                      </div>

                    </div>
                  );
                }
              )}

            </div>

          )}

        </section>

      </section>

    </main>
  );
}


// ============================================================
// SUMMARY CARD
// ============================================================

function SummaryCard({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-3xl border border-black/10 bg-white p-6">

      <p className="text-xs uppercase tracking-[0.2em] text-gray-400">
        {label}
      </p>

      <p className="mt-3 text-3xl font-semibold">
        {value}
      </p>

    </div>
  );
}


// ============================================================
// INITIALS
// ============================================================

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