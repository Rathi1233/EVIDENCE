"use client";

import Link from "next/link";
import { useState } from "react";
import { supabase } from "@/lib/supabase";

export default function CompanySignupPage() {
  const [showPassword, setShowPassword] = useState(false);

  const [companyName, setCompanyName] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [companySize, setCompanySize] = useState("");

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  async function handleSignup(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setErrorMessage("");
    setSuccessMessage("");

    // Validate fields
    if (
      !companyName.trim() ||
      !name.trim() ||
      !email.trim() ||
      !password ||
      !companySize
    ) {
      setErrorMessage("Please fill in all fields.");
      return;
    }

    // Validate password
    if (password.length < 6) {
      setErrorMessage("Password must be at least 6 characters.");
      return;
    }

    setLoading(true);

    try {
      /*
       * CREATE SUPABASE AUTH ACCOUNT
       *
       * The database trigger will automatically create
       * the corresponding row in public.profiles.
       *
       * DO NOT manually insert into profiles here.
       */
      const {
        data: authData,
        error: signupError,
      } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: name.trim(),
            company_name: companyName.trim(),
            company_size: companySize,
            role: "company",
          },
        },
      });

      // Auth signup failed
      if (signupError) {
        console.error("Signup error:", signupError);

        setErrorMessage(signupError.message);
        return;
      }

      // No user returned
      if (!authData.user) {
        setErrorMessage("Account could not be created.");
        return;
      }

      /*
       * IMPORTANT:
       *
       * We do NOT do:
       *
       * supabase.from("profiles").insert(...)
       *
       * because the database trigger handles profile creation.
       */

      /*
       * If email confirmation is enabled in Supabase,
       * there will be no active session immediately.
       */
      if (!authData.session) {
        setSuccessMessage(
          "Company account created! Please check your email and confirm your account before logging in."
        );

        return;
      }

      /*
       * If email confirmation is disabled,
       * go directly to the company dashboard.
       */
      window.location.href = "/company";
    } catch (error) {
      console.error("Unexpected signup error:", error);

      setErrorMessage(
        "Something went wrong while creating your account. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#f8f8f5] text-[#111111]">

      {/* HEADER */}
      <header className="flex h-[78px] items-center justify-between border-b border-black/10 px-6 md:px-12">

        <Link
          href="/"
          className="text-lg font-semibold tracking-[0.28em]"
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

      {/* PAGE */}
      <section className="flex min-h-[calc(100vh-78px)] items-start justify-center px-5 py-10 md:py-14">

        <div className="w-full max-w-[520px]">

          {/* HEADING */}
          <div className="mb-7 text-center">

            <p className="mb-3 text-xs uppercase tracking-[0.28em] text-[#71809b]">
              Recruiter / Company
            </p>

            <h1 className="font-serif text-4xl leading-tight md:text-5xl">
              Create your
              <br />
              <span className="italic">
                company account.
              </span>
            </h1>

            <p className="mt-3 text-sm text-gray-500">
              Start hiring with evidence.
            </p>

          </div>

          {/* FORM CARD */}
          <form
            onSubmit={handleSignup}
            className="rounded-[24px] border border-black/10 bg-white p-6 shadow-[0_18px_50px_rgba(0,0,0,0.05)] md:p-8"
          >

            {/* COMPANY NAME */}
            <div className="mb-5">

              <label
                htmlFor="company"
                className="mb-2 block text-sm font-medium"
              >
                Company name
              </label>

              <input
                id="company"
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="e.g. NovaTech"
                autoComplete="organization"
                disabled={loading}
                className="h-12 w-full rounded-xl border border-black/15 bg-[#fafafa] px-4 text-sm outline-none transition placeholder:text-gray-400 focus:border-black focus:bg-white disabled:cursor-not-allowed disabled:opacity-60"
              />

            </div>

            {/* YOUR NAME */}
            <div className="mb-5">

              <label
                htmlFor="name"
                className="mb-2 block text-sm font-medium"
              >
                Your name
              </label>

              <input
                id="name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Owner / recruiter / hiring manager"
                autoComplete="name"
                disabled={loading}
                className="h-12 w-full rounded-xl border border-black/15 bg-[#fafafa] px-4 text-sm outline-none transition placeholder:text-gray-400 focus:border-black focus:bg-white disabled:cursor-not-allowed disabled:opacity-60"
              />

            </div>

            {/* WORK EMAIL */}
            <div className="mb-5">

              <label
                htmlFor="email"
                className="mb-2 block text-sm font-medium"
              >
                Work email
              </label>

              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                autoComplete="email"
                disabled={loading}
                className="h-12 w-full rounded-xl border border-black/15 bg-[#fafafa] px-4 text-sm outline-none transition placeholder:text-gray-400 focus:border-black focus:bg-white disabled:cursor-not-allowed disabled:opacity-60"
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
                  placeholder="Create a password"
                  autoComplete="new-password"
                  disabled={loading}
                  className="h-12 w-full rounded-xl border border-black/15 bg-[#fafafa] px-4 pr-16 text-sm outline-none transition placeholder:text-gray-400 focus:border-black focus:bg-white disabled:cursor-not-allowed disabled:opacity-60"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  disabled={loading}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-xs text-gray-500 hover:text-black disabled:cursor-not-allowed"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>

              </div>

            </div>

            {/* COMPANY SIZE */}
            <div className="mb-6">

              <label
                htmlFor="size"
                className="mb-2 block text-sm font-medium"
              >
                Company size
              </label>

              <select
                id="size"
                value={companySize}
                onChange={(e) => setCompanySize(e.target.value)}
                disabled={loading}
                className="h-12 w-full rounded-xl border border-black/15 bg-[#fafafa] px-4 text-sm text-gray-700 outline-none focus:border-black focus:bg-white disabled:cursor-not-allowed disabled:opacity-60"
              >

                <option value="">
                  Select company size
                </option>

                <option value="1-10">
                  1–10 employees
                </option>

                <option value="11-50">
                  11–50 employees
                </option>

                <option value="51-200">
                  51–200 employees
                </option>

                <option value="201-500">
                  201–500 employees
                </option>

                <option value="500+">
                  500+ employees
                </option>

              </select>

            </div>

            {/* ERROR */}
            {errorMessage && (
              <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
                {errorMessage}
              </div>
            )}

            {/* SUCCESS */}
            {successMessage && (
              <div className="mb-5 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm leading-5 text-green-700">
                {successMessage}
              </div>
            )}

            {/* CREATE ACCOUNT */}
            <button
              type="submit"
              disabled={loading}
              className="flex h-12 w-full items-center justify-center rounded-xl bg-[#111111] text-sm font-medium text-white transition hover:bg-[#292929] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading
                ? "Creating company account..."
                : "Create company account"}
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
              disabled={loading}
              className="flex h-12 w-full items-center justify-center gap-3 rounded-xl border border-black/15 bg-white text-sm font-medium transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <span className="text-base font-bold">
                G
              </span>

              Continue with Google
            </button>

            {/* TERMS */}
            <p className="mt-5 text-center text-xs text-gray-400">
              By creating an account, you agree to our terms.
            </p>

          </form>

        </div>

      </section>

    </main>
  );
}