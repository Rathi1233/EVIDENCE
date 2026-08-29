"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

export default function SignupPage() {
  const router = useRouter();

  return (
    <main className="min-h-screen bg-[#f7f7f3] text-[#111116]">

      {/* NAVBAR */}
      <header className="border-b border-black/10">
        <div className="mx-auto flex h-[70px] max-w-[1400px] items-center justify-between px-6 md:px-10">

          <Link
            href="/"
            className="text-lg font-bold tracking-[0.25em]"
          >
            EVIDENCE
          </Link>

          <p className="text-sm text-gray-500">
            Already have an account?{" "}
            <Link
              href="/login"
              className="font-semibold text-black underline underline-offset-4"
            >
              Log in
            </Link>
          </p>

        </div>
      </header>


      {/* CONTENT */}

      <section className="flex min-h-[calc(100vh-70px)] items-center justify-center px-6 py-12">

        <div className="w-full max-w-[900px]">

          {/* HEADING */}

          <div className="mb-12 text-center">

            <p className="mb-4 text-[10px] uppercase tracking-[0.3em] text-gray-500">
              Join Evidence
            </p>

            <h1 className="font-serif text-5xl tracking-[-0.04em] md:text-6xl">
              How will you use
              <br />
              <span className="italic">Evidence?</span>
            </h1>

          </div>


          {/* ROLE CARDS */}

          <div className="grid gap-5 md:grid-cols-2">

            {/* CANDIDATE */}

            <button
              type="button"
              onClick={() => router.push("/signup/candidate")}
              className="group rounded-[26px] border border-black/10 bg-white p-8 text-left shadow-[0_15px_45px_rgba(0,0,0,0.04)] transition duration-200 hover:-translate-y-1 hover:border-black/20 hover:shadow-[0_20px_55px_rgba(0,0,0,0.08)] md:p-10"
            >

              <div className="mb-12 flex items-center justify-between">

                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#111116] text-lg text-white">
                  C
                </div>

                <span className="text-xl transition-transform group-hover:translate-x-1">
                  →
                </span>

              </div>


              <p className="mb-2 text-[10px] uppercase tracking-[0.25em] text-gray-500">
                For professionals
              </p>

              <h2 className="font-serif text-3xl">
                I'm a candidate
              </h2>

              <p className="mt-4 max-w-sm text-sm leading-6 text-gray-500">
                Discover opportunities, prove your skills,
                build your professional profile and apply
                with evidence.
              </p>

              <div className="mt-8 border-t border-black/10 pt-5">

                <span className="text-sm font-semibold">
                  Create candidate account →
                </span>

              </div>

            </button>


            {/* COMPANY */}

            <button
              type="button"
              onClick={() => router.push("/signup/company")}
              className="group rounded-[26px] border border-black/10 bg-[#111116] p-8 text-left text-white shadow-[0_15px_45px_rgba(0,0,0,0.08)] transition duration-200 hover:-translate-y-1 hover:shadow-[0_20px_55px_rgba(0,0,0,0.15)] md:p-10"
            >

              <div className="mb-12 flex items-center justify-between">

                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#baff28] text-lg font-bold text-black">
                  R
                </div>

                <span className="text-xl text-white transition-transform group-hover:translate-x-1">
                  →
                </span>

              </div>


              <p className="mb-2 text-[10px] uppercase tracking-[0.25em] text-white/50">
                For companies
              </p>

              <h2 className="font-serif text-3xl">
                I'm hiring
              </h2>

              <p className="mt-4 max-w-sm text-sm leading-6 text-white/50">
                Post opportunities, evaluate candidates
                and make hiring decisions using
                inspectable evidence.
              </p>

              <div className="mt-8 border-t border-white/10 pt-5">

                <span className="text-sm font-semibold">
                  Create company account →
                </span>

              </div>

            </button>

          </div>


          {/* FOOTER */}

          <p className="mt-8 text-center text-xs text-gray-400">
            You can switch between professional and hiring
            activities later.
          </p>

        </div>

      </section>

    </main>
  );
}