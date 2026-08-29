"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Notification = {
  id: number;
  title: string;
  message: string;
  type: string;
  related_application_id: number | null;
  is_read: boolean;
  created_at: string;
};

export default function CandidateNotificationsPage() {
  const [notifications, setNotifications] =
    useState<Notification[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  useEffect(() => {
    loadNotifications();
  }, []);

  async function loadNotifications() {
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
        data,
        error: notificationError,
      } = await supabase
        .from("notifications")
        .select(
          "id, title, message, type, related_application_id, is_read, created_at"
        )
        .eq("user_id", user.id)
        .order("created_at", {
          ascending: false,
        });

      if (notificationError) {
        throw new Error(
          notificationError.message
        );
      }

      setNotifications(
        (data || []) as Notification[]
      );
    } catch (err) {
      console.error(
        "Notifications error:",
        err
      );

      setError(
        err instanceof Error
          ? err.message
          : "Could not load notifications."
      );
    } finally {
      setLoading(false);
    }
  }

  async function markAsRead(
    notificationId: number
  ) {
    try {
      const {
        error,
      } = await supabase
        .from("notifications")
        .update({
          is_read: true,
        })
        .eq(
          "id",
          notificationId
        );

      if (error) {
        throw new Error(
          error.message
        );
      }

      setNotifications(
        (current) =>
          current.map(
            (notification) =>
              notification.id ===
              notificationId
                ? {
                    ...notification,
                    is_read: true,
                  }
                : notification
          )
      );
    } catch (err) {
      console.error(
        "Mark as read error:",
        err
      );
    }
  }

  const unreadCount =
    notifications.filter(
      (notification) =>
        !notification.is_read
    ).length;

  return (
    <main className="min-h-screen bg-[#f8f8f5] text-[#111111]">

      {/* =====================================================
          NAVBAR
      ===================================================== */}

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
              className="relative font-medium text-black"
            >
              Notifications

              {unreadCount > 0 && (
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
          CONTENT
      ===================================================== */}

      <section className="mx-auto max-w-5xl px-6 py-14">

        <p className="text-xs uppercase tracking-[0.3em] text-[#607a9b]">
          Notifications
        </p>

        <div className="mt-3 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">

          <div>

            <h1 className="font-serif text-5xl md:text-6xl">
              What’s happening.
            </h1>

            <p className="mt-4 max-w-2xl text-base leading-7 text-gray-500">
              Updates about your applications,
              assessments and hiring decisions.
            </p>

          </div>

          {unreadCount > 0 && (
            <div className="rounded-full bg-[#b7ff32] px-4 py-2 text-sm font-semibold">
              {unreadCount} new
            </div>
          )}

        </div>


        {/* ===================================================
            ERROR
        ==================================================== */}

        {error && (
          <div className="mt-8 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-600">
            {error}
          </div>
        )}


        {/* ===================================================
            NOTIFICATIONS
        ==================================================== */}

        {loading ? (

          <div className="mt-10 rounded-3xl border border-black/10 bg-white p-12 text-center">

            <p className="text-sm text-gray-500">
              Loading notifications...
            </p>

          </div>

        ) : notifications.length === 0 ? (

          <div className="mt-10 rounded-3xl border border-dashed border-black/15 bg-white p-12 text-center">

            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#f0f0eb] text-xl">
              🔔
            </div>

            <h2 className="mt-5 font-serif text-3xl">
              No notifications yet.
            </h2>

            <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-gray-500">
              Important updates about your applications,
              assessments and hiring decisions will appear here.
            </p>

            <Link
              href="/candidate/jobs"
              className="mt-6 inline-flex rounded-full bg-black px-5 py-3 text-sm font-medium text-white"
            >
              Browse jobs →
            </Link>

          </div>

        ) : (

          <div className="mt-10 space-y-5">

            {notifications.map(
              (notification) => {

                const isSelection =
                  notification.type ===
                  "selection";

                return (
                  <div
                    key={
                      notification.id
                    }
                    className={`rounded-3xl border bg-white p-7 ${
                      !notification.is_read
                        ? isSelection
                          ? "border-[#b7ff32] ring-1 ring-[#b7ff32]"
                          : "border-black/20"
                        : "border-black/10"
                    }`}
                  >

                    <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">

                      <div className="flex items-start gap-4">

                        {/* ICON */}

                        <div
                          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-lg font-bold ${
                            isSelection
                              ? "bg-[#b7ff32] text-black"
                              : "bg-[#f0f0eb] text-black"
                          }`}
                        >
                          {isSelection
                            ? "✓"
                            : "•"}
                        </div>


                        {/* TEXT */}

                        <div>

                          <div className="flex flex-wrap items-center gap-3">

                            <h2 className="text-xl font-semibold">
                              {
                                notification.title
                              }
                            </h2>

                            {!notification.is_read && (
                              <span className="rounded-full bg-[#b7ff32] px-3 py-1 text-[10px] font-semibold uppercase">
                                New
                              </span>
                            )}

                          </div>

                          <p className="mt-3 max-w-2xl text-sm leading-7 text-gray-600">
                            {
                              notification.message
                            }
                          </p>

                          <p className="mt-3 text-xs text-gray-400">
                            {new Date(
                              notification.created_at
                            ).toLocaleString()}
                          </p>

                        </div>

                      </div>

                    </div>


                    {/* ACTIONS */}

                    <div className="mt-6 flex flex-wrap gap-3 border-t border-black/10 pt-5">

                      {notification.related_application_id && (
                        <Link
                          href={`/candidate/applications/${notification.related_application_id}`}
                          className="rounded-full bg-black px-5 py-3 text-sm font-medium text-white transition hover:bg-gray-800"
                        >
                          View application →
                        </Link>
                      )}

                      {!notification.is_read && (
                        <button
                          type="button"
                          onClick={() =>
                            markAsRead(
                              notification.id
                            )
                          }
                          className="rounded-full border border-black/15 bg-white px-5 py-3 text-sm font-medium transition hover:bg-black hover:text-white"
                        >
                          Mark as read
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

    </main>
  );
}