"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Profile = {
  id: string;
  full_name: string | null;
  role: string | null;
};

type Post = {
  id: number;
  author_id: string;
  title: string;
  content: string;
  category: string;
  created_at: string;
};

type Reply = {
  id: number;
  post_id: number;
  author_id: string;
  content: string;
  created_at: string;
};

export default function CommunityDiscussionPage() {
  const params = useParams();

  const postId = Number(
    params.id
  );

  const [post, setPost] =
    useState<Post | null>(null);

  const [replies, setReplies] =
    useState<Reply[]>([]);

  const [profiles, setProfiles] =
    useState<Profile[]>([]);

  const [replyText, setReplyText] =
    useState("");

  const [loading, setLoading] =
    useState(true);

  const [postingReply, setPostingReply] =
    useState(false);

  const [error, setError] =
    useState("");

  useEffect(() => {
    if (!Number.isNaN(postId)) {
      loadDiscussion();
    }
  }, [postId]);

  async function loadDiscussion() {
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

      // --------------------------------------------------
      // POST
      // --------------------------------------------------

      const {
        data: postData,
        error: postError,
      } = await supabase
        .from("community_posts")
        .select(
          "id, author_id, title, content, category, created_at"
        )
        .eq("id", postId)
        .single();

      if (postError) {
        throw new Error(
          postError.message
        );
      }

      setPost(
        postData as Post
      );

      // --------------------------------------------------
      // REPLIES
      // --------------------------------------------------

      const {
        data: replyData,
        error: replyError,
      } = await supabase
        .from("community_replies")
        .select(
          "id, post_id, author_id, content, created_at"
        )
        .eq(
          "post_id",
          postId
        )
        .order("created_at", {
          ascending: true,
        });

      if (replyError) {
        throw new Error(
          replyError.message
        );
      }

      const loadedReplies =
        (replyData || []) as Reply[];

      setReplies(
        loadedReplies
      );

      // --------------------------------------------------
      // AUTHORS
      // --------------------------------------------------

      const authorIds = [
        ...new Set([
          postData.author_id,
          ...loadedReplies.map(
            (reply) =>
              reply.author_id
          ),
        ]),
      ];

      const {
        data: profilesData,
        error: profilesError,
      } = await supabase
        .from("public_profiles")
        .select(
          "id, full_name, role"
        )
        .in(
          "id",
          authorIds
        );

      if (profilesError) {
        throw new Error(
          profilesError.message
        );
      }

      setProfiles(
        (profilesData || []) as Profile[]
      );
    } catch (err) {
      console.error(
        "Discussion loading error:",
        err
      );

      setError(
        err instanceof Error
          ? err.message
          : "Could not load discussion."
      );
    } finally {
      setLoading(false);
    }
  }

  async function addReply() {
    if (!replyText.trim()) {
      return;
    }

    try {
      setPostingReply(true);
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
        error: insertError,
      } = await supabase
        .from("community_replies")
        .insert({
          post_id: postId,
          author_id: user.id,
          content:
            replyText.trim(),
        });

      if (insertError) {
        throw new Error(
          insertError.message
        );
      }

      setReplyText("");

      await loadDiscussion();
    } catch (err) {
      console.error(
        "Reply error:",
        err
      );

      setError(
        err instanceof Error
          ? err.message
          : "Could not add reply."
      );
    } finally {
      setPostingReply(false);
    }
  }

  function getAuthor(
    authorId: string
  ) {
    return profiles.find(
      (profile) =>
        profile.id === authorId
    );
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f8f8f5]">
        <p className="text-sm text-gray-500">
          Loading discussion...
        </p>
      </main>
    );
  }

  if (!post) {
    return (
      <main className="min-h-screen bg-[#f8f8f5]">

        <section className="mx-auto max-w-4xl px-6 py-16">

          <p className="text-red-600">
            {error ||
              "Discussion not found."}
          </p>

          <Link
            href="/community"
            className="mt-5 inline-block underline"
          >
            ← Back to community
          </Link>

        </section>

      </main>
    );
  }

  const postAuthor =
    getAuthor(
      post.author_id
    );

  return (
    <main className="min-h-screen bg-[#f8f8f5] text-[#111111]">

      {/* NAVBAR */}

      <header className="border-b border-black/10 bg-[#f8f8f5]">

        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 md:px-8">

          <Link
            href="/"
            className="text-lg font-semibold tracking-[0.25em]"
          >
            EVIDENCE
          </Link>

          <Link
            href="/community"
            className="text-sm text-gray-500 underline underline-offset-4"
          >
            Community
          </Link>

          <Link
            href="/candidate"
            className="rounded-full border border-black/15 bg-white px-5 py-2.5 text-sm"
          >
            Dashboard
          </Link>

        </div>

      </header>


      <section className="mx-auto max-w-4xl px-5 py-12 md:px-8 md:py-16">

        <Link
          href="/community"
          className="text-sm text-gray-500 underline underline-offset-4"
        >
          ← Back to community
        </Link>


        {/* POST */}

        <article className="mt-8 rounded-3xl border border-black/10 bg-white p-7 md:p-9">

          <div className="flex flex-wrap items-center gap-2">

            <span className="rounded-full bg-[#f0f0eb] px-3 py-1 text-xs">
              {post.category}
            </span>

            <span className="text-xs text-gray-400">
              {new Date(
                post.created_at
              ).toLocaleDateString()}
            </span>

          </div>

          <h1 className="mt-5 font-serif text-4xl leading-tight md:text-5xl">
            {post.title}
          </h1>

          <div className="mt-5 flex items-center gap-3">

            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#b7ff32] text-xs font-semibold">
              {getInitials(
                postAuthor?.full_name ||
                  "Community Member"
              )}
            </div>

            <div>

              <p className="text-sm font-medium">
                {postAuthor?.full_name ||
                  "Community member"}
              </p>

              <p className="text-xs text-gray-400">
                {postAuthor?.role ||
                  "Member"}
              </p>

            </div>

          </div>

          <div className="mt-8 border-t border-black/10 pt-7">

            <p className="whitespace-pre-line text-sm leading-8 text-gray-600">
              {post.content}
            </p>

          </div>

        </article>


        {/* REPLIES */}

        <section className="mt-10">

          <div className="flex items-center justify-between">

            <div>

              <p className="text-xs uppercase tracking-[0.25em] text-[#607a9b]">
                Discussion
              </p>

              <h2 className="mt-2 font-serif text-3xl">
                {replies.length}{" "}
                {replies.length === 1
                  ? "reply"
                  : "replies"}
              </h2>

            </div>

          </div>


          {replies.length > 0 && (
            <div className="mt-6 space-y-4">

              {replies.map(
                (reply) => {

                  const author =
                    getAuthor(
                      reply.author_id
                    );

                  return (
                    <div
                      key={reply.id}
                      className="rounded-2xl border border-black/10 bg-white p-6"
                    >

                      <div className="flex items-center gap-3">

                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#f0f0eb] text-xs font-semibold">
                          {getInitials(
                            author?.full_name ||
                              "Member"
                          )}
                        </div>

                        <div>

                          <p className="text-sm font-medium">
                            {author?.full_name ||
                              "Community member"}
                          </p>

                          <p className="text-xs text-gray-400">
                            {new Date(
                              reply.created_at
                            ).toLocaleDateString()}
                          </p>

                        </div>

                      </div>

                      <p className="mt-4 whitespace-pre-line text-sm leading-7 text-gray-600">
                        {reply.content}
                      </p>

                    </div>
                  );
                }
              )}

            </div>
          )}


          {/* ADD REPLY */}

          <div className="mt-6 rounded-3xl border border-black/10 bg-white p-6">

            <p className="text-xs uppercase tracking-[0.2em] text-[#607a9b]">
              Join the discussion
            </p>

            <textarea
              value={replyText}
              onChange={(e) =>
                setReplyText(
                  e.target.value
                )
              }
              rows={5}
              placeholder="Share your experience or advice..."
              className="mt-4 w-full resize-none rounded-2xl border border-black/15 bg-[#fafafa] px-5 py-4 text-sm leading-7 outline-none focus:border-black"
            />

            {error && (
              <p className="mt-3 text-sm text-red-500">
                {error}
              </p>
            )}

            <button
              type="button"
              onClick={addReply}
              disabled={
                postingReply ||
                !replyText.trim()
              }
              className="mt-4 rounded-full bg-black px-6 py-3 text-sm font-medium text-white disabled:opacity-50"
            >
              {postingReply
                ? "Posting..."
                : "Reply"}
            </button>

          </div>

        </section>

      </section>

    </main>
  );
}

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