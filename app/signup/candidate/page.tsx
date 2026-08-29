"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { supabase } from "@/lib/supabase";

export default function CandidateSignupPage() {
  const router = useRouter();

  const [showPassword, setShowPassword] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [targetRole, setTargetRole] = useState("");
  const [skills, setSkills] = useState("");
  const [location, setLocation] = useState("");

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSignup() {
    setError("");

    // -----------------------------
    // VALIDATION
    // -----------------------------

    if (
      !name.trim() ||
      !email.trim() ||
      !password ||
      !targetRole.trim() ||
      !skills.trim() ||
      !location.trim()
    ) {
      setError("Please fill in all fields.");
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setLoading(true);

    try {
      // -----------------------------
      // CREATE SUPABASE AUTH ACCOUNT
      // -----------------------------

      const { data, error: signupError } =
        await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              role: "candidate",
              full_name: name.trim(),
              target_role: targetRole.trim(),

              // Your database trigger can use this value.
              skills: skills
                .split(",")
                .map((skill) => skill.trim())
                .filter(Boolean),

              location: location.trim(),
            },
          },
        });

      // -----------------------------
      // HANDLE SIGNUP ERROR
      // -----------------------------

      if (signupError) {
        console.error("Signup error:", signupError);

        setError(signupError.message);
        return;
      }

      // -----------------------------
      // CHECK USER
      // -----------------------------

      if (!data.user) {
        setError("Account could not be created. Please try again.");
        return;
      }

      // -----------------------------
      // SUCCESS
      // -----------------------------
      //
      // IMPORTANT:
      // Do NOT send the user directly
      // to /candidate.
      //
      // Signup → Home
      // Login  → Dashboard
      //

      router.push("/");
      router.refresh();

    } catch (err) {
      console.error("Unexpected signup error:", err);

      setError(
        "Something went wrong while creating your account."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#f8f8f5] text-[#111111]">

      {/* =========================================
          HEADER
      ========================================= */}

      <header className="flex items-center justify-between border-b border-black/10 px-6 py-5 md:px-12">

        <Link
          href="/"
          className="text-lg font-semibold tracking-[0.25em]"
        >
          EVIDENCE
        </Link>

        <p className="text-sm text-gray-500">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-medium text-black underline underline-offset-4"
          >
            Log in
          </Link>
        </p>

      </header>


      {/* =========================================
          MAIN
      ========================================= */}

      <section className="flex min-h-[calc(100vh-77px)] items-center justify-center px-5 py-10">

        <div className="w-full max-w-lg">

          {/* =========================================
              HEADING
          ========================================= */}

          <div className="mb-7 text-center">

            <p className="mb-3 text-xs uppercase tracking-[0.3em] text-gray-500">
              Candidate
            </p>

            <h1 className="font-serif text-4xl leading-tight md:text-5xl">

              Create your

              <br />

              <span className="italic">
                Evidence profile.
              </span>

            </h1>

            <p className="mt-3 text-sm text-gray-500">
              Build your profile and let your skills speak for themselves.
            </p>

          </div>


          {/* =========================================
              FORM CARD
          ========================================= */}

          <div className="rounded-3xl border border-black/10 bg-white p-6 shadow-[0_20px_60px_rgba(0,0,0,0.06)] md:p-8">


            {/* =========================================
                FULL NAME
            ========================================= */}

            <div className="mb-4">

              <label
                htmlFor="name"
                className="mb-2 block text-sm font-medium"
              >
                Full name
              </label>

              <input
                id="name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your full name"
                autoComplete="name"
                className="w-full rounded-xl border border-black/15 bg-[#fafafa] px-4 py-3 text-sm outline-none transition focus:border-black focus:bg-white"
              />

            </div>


            {/* =========================================
                EMAIL
            ========================================= */}

            <div className="mb-4">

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


            {/* =========================================
                PASSWORD
            ========================================= */}

            <div className="mb-4">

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
                  placeholder="Create a password"
                  autoComplete="new-password"
                  className="w-full rounded-xl border border-black/15 bg-[#fafafa] px-4 py-3 pr-16 text-sm outline-none transition focus:border-black focus:bg-white"
                />

                <button
                  type="button"
                  onClick={() =>
                    setShowPassword((previous) => !previous)
                  }
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-xs text-gray-500 hover:text-black"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>

              </div>

            </div>


            {/* =========================================
                TARGET ROLE
            ========================================= */}

            <div className="mb-4">

              <label
                htmlFor="role"
                className="mb-2 block text-sm font-medium"
              >
                Target role
              </label>

              <input
                id="role"
                type="text"
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                placeholder="e.g. Software Engineer"
                className="w-full rounded-xl border border-black/15 bg-[#fafafa] px-4 py-3 text-sm outline-none transition focus:border-black focus:bg-white"
              />

            </div>


            {/* =========================================
                SKILLS
            ========================================= */}

            <div className="mb-4">

              <label
                htmlFor="skills"
                className="mb-2 block text-sm font-medium"
              >
                Skills
              </label>

              <input
                id="skills"
                type="text"
                value={skills}
                onChange={(e) => setSkills(e.target.value)}
                placeholder="e.g. Python, React, SQL"
                className="w-full rounded-xl border border-black/15 bg-[#fafafa] px-4 py-3 text-sm outline-none transition focus:border-black focus:bg-white"
              />

              <p className="mt-1.5 text-xs text-gray-400">
                Separate skills with commas.
              </p>

            </div>


            {/* =========================================
                LOCATION
            ========================================= */}

            <div className="mb-5">

              <label
                htmlFor="location"
                className="mb-2 block text-sm font-medium"
              >
                Location
              </label>

              <input
                id="location"
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Chennai, India"
                autoComplete="address-level2"
                className="w-full rounded-xl border border-black/15 bg-[#fafafa] px-4 py-3 text-sm outline-none transition focus:border-black focus:bg-white"
              />

            </div>


            {/* =========================================
                ERROR
            ========================================= */}

            {error && (
              <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
                {error}
              </div>
            )}


            {/* =========================================
                CREATE ACCOUNT
            ========================================= */}

            <button
              type="button"
              onClick={handleSignup}
              disabled={loading}
              className="w-full rounded-xl bg-black py-3.5 text-sm font-medium text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading
                ? "Creating account..."
                : "Create candidate account"}
            </button>


            {/* =========================================
                DIVIDER
            ========================================= */}

            <div className="my-6 flex items-center gap-4">

              <div className="h-px flex-1 bg-black/10" />

              <span className="text-xs text-gray-400">
                OR
              </span>

              <div className="h-px flex-1 bg-black/10" />

            </div>


            {/* =========================================
                GOOGLE
            ========================================= */}

            <button
              type="button"
              className="flex w-full items-center justify-center gap-3 rounded-xl border border-black/15 bg-white py-3.5 text-sm font-medium transition hover:bg-gray-50"
            >

              <span className="font-bold">
                G
              </span>

              Continue with Google

            </button>


            {/* =========================================
                TERMS
            ========================================= */}

            <p className="mt-5 text-center text-xs text-gray-400">
              By creating an account, you agree to use Evidence responsibly.
            </p>

          </div>

        </div>

      </section>

    </main>
  );
}