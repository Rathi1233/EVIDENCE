"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Profile = {
  id: string;
  full_name: string | null;
  role: string | null;
  target_role: string | null;
  skills: string[] | null;
  location: string | null;
  headline: string | null;
  summary: string | null;
};

type Connection = {
  id: number;
  requester_id: string;
  receiver_id: string;
  status: string;
};

export default function NetworkingPage() {
  const [profiles, setProfiles] =
    useState<Profile[]>([]);

  const [connections, setConnections] =
    useState<Connection[]>([]);

  const [currentUserId, setCurrentUserId] =
    useState("");

  const [loading, setLoading] =
    useState(true);

  const [actionId, setActionId] =
    useState<string | null>(null);

  const [error, setError] =
    useState("");

  const [message, setMessage] =
    useState("");

  useEffect(() => {
    loadNetworking();
  }, []);

  // ==========================================================
  // LOAD NETWORKING
  // ==========================================================

  async function loadNetworking() {
    try {
      setLoading(true);
      setError("");
      setMessage("");

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        window.location.href = "/login";
        return;
      }

      setCurrentUserId(user.id);

      // ------------------------------------------------------
      // LOAD ALL OTHER PROFILES
      // ------------------------------------------------------

      const {
        data: profileData,
        error: profileError,
      } = await supabase
        .from("public_profiles")
        .select(
          "id, full_name, role, target_role, skills, location, headline, summary"
        )
        .neq("id", user.id)
        .order("full_name", {
          ascending: true,
        });

      if (profileError) {
        throw new Error(
          profileError.message
        );
      }

      setProfiles(
        (profileData || []) as Profile[]
      );

      // ------------------------------------------------------
      // LOAD CONNECTIONS INVOLVING CURRENT USER
      // ------------------------------------------------------

      const {
        data: connectionData,
        error: connectionError,
      } = await supabase
        .from("connections")
        .select(
          "id, requester_id, receiver_id, status"
        )
        .or(
          `requester_id.eq.${user.id},receiver_id.eq.${user.id}`
        );

      if (connectionError) {
        throw new Error(
          connectionError.message
        );
      }

      setConnections(
        (connectionData || []) as Connection[]
      );
    } catch (err) {
      console.error(
        "Networking error:",
        err
      );

      setError(
        err instanceof Error
          ? err.message
          : "Could not load networking."
      );
    } finally {
      setLoading(false);
    }
  }

  // ==========================================================
  // FIND CONNECTION BETWEEN CURRENT USER AND PROFILE
  // ==========================================================

  function getConnection(
    profileId: string
  ): Connection | undefined {
    return connections.find(
      (connection) =>
        (
          connection.requester_id ===
            currentUserId &&
          connection.receiver_id ===
            profileId
        ) ||
        (
          connection.requester_id ===
            profileId &&
          connection.receiver_id ===
            currentUserId
        )
    );
  }

  // ==========================================================
  // SEND CONNECTION REQUEST
  // ==========================================================

  async function connect(
    profileId: string
  ) {
    try {
      setActionId(
        `connect-${profileId}`
      );

      setError("");
      setMessage("");

      if (!currentUserId) {
        setError(
          "You must be logged in to connect."
        );
        return;
      }

      const existing =
        getConnection(profileId);

      if (existing) {
        if (
          existing.status ===
          "accepted"
        ) {
          setMessage(
            "You are already connected."
          );
        } else if (
          existing.requester_id ===
          currentUserId
        ) {
          setMessage(
            "Connection request already sent."
          );
        } else {
          setMessage(
            "This person has already sent you a connection request."
          );
        }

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
            profileId,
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

        await loadNetworking();
        return;
      }

      setMessage(
        "Connection request sent."
      );

      await loadNetworking();
    } catch (err) {
      console.error(
        "Connection error:",
        err
      );

      setError(
        err instanceof Error
          ? err.message
          : "Could not send connection request."
      );
    } finally {
      setActionId(null);
    }
  }

  // ==========================================================
  // ACCEPT CONNECTION REQUEST
  // ==========================================================

  async function acceptConnection(
    connectionId: number
  ) {
    try {
      setActionId(
        `accept-${connectionId}`
      );

      setError("");
      setMessage("");

      const {
        data,
        error: updateError,
      } = await supabase
        .from("connections")
        .update({
          status:
            "accepted",
        })
        .eq(
          "id",
          connectionId
        )
        .eq(
          "receiver_id",
          currentUserId
        )
        .select(
          "id, requester_id, receiver_id, status"
        )
        .single();

      if (updateError) {
        throw new Error(
          updateError.message
        );
      }

      if (!data) {
        throw new Error(
          "Connection could not be accepted."
        );
      }

      setMessage(
        "Connection accepted."
      );

      await loadNetworking();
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
      setActionId(null);
    }
  }

  // ==========================================================
  // DECLINE CONNECTION REQUEST
  // ==========================================================

  async function declineConnection(
    connectionId: number
  ) {
    try {
      setActionId(
        `decline-${connectionId}`
      );

      setError("");
      setMessage("");

      const {
        error: deleteError,
      } = await supabase
        .from("connections")
        .delete()
        .eq(
          "id",
          connectionId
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

      setMessage(
        "Connection request declined."
      );

      await loadNetworking();
    } catch (err) {
      console.error(
        "Decline connection error:",
        err
      );

      setError(
        err instanceof Error
          ? err.message
          : "Could not decline connection."
      );
    } finally {
      setActionId(null);
    }
  }

  // ==========================================================
  // CONNECTION STATUS
  // ==========================================================

  function connectionLabel(
    profileId: string
  ) {
    const connection =
      getConnection(profileId);

    if (!connection) {
      return "Connect";
    }

    if (
      connection.status ===
      "accepted"
    ) {
      return "Connected";
    }

    if (
      connection.requester_id ===
      currentUserId
    ) {
      return "Request sent";
    }

    if (
      connection.receiver_id ===
      currentUserId
    ) {
      return "Accept request";
    }

    return "Pending";
  }

  // ==========================================================
  // LOADING SCREEN
  // ==========================================================

  if (loading) {
    return (
      <main className="min-h-screen bg-[#f8f8f5] text-[#111111]">

        <header className="border-b border-black/10 bg-[#f8f8f5]">

          <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 md:px-8">

            <Link
              href="/"
              className="text-lg font-semibold tracking-[0.25em]"
            >
              EVIDENCE
            </Link>

            <Link
              href="/candidate"
              className="rounded-full border border-black/15 bg-white px-5 py-2.5 text-sm"
            >
              Dashboard
            </Link>

          </div>

        </header>

        <div className="flex min-h-[70vh] items-center justify-center">

          <p className="text-sm text-gray-500">
            Finding people...
          </p>

        </div>

      </main>
    );
  }

  // ==========================================================
  // MAIN PAGE
  // ==========================================================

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
            className="rounded-full border border-black/15 bg-white px-5 py-2.5 text-sm transition hover:bg-black hover:text-white"
          >
            Dashboard
          </Link>

        </div>

      </header>


      {/* =====================================================
          PAGE
      ====================================================== */}

      <section className="mx-auto max-w-6xl px-5 py-12 md:px-8 md:py-16">

        {/* HEADER */}

        <div>

          <p className="text-xs uppercase tracking-[0.3em] text-[#607a9b]">
            Networking
          </p>

          <h1 className="mt-3 font-serif text-5xl md:text-6xl">
            Meet the people behind the work.
          </h1>

          <p className="mt-4 max-w-2xl text-base leading-7 text-gray-500">
            Discover candidates, professionals and recruiters,
            explore their professional profiles, and build
            meaningful connections beyond the application.
          </p>

        </div>


        {/* ===================================================
            ERROR
        ==================================================== */}

        {error && (
          <div className="mt-7 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-600">
            {error}
          </div>
        )}


        {/* ===================================================
            SUCCESS
        ==================================================== */}

        {message && (
          <div className="mt-7 rounded-2xl border border-green-200 bg-green-50 px-5 py-4 text-sm text-green-700">
            {message}
          </div>
        )}


        {/* ===================================================
            PEOPLE
        ==================================================== */}

        <section className="mt-10">

          {profiles.length === 0 ? (

            <div className="rounded-3xl border border-dashed border-black/15 bg-white p-12 text-center">

              <h2 className="font-serif text-3xl">
                Your network starts here.
              </h2>

              <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-gray-500">
                Other professionals will appear here
                as they join the platform.
              </p>

            </div>

          ) : (

            <div className="grid gap-5 md:grid-cols-2">

              {profiles.map(
                (person) => {

                  const connection =
                    getConnection(
                      person.id
                    );

                  const isIncomingRequest =
                    connection?.receiver_id ===
                      currentUserId &&
                    connection?.requester_id ===
                      person.id &&
                    connection?.status ===
                      "pending";

                  const isOutgoingRequest =
                    connection?.requester_id ===
                      currentUserId &&
                    connection?.receiver_id ===
                      person.id &&
                    connection?.status ===
                      "pending";

                  const isConnected =
                    connection?.status ===
                    "accepted";

                  return (
                    <div
                      key={person.id}
                      className="rounded-3xl border border-black/10 bg-white p-7 transition hover:-translate-y-0.5 hover:border-black/20"
                    >

                      {/* PROFILE HEADER */}

                      <div className="flex items-start gap-4">

                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#b7ff32] text-sm font-bold">
                          {getInitials(
                            person.full_name ||
                              "Member"
                          )}
                        </div>

                        <div className="min-w-0">

                          <p className="text-xs uppercase tracking-[0.2em] text-[#607a9b]">
                            {formatRole(
                              person.role
                            )}
                          </p>

                          <h2 className="mt-1 text-xl font-semibold">
                            {person.full_name ||
                              "Community member"}
                          </h2>

                          <p className="mt-1 text-sm text-gray-500">
                            {person.headline ||
                              person.target_role ||
                              "Professional"}
                          </p>

                        </div>

                      </div>


                      {/* LOCATION */}

                      {person.location && (
                        <p className="mt-5 text-sm text-gray-400">
                          {person.location}
                        </p>
                      )}


                      {/* SKILLS */}

                      {person.skills &&
                        person.skills.length >
                          0 && (

                          <div className="mt-5 flex flex-wrap gap-2">

                            {person.skills
                              .slice(
                                0,
                                5
                              )
                              .map(
                                (
                                  skill
                                ) => (

                                  <span
                                    key={
                                      skill
                                    }
                                    className="rounded-full bg-[#f0f0eb] px-3 py-1.5 text-xs text-gray-600"
                                  >
                                    {skill}
                                  </span>

                                )
                              )}

                          </div>

                        )}


                      {/* ACTIONS */}

                      <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-black/10 pt-5">

                        <Link
                          href={`/networking/${person.id}`}
                          className="text-sm font-medium underline underline-offset-4"
                        >
                          View profile →
                        </Link>


                        {/* INCOMING REQUEST */}

                        {isIncomingRequest ? (

                          <div className="flex gap-2">

                            <button
                              type="button"
                              disabled={
                                actionId ===
                                `accept-${connection.id}`
                              }
                              onClick={() =>
                                acceptConnection(
                                  connection.id
                                )
                              }
                              className="rounded-full bg-black px-5 py-2.5 text-sm font-medium text-white transition hover:bg-gray-800 disabled:opacity-50"
                            >
                              {actionId ===
                              `accept-${connection.id}`
                                ? "Accepting..."
                                : "Accept"}
                            </button>

                            <button
                              type="button"
                              disabled={
                                actionId ===
                                `decline-${connection.id}`
                              }
                              onClick={() =>
                                declineConnection(
                                  connection.id
                                )
                              }
                              className="rounded-full border border-black/15 bg-white px-4 py-2.5 text-sm font-medium text-black transition hover:bg-black hover:text-white disabled:opacity-50"
                            >
                              {actionId ===
                              `decline-${connection.id}`
                                ? "Declining..."
                                : "Decline"}
                            </button>

                          </div>

                        ) : isConnected ? (

                          <span className="rounded-full border border-black/10 bg-[#b7ff32] px-5 py-2.5 text-sm font-medium text-black">
                            Connected
                          </span>

                        ) : isOutgoingRequest ? (

                          <span className="rounded-full border border-black/10 bg-[#f0f0eb] px-5 py-2.5 text-sm font-medium text-gray-500">
                            Request sent
                          </span>

                        ) : (

                          <button
                            type="button"
                            disabled={
                              actionId ===
                              `connect-${person.id}`
                            }
                            onClick={() =>
                              connect(
                                person.id
                              )
                            }
                            className="rounded-full bg-black px-5 py-2.5 text-sm font-medium text-white transition hover:bg-gray-800 disabled:opacity-50"
                          >
                            {actionId ===
                            `connect-${person.id}`
                              ? "Sending..."
                              : "Connect"}
                          </button>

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
// HELPERS
// ============================================================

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