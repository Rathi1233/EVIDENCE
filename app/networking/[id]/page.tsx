"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Education = {
  id: string;
  degree: string;
  institution: string;
  field: string;
  startYear: string;
  endYear: string;
  grade: string;
};

type Experience = {
  id: string;
  title: string;
  company: string;
  location: string;
  startDate: string;
  endDate: string;
  current: boolean;
  description: string;
};

type Project = {
  id: string;
  name: string;
  description: string;
  technologies: string[];
  role: string;
  githubUrl: string;
  liveUrl: string;
};

type Certification = {
  id: string;
  name: string;
  issuer: string;
  date: string;
  credentialId: string;
  credentialUrl: string;
};

type Achievement = {
  id: string;
  title: string;
  description: string;
  date: string;
};

type Links = {
  linkedin: string;
  github: string;
  portfolio: string;
  leetcode: string;
  other: string;
};

type Profile = {
  id: string;
  full_name: string | null;
  email: string | null;
  role: string | null;
  target_role: string | null;
  skills: string[] | null;
  location: string | null;
  phone: string | null;
  headline: string | null;
  summary: string | null;
  years_experience: string | null;
  education: Education[] | null;
  experience: Experience[] | null;
  projects: Project[] | null;
  certifications: Certification[] | null;
  achievements: Achievement[] | null;
  links: Links | null;
};

type Connection = {
  id: number;
  requester_id: string;
  receiver_id: string;
  status: string;
};

export default function PublicNetworkingProfilePage() {
  const params = useParams();
  const router = useRouter();

  const profileId =
    typeof params.id === "string"
      ? params.id
      : "";

  const [profile, setProfile] =
    useState<Profile | null>(null);

  const [currentUserId, setCurrentUserId] =
    useState("");

  const [connection, setConnection] =
    useState<Connection | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [connecting, setConnecting] =
    useState(false);

  const [updating, setUpdating] =
    useState(false);

  const [error, setError] =
    useState("");

  const [message, setMessage] =
    useState("");

  useEffect(() => {
    if (profileId) {
      loadProfile();
    }
  }, [profileId]);

  async function loadProfile() {
    try {
      setLoading(true);
      setError("");
      setMessage("");

      // =====================================================
      // CURRENT USER
      // =====================================================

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

      setCurrentUserId(
        user.id
      );

      // =====================================================
      // PUBLIC PROFILE
      // =====================================================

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
            phone,
            headline,
            summary,
            years_experience,
            education,
            experience,
            projects,
            certifications,
            achievements,
            links
          `
        )
        .eq("id", profileId)
        .single();

      if (
        profileError ||
        !profileData
      ) {
        throw new Error(
          "Profile not found."
        );
      }

      setProfile(
        profileData as Profile
      );

      // =====================================================
      // CONNECTION
      // =====================================================

      if (user.id !== profileId) {
        const {
          data: connectionData,
          error: connectionError,
        } = await supabase
          .from("connections")
          .select(
            "id, requester_id, receiver_id, status"
          )
          .or(
            `and(requester_id.eq.${user.id},receiver_id.eq.${profileId}),and(requester_id.eq.${profileId},receiver_id.eq.${user.id})`
          )
          .maybeSingle();

        if (connectionError) {
          console.error(
            "Connection lookup error:",
            connectionError
          );
        }

        setConnection(
          connectionData || null
        );
      }
    } catch (err) {
      console.error(
        "Public profile error:",
        err
      );

      setError(
        err instanceof Error
          ? err.message
          : "Could not load profile."
      );
    } finally {
      setLoading(false);
    }
  }

  // ==========================================================
  // CONNECT
  // ==========================================================

  async function sendConnectionRequest() {
    try {
      setConnecting(true);
      setError("");
      setMessage("");

      if (
        !currentUserId ||
        !profile
      ) {
        return;
      }

      if (
        currentUserId ===
        profile.id
      ) {
        return;
      }

      if (connection) {
        return;
      }

      const {
        error: insertError,
      } = await supabase
        .from("connections")
        .insert({
          requester_id:
            currentUserId,
          receiver_id:
            profile.id,
          status:
            "pending",
        });

      if (insertError) {
        if (
          insertError.code ===
          "23505"
        ) {
          setMessage(
            "A connection request already exists."
          );
        } else {
          throw new Error(
            insertError.message
          );
        }

        await loadProfile();
        return;
      }

      setMessage(
        "Connection request sent."
      );

      await loadProfile();
    } catch (err) {
      console.error(
        "Send connection request error:",
        err
      );

      setError(
        err instanceof Error
          ? err.message
          : "Could not send connection request."
      );
    } finally {
      setConnecting(false);
    }
  }

  // ==========================================================
  // ACCEPT
  // ==========================================================

  async function acceptConnection() {
    if (!connection) {
      return;
    }

    try {
      setUpdating(true);
      setError("");
      setMessage("");

      const {
        error: updateError,
      } = await supabase
        .from("connections")
        .update({
          status:
            "accepted",
        })
        .eq(
          "id",
          connection.id
        )
        .eq(
          "receiver_id",
          currentUserId
        );

      if (updateError) {
        throw new Error(
          updateError.message
        );
      }

      setMessage(
        "Connection accepted."
      );

      await loadProfile();
    } catch (err) {
      console.error(
        "Accept connection error:",
        err
      );

      setError(
        err instanceof Error
          ? err.message
          : "Could not accept connection."
      );
    } finally {
      setUpdating(false);
    }
  }

  // ==========================================================
  // REJECT
  // ==========================================================

  async function rejectConnection() {
    if (!connection) {
      return;
    }

    try {
      setUpdating(true);
      setError("");
      setMessage("");

      const {
        error: deleteError,
      } = await supabase
        .from("connections")
        .delete()
        .eq(
          "id",
          connection.id
        )
        .eq(
          "receiver_id",
          currentUserId
        );

      if (deleteError) {
        throw new Error(
          deleteError.message
        );
      }

      setConnection(null);

      setMessage(
        "Connection request declined."
      );
    } catch (err) {
      console.error(
        "Reject connection error:",
        err
      );

      setError(
        err instanceof Error
          ? err.message
          : "Could not decline request."
      );
    } finally {
      setUpdating(false);
    }
  }

  // ==========================================================
  // CONNECTION BUTTON
  // ==========================================================

  function renderConnectionAction() {
    if (!profile) {
      return null;
    }

    if (
      currentUserId ===
      profile.id
    ) {
      return null;
    }

    if (!connection) {
      return (
        <button
          type="button"
          onClick={
            sendConnectionRequest
          }
          disabled={connecting}
          className="rounded-full bg-black px-7 py-3 text-sm font-medium text-white transition hover:bg-gray-800 disabled:opacity-50"
        >
          {connecting
            ? "Sending..."
            : "Connect"}
        </button>
      );
    }

    if (
      connection.status ===
      "accepted"
    ) {
      return (
        <span className="rounded-full bg-[#b7ff32] px-6 py-3 text-sm font-semibold text-black">
          Connected
        </span>
      );
    }

    const sentByMe =
      connection.requester_id ===
      currentUserId;

    if (sentByMe) {
      return (
        <span className="rounded-full bg-[#f0f0eb] px-6 py-3 text-sm text-gray-600">
          Request sent
        </span>
      );
    }

    return (
      <div className="flex flex-wrap gap-3">

        <button
          type="button"
          onClick={
            acceptConnection
          }
          disabled={updating}
          className="rounded-full bg-black px-6 py-3 text-sm font-medium text-white disabled:opacity-50"
        >
          {updating
            ? "Updating..."
            : "Accept"}
        </button>

        <button
          type="button"
          onClick={
            rejectConnection
          }
          disabled={updating}
          className="rounded-full border border-black/15 bg-white px-6 py-3 text-sm font-medium disabled:opacity-50"
        >
          Decline
        </button>

      </div>
    );
  }

  // ==========================================================
  // LOADING
  // ==========================================================

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f8f8f5]">
        <p className="text-sm text-gray-500">
          Loading profile...
        </p>
      </main>
    );
  }

  // ==========================================================
  // ERROR
  // ==========================================================

  if (!profile) {
    return (
      <main className="min-h-screen bg-[#f8f8f5]">

        <section className="mx-auto max-w-4xl px-6 py-16">

          <Link
            href="/networking"
            className="text-sm text-gray-500 underline underline-offset-4"
          >
            ← Back to networking
          </Link>

          <div className="mt-8 rounded-3xl border border-red-200 bg-red-50 p-7">
            <p className="text-sm text-red-600">
              {error ||
                "Profile not found."}
            </p>
          </div>

        </section>

      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f8f8f5] text-[#111111]">

      {/* =====================================================
          NAVBAR
      ====================================================== */}

      <header className="border-b border-black/10 bg-[#f8f8f5]">

        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 md:px-8">

          <Link
            href="/"
            className="text-lg font-semibold tracking-[0.25em]"
          >
            EVIDENCE
          </Link>

          <nav className="hidden items-center gap-7 text-sm md:flex">

            <Link
              href="/candidate"
              className="text-gray-500 hover:text-black"
            >
              Dashboard
            </Link>

            <Link
              href="/community"
              className="text-gray-500 hover:text-black"
            >
              Community
            </Link>

            <Link
              href="/networking"
              className="font-medium text-black"
            >
              Networking
            </Link>

          </nav>

          <Link
            href="/candidate"
            className="rounded-full border border-black/15 bg-white px-5 py-2.5 text-sm"
          >
            Dashboard
          </Link>

        </div>

      </header>


      {/* =====================================================
          PAGE
      ====================================================== */}

      <section className="mx-auto max-w-5xl px-5 py-12 md:px-8 md:py-16">

        <Link
          href="/networking"
          className="text-sm text-[#607a9b] underline underline-offset-4"
        >
          ← Back to networking
        </Link>


        {/* PROFILE HERO */}

        <div className="mt-8 rounded-3xl border border-black/10 bg-white p-8 md:p-10">

          <div className="flex flex-col gap-7 md:flex-row md:items-start md:justify-between">

            <div className="flex items-start gap-5">

              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-[#b7ff32] text-xl font-bold">
                {getInitials(
                  profile.full_name ||
                    "Member"
                )}
              </div>

              <div>

                <p className="text-xs uppercase tracking-[0.25em] text-[#607a9b]">
                  {formatRole(
                    profile.role
                  )}
                </p>

                <h1 className="mt-2 font-serif text-4xl md:text-5xl">
                  {profile.full_name ||
                    "Community member"}
                </h1>

                <p className="mt-3 text-lg text-gray-600">
                  {profile.headline ||
                    profile.target_role ||
                    "Professional"}
                </p>

                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-gray-400">

                  {profile.location && (
                    <span>
                      {profile.location}
                    </span>
                  )}

                  {profile.years_experience && (
                    <span>
                      {profile.years_experience}
                    </span>
                  )}

                </div>

              </div>

            </div>


            <div className="shrink-0">
              {renderConnectionAction()}
            </div>

          </div>


          {message && (
            <div className="mt-7 rounded-2xl border border-green-200 bg-green-50 px-5 py-4 text-sm text-green-700">
              {message}
            </div>
          )}

          {error && (
            <div className="mt-7 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-600">
              {error}
            </div>
          )}

        </div>


        {/* ABOUT */}

        <PublicSection
          eyebrow="About"
          title="Professional summary"
        >

          <p className="whitespace-pre-line text-sm leading-7 text-gray-600">
            {profile.summary ||
              "No professional summary provided."}
          </p>

        </PublicSection>


        {/* SKILLS */}

        <PublicSection
          eyebrow="Skills"
          title="What they can do"
        >

          {profile.skills &&
          profile.skills.length >
            0 ? (

            <div className="flex flex-wrap gap-2">

              {profile.skills.map(
                (skill) => (
                  <span
                    key={skill}
                    className="rounded-full bg-[#f0f0eb] px-4 py-2 text-sm"
                  >
                    {skill}
                  </span>
                )
              )}

            </div>

          ) : (

            <p className="text-sm text-gray-400">
              No skills listed.
            </p>

          )}

        </PublicSection>


        {/* EXPERIENCE */}

        <PublicSection
          eyebrow="Experience"
          title="Professional experience"
        >

          {profile.experience &&
          profile.experience.length >
            0 ? (

            <div className="space-y-5">

              {profile.experience.map(
                (item) => (

                  <div
                    key={item.id}
                    className="rounded-2xl border border-black/10 p-5"
                  >

                    <div className="flex flex-col justify-between gap-2 md:flex-row">

                      <div>

                        <h3 className="text-lg font-semibold">
                          {item.title}
                        </h3>

                        <p className="mt-1 text-sm text-gray-600">
                          {item.company}
                          {item.location
                            ? ` · ${item.location}`
                            : ""}
                        </p>

                      </div>

                      <p className="text-sm text-gray-400">
                        {item.startDate}
                        {item.startDate
                          ? " – "
                          : ""}
                        {item.current
                          ? "Present"
                          : item.endDate}
                      </p>

                    </div>

                    {item.description && (
                      <p className="mt-4 whitespace-pre-line text-sm leading-7 text-gray-600">
                        {
                          item.description
                        }
                      </p>
                    )}

                  </div>

                )
              )}

            </div>

          ) : (

            <p className="text-sm text-gray-400">
              No professional experience listed.
            </p>

          )}

        </PublicSection>


        {/* PROJECTS */}

        <PublicSection
          eyebrow="Projects"
          title="Things they've built"
        >

          {profile.projects &&
          profile.projects.length >
            0 ? (

            <div className="space-y-5">

              {profile.projects.map(
                (item) => (

                  <div
                    key={item.id}
                    className="rounded-2xl border border-black/10 p-5"
                  >

                    <div className="flex flex-col justify-between gap-3 md:flex-row">

                      <div>

                        <h3 className="text-lg font-semibold">
                          {item.name}
                        </h3>

                        {item.role && (
                          <p className="mt-1 text-sm text-gray-500">
                            {item.role}
                          </p>
                        )}

                      </div>

                      <div className="flex gap-4 text-sm">

                        {item.githubUrl && (
                          <a
                            href={
                              item.githubUrl
                            }
                            target="_blank"
                            rel="noreferrer"
                            className="underline underline-offset-4"
                          >
                            GitHub
                          </a>
                        )}

                        {item.liveUrl && (
                          <a
                            href={
                              item.liveUrl
                            }
                            target="_blank"
                            rel="noreferrer"
                            className="underline underline-offset-4"
                          >
                            Live demo
                          </a>
                        )}

                      </div>

                    </div>

                    {item.description && (
                      <p className="mt-4 whitespace-pre-line text-sm leading-7 text-gray-600">
                        {
                          item.description
                        }
                      </p>
                    )}

                    {item.technologies &&
                      item.technologies
                        .length >
                        0 && (
                        <div className="mt-4 flex flex-wrap gap-2">

                          {item.technologies.map(
                            (
                              technology
                            ) => (
                              <span
                                key={
                                  technology
                                }
                                className="rounded-full bg-[#f0f0eb] px-3 py-1.5 text-xs"
                              >
                                {
                                  technology
                                }
                              </span>
                            )
                          )}

                        </div>
                      )}

                  </div>

                )
              )}

            </div>

          ) : (

            <p className="text-sm text-gray-400">
              No projects listed.
            </p>

          )}

        </PublicSection>


        {/* EDUCATION */}

        <PublicSection
          eyebrow="Education"
          title="Academic background"
        >

          {profile.education &&
          profile.education.length >
            0 ? (

            <div className="space-y-5">

              {profile.education.map(
                (item) => (

                  <div
                    key={item.id}
                    className="rounded-2xl border border-black/10 p-5"
                  >

                    <h3 className="text-lg font-semibold">
                      {item.degree}
                    </h3>

                    <p className="mt-1 text-sm text-gray-600">
                      {item.institution}
                    </p>

                    {item.field && (
                      <p className="mt-1 text-sm text-gray-500">
                        {item.field}
                      </p>
                    )}

                    <p className="mt-2 text-xs text-gray-400">
                      {item.startYear}
                      {item.startYear &&
                      item.endYear
                        ? " – "
                        : ""}
                      {item.endYear}
                      {item.grade
                        ? ` · ${item.grade}`
                        : ""}
                    </p>

                  </div>

                )
              )}

            </div>

          ) : (

            <p className="text-sm text-gray-400">
              No education listed.
            </p>

          )}

        </PublicSection>


        {/* CERTIFICATIONS */}

        <PublicSection
          eyebrow="Certifications"
          title="Credentials"
        >

          {profile.certifications &&
          profile.certifications.length >
            0 ? (

            <div className="space-y-4">

              {profile.certifications.map(
                (item) => (

                  <div
                    key={item.id}
                    className="rounded-2xl border border-black/10 p-5"
                  >

                    <h3 className="font-semibold">
                      {item.name}
                    </h3>

                    <p className="mt-1 text-sm text-gray-500">
                      {item.issuer}
                      {item.date
                        ? ` · ${item.date}`
                        : ""}
                    </p>

                    {item.credentialId && (
                      <p className="mt-1 text-xs text-gray-400">
                        Credential ID:{" "}
                        {
                          item.credentialId
                        }
                      </p>
                    )}

                    {item.credentialUrl && (
                      <a
                        href={
                          item.credentialUrl
                        }
                        target="_blank"
                        rel="noreferrer"
                        className="mt-3 inline-block text-sm underline underline-offset-4"
                      >
                        Verify credential →
                      </a>
                    )}

                  </div>

                )
              )}

            </div>

          ) : (

            <p className="text-sm text-gray-400">
              No certifications listed.
            </p>

          )}

        </PublicSection>


        {/* ACHIEVEMENTS */}

        <PublicSection
          eyebrow="Achievements"
          title="Awards & highlights"
        >

          {profile.achievements &&
          profile.achievements.length >
            0 ? (

            <div className="space-y-4">

              {profile.achievements.map(
                (item) => (

                  <div
                    key={item.id}
                    className="rounded-2xl border border-black/10 p-5"
                  >

                    <div className="flex justify-between gap-4">

                      <h3 className="font-semibold">
                        {item.title}
                      </h3>

                      {item.date && (
                        <span className="text-xs text-gray-400">
                          {item.date}
                        </span>
                      )}

                    </div>

                    {item.description && (
                      <p className="mt-2 text-sm leading-6 text-gray-500">
                        {
                          item.description
                        }
                      </p>
                    )}

                  </div>

                )
              )}

            </div>

          ) : (

            <p className="text-sm text-gray-400">
              No achievements listed.
            </p>

          )}

        </PublicSection>


        {/* LINKS */}

        {profile.links &&
          Object.values(
            profile.links
          ).some(Boolean) && (
            <PublicSection
              eyebrow="Links"
              title="Across the web"
            >

              <div className="flex flex-wrap gap-3">

                {profile.links.linkedin && (
                  <ExternalLink
                    label="LinkedIn"
                    href={
                      profile.links.linkedin
                    }
                  />
                )}

                {profile.links.github && (
                  <ExternalLink
                    label="GitHub"
                    href={
                      profile.links.github
                    }
                  />
                )}

                {profile.links.portfolio && (
                  <ExternalLink
                    label="Portfolio"
                    href={
                      profile.links.portfolio
                    }
                  />
                )}

                {profile.links.leetcode && (
                  <ExternalLink
                    label="LeetCode"
                    href={
                      profile.links.leetcode
                    }
                  />
                )}

                {profile.links.other && (
                  <ExternalLink
                    label="Other"
                    href={
                      profile.links.other
                    }
                  />
                )}

              </div>

            </PublicSection>
          )}


        {/* FINAL CTA */}

        <section className="mt-8 rounded-3xl bg-[#111116] p-8 text-white">

          <p className="text-xs uppercase tracking-[0.25em] text-gray-400">
            Professional identity
          </p>

          <h2 className="mt-3 font-serif text-3xl md:text-4xl">
            More than a résumé.
          </h2>

          <p className="mt-3 max-w-2xl text-sm leading-7 text-gray-400">
            This profile combines professional background,
            projects, skills and credentials with the evidence
            generated through assessments on Evidence.
          </p>

        </section>

      </section>

    </main>
  );
}


/* ============================================================
   SECTION
============================================================ */

function PublicSection({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-6 rounded-3xl border border-black/10 bg-white p-6 md:p-8">

      <p className="text-xs uppercase tracking-[0.2em] text-gray-400">
        {eyebrow}
      </p>

      <h2 className="mt-1 font-serif text-2xl">
        {title}
      </h2>

      <div className="mt-6">
        {children}
      </div>

    </section>
  );
}


/* ============================================================
   EXTERNAL LINK
============================================================ */

function ExternalLink({
  label,
  href,
}: {
  label: string;
  href: string;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="rounded-full border border-black/10 bg-[#f8f8f5] px-4 py-2 text-sm transition hover:bg-black hover:text-white"
    >
      {label} →
    </a>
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
    return "M";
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
   ROLE
============================================================ */

function formatRole(
  role: string | null
) {
  if (!role) {
    return "Professional";
  }

  if (
    role.toLowerCase() ===
    "candidate"
  ) {
    return "Candidate";
  }

  if (
    role.toLowerCase() ===
    "company"
  ) {
    return "Recruiter";
  }

  return role;
}