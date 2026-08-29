"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { supabase } from "@/lib/supabase";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin() {
    setError("");

    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }

    setLoading(true);

    try {
      // 1. Login with Supabase Auth
      const { data, error: loginError } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

      if (loginError) {
        setError(loginError.message);
        return;
      }

      if (!data.user) {
        setError("Login failed. Please try again.");
        return;
      }

      // 2. Find the user's profile and role
      const { data: profile, error: profileError } =
        await supabase
          .from("profiles")
          .select("role")
          .eq("id", data.user.id)
          .single();

      if (profileError) {
        console.error("Profile error:", profileError);

        await supabase.auth.signOut();

        setError(
          "Your account exists, but your profile could not be found."
        );

        return;
      }

      // 3. Redirect according to role
      if (profile.role === "candidate") {
        router.push("/candidate");
      } else if (profile.role === "company") {
        router.push("/company");
      } else {
        await supabase.auth.signOut();

        setError("Invalid account role.");
        return;
      }

      router.refresh();
    } catch (err) {
      console.error(err);
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#f8f8f5] text-[#111111]">

      {/* HEADER */}
      <header className="flex items-center justify-between border-b border-black/10 px-6 py-5 md:px-12">

        <Link
          href="/"
          className="text-lg font-semibold tracking-[0.25em]"
        >
          EVIDENCE
        </Link>

        <p className="text-sm text-gray-500">
          Don't have an account?{" "}
          <Link
            href="/signup"
            className="font-medium text-black underline underline-offset-4"
          >
            Sign up
          </Link>
        </p>

      </header>

      {/* MAIN */}
      <section className="flex min-h-[calc(100vh-77px)] items-center justify-center px-5 py-10">

        <div className="w-full max-w-lg">

          {/* HEADING */}
          <div className="mb-7 text-center">

            <p className="mb-3 text-xs uppercase tracking-[0.3em] text-gray-500">
              Welcome back
            </p>

            <h1 className="font-serif text-4xl leading-tight md:text-5xl">
              Log in to
              <br />
              <span className="italic">
                Evidence.
              </span>
            </h1>

            <p className="mt-3 text-sm text-gray-500">
              Continue to your candidate or company workspace.
            </p>

          </div>

          {/* LOGIN CARD */}
          <div className="rounded-3xl border border-black/10 bg-white p-6 shadow-[0_20px_60px_rgba(0,0,0,0.06)] md:p-8">

            {/* EMAIL */}
            <div className="mb-5">

              <label
                htmlFor="email"
                className="mb-2 block text-sm font-medium"
              >
                Email address
              </label>

              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                className="w-full rounded-xl border border-black/15 bg-[#fafafa] px-4 py-3 text-sm outline-none transition focus:border-black focus:bg-white"
              />

            </div>

            {/* PASSWORD */}
            <div className="mb-5">

              <label
                htmlFor="password"
                className="mb-2 block text-sm font-medium"
              >
                Password
              </label>

              <div className="relative">

                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  className="w-full rounded-xl border border-black/15 bg-[#fafafa] px-4 py-3 pr-16 text-sm outline-none transition focus:border-black focus:bg-white"
                />

                <button
                  type="button"
                  onClick={() =>
                    setShowPassword(!showPassword)
                  }
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-xs text-gray-500 hover:text-black"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>

              </div>

            </div>

            {/* ERROR */}
            {error && (
              <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
                {error}
              </div>
            )}

            {/* LOGIN BUTTON */}
            <button
              type="button"
              onClick={handleLogin}
              disabled={loading}
              className="w-full rounded-xl bg-black py-3.5 text-sm font-medium text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Logging in..." : "Log in"}
            </button>

            {/* DIVIDER */}
            <div className="my-6 flex items-center gap-4">

              <div className="h-px flex-1 bg-black/10" />

              <span className="text-xs text-gray-400">
                OR
              </span>

              <div className="h-px flex-1 bg-black/10" />

            </div>

            {/* GOOGLE */}
            <button
              type="button"
              className="flex w-full items-center justify-center gap-3 rounded-xl border border-black/15 bg-white py-3.5 text-sm font-medium transition hover:bg-gray-50"
            >
              <span className="font-bold">
                G
              </span>

              Continue with Google
            </button>

            {/* SIGNUP LINKS */}
            <div className="mt-6 space-y-2 text-center text-xs text-gray-400">

              <p>
                New candidate?{" "}
                <Link
                  href="/signup/candidate"
                  className="text-black underline underline-offset-4"
                >
                  Create candidate account
                </Link>
              </p>

              <p>
                Hiring for a company?{" "}
                <Link
                  href="/signup/company"
                  className="text-black underline underline-offset-4"
                >
                  Create company account
                </Link>
              </p>

            </div>

          </div>

        </div>

      </section>

    </main>
  );
}