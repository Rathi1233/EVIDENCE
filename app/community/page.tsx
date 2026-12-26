"use client";

import Link from "next/link";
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

type ReplyCount = {
  post_id: number;
};

const categories = [
  "General",
  "Interview",
  "Career",
  "Frontend",
  "Backend",
  "Companies",
  "Projects",
];

export default function CommunityPage() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);

  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  const [showForm, setShowForm] = useState(false);

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [category, setCategory] = useState("General");

  const [replyCounts, setReplyCounts] = useState<
    Record<number, number>
  >({});

  const [error, setError] = useState("");

  useEffect(() => {
    loadCommunity();
  }, []);

  async function loadCommunity() {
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
        data: postsData,
        error: postsError,
      } = await supabase
        .from("community_posts")
        .select(
          "id, author_id, title, content, category, created_at"
        )
        .order("created_at", {
          ascending: false,
        });

      if (postsError) {
        throw new Error(postsError.message);
      }

      const loadedPosts = (postsData || []) as Post[];
      setPosts(loadedPosts);

      const authorIds = [
        ...new Set(
          loadedPosts.map(
            (post) => post.author_id
          )
        ),
      ];

      if (authorIds.length > 0) {
        const {
          data: profilesData,
          error: profilesError,
        } = await supabase
          .from("public_profiles")
          .select("id, full_name, role")
          .in("id", authorIds);

        if (profilesError) {
          throw new Error(
            profilesError.message
          );
        }

        setProfiles(
          (profilesData || []) as Profile[]
        );
      } else {
        setProfiles([]);
      }

      if (loadedPosts.length > 0) {
        const postIds =
          loadedPosts.map(
            (post) => post.id
          );

        const {
          data: repliesData,
          error: repliesError,
        } = await supabase
          .from("community_replies")
          .select("post_id")
          .in(
            "post_id",
            postIds
          );

        if (repliesError) {
          throw new Error(
            repliesError.message
          );
        }

        const counts: Record<
          number,
          number
        > = {};

        (
          (repliesData ||
            []) as ReplyCount[]
        ).forEach((reply) => {
          counts[reply.post_id] =
            (counts[reply.post_id] || 0) + 1;
        });

        setReplyCounts(counts);
      } else {
        setReplyCounts({});
      }
    } catch (err) {
      console.error(
        "Community loading error:",
        err
      );

      setError(
        err instanceof Error
          ? err.message
          : "Could not load community."
      );
    } finally {
      setLoading(false);
    }
  }

  async function createPost() {
    if (!title.trim() || !content.trim()) {
      setError(
        "Please add a title and description."
      );
      return;
    }

    try {
      setCreating(true);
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
        .from("community_posts")
        .insert({
          author_id: user.id,
          title: title.trim(),
          content: content.trim(),
          category,
        });

      if (insertError) {
        throw new Error(
          insertError.message
        );
      }

      setTitle("");
      setContent("");
      setCategory("General");
      setShowForm(false);

      await loadCommunity();
    } catch (err) {
      console.error(
        "Create post error:",
        err
      );

      setError(
        err instanceof Error
          ? err.message
          : "Could not create discussion."
      );
    } finally {
      setCreating(false);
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

          <nav className="hidden items-center gap-7 text-sm md:flex">

            <Link
              href="/"
              className="text-gray-500 hover:text-black"
            >
              Home
            </Link>

            <Link
              href="/community"
              className="font-medium text-black"
            >
              Community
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


      {/* MAIN */}

      <section className="mx-auto max-w-6xl px-5 py-12 md:px-8 md:py-16">

        {/* HEADER */}

        <div className="flex flex-col gap-7 md:flex-row md:items-end md:justify-between">

          <div>

            <p className="text-xs uppercase tracking-[0.3em] text-[#607a9b]">
              Community
            </p>

            <h1 className="mt-3 font-serif text-5xl md:text-6xl">
              Talk about the work.
            </h1>

            <p className="mt-4 max-w-2xl text-base leading-7 text-gray-500">
              Ask questions, share interview experiences,
              discuss companies and learn from other people
              navigating the job market.
            </p>

          </div>

          <button
            type="button"
            onClick={() =>
              setShowForm(
                !showForm
              )
            }
            className="w-fit rounded-full bg-black px-6 py-3.5 text-sm font-medium text-white"
          >
            {showForm
              ? "Close"
              : "+ Start a discussion"}
          </button>

        </div>


        {/* ERROR */}

        {error && (
          <div className="mt-7 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-600">
            {error}
          </div>
        )}


        {/* CREATE FORM */}

        {showForm && (
          <div className="mt-8 rounded-3xl border border-black/10 bg-white p-7 md:p-8">

            <p className="text-xs uppercase tracking-[0.25em] text-[#607a9b]">
              New discussion
            </p>

            <h2 className="mt-2 font-serif text-3xl">
              What do you want to ask?
            </h2>

            <div className="mt-7 space-y-5">

              <div>

                <label className="mb-2 block text-xs uppercase tracking-wider text-gray-400">
                  Title
                </label>

                <input
                  value={title}
                  onChange={(e) =>
                    setTitle(
                      e.target.value
                    )
                  }
                  placeholder="How should I prepare for a React interview?"
                  className="w-full rounded-xl border border-black/15 bg-[#fafafa] px-4 py-3 text-sm outline-none focus:border-black"
                />

              </div>


              <div>

                <label className="mb-2 block text-xs uppercase tracking-wider text-gray-400">
                  Category
                </label>

                <select
                  value={category}
                  onChange={(e) =>
                    setCategory(
                      e.target.value
                    )
                  }
                  className="w-full rounded-xl border border-black/15 bg-[#fafafa] px-4 py-3 text-sm outline-none focus:border-black"
                >
                  {categories.map(
                    (item) => (
                      <option
                        key={item}
                        value={item}
                      >
                        {item}
                      </option>
                    )
                  )}
                </select>

              </div>


              <div>

                <label className="mb-2 block text-xs uppercase tracking-wider text-gray-400">
                  Discussion
                </label>

                <textarea
                  value={content}
                  onChange={(e) =>
                    setContent(
                      e.target.value
                    )
                  }
                  rows={6}
                  placeholder="Share the question, experience or advice you want others to discuss."
                  className="w-full resize-none rounded-xl border border-black/15 bg-[#fafafa] px-4 py-3 text-sm leading-7 outline-none focus:border-black"
                />

              </div>


              <button
                type="button"
                onClick={createPost}
                disabled={creating}
                className="rounded-full bg-black px-6 py-3 text-sm font-medium text-white disabled:opacity-50"
              >
                {creating
                  ? "Posting..."
                  : "Publish discussion"}
              </button>

            </div>

          </div>
        )}


        {/* CATEGORY FILTER LOOK */}

        <div className="mt-10 flex flex-wrap gap-2">

          {categories.map(
            (item) => (
              <span
                key={item}
                className="rounded-full border border-black/10 bg-white px-4 py-2 text-xs text-gray-500"
              >
                {item}
              </span>
            )
          )}

        </div>


        {/* DISCUSSIONS */}

        <div className="mt-7">

          {loading ? (

            <div className="rounded-3xl border border-black/10 bg-white p-10 text-center">
              <p className="text-sm text-gray-500">
                Loading discussions...
              </p>
            </div>

          ) : posts.length === 0 ? (

            <div className="rounded-3xl border border-dashed border-black/15 bg-white p-12 text-center">

              <h2 className="font-serif text-3xl">
                Start the first conversation.
              </h2>

              <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-gray-500">
                Ask about an interview, company, role,
                project or career decision.
              </p>

            </div>

          ) : (

            <div className="space-y-4">

              {posts.map(
                (post) => {

                  const author =
                    getAuthor(
                      post.author_id
                    );

                  return (
                    <Link
                      key={post.id}
                      href={`/community/${post.id}`}
                      className="block rounded-3xl border border-black/10 bg-white p-6 transition hover:-translate-y-0.5 hover:border-black/20"
                    >

                      <div className="flex flex-col gap-5 md:flex-row md:items-start md:justify-between">

                        <div className="min-w-0">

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

                          <h2 className="mt-3 text-xl font-semibold">
                            {post.title}
                          </h2>

                          <p className="mt-2 line-clamp-2 text-sm leading-6 text-gray-500">
                            {post.content}
                          </p>

                        </div>


                        <div className="shrink-0 text-sm text-gray-400 md:text-right">

                          <p>
                            {author?.full_name ||
                              "Community member"}
                          </p>

                          <p className="mt-1">
                            {replyCounts[
                              post.id
                            ] || 0}{" "}
                            {replyCounts[
                              post.id
                            ] === 1
                              ? "reply"
                              : "replies"}
                          </p>

                        </div>

                      </div>

                    </Link>
                  );
                }
              )}

            </div>

          )}

        </div>

      </section>

    </main>
  );
}