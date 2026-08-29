import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#f7f7f2] text-[#101116]">

      {/* =========================================================
          NAVBAR
      ========================================================= */}

      <header className="sticky top-0 z-50 border-b border-[#deded6] bg-[#f7f7f2]/95 backdrop-blur">
        <div className="container-evidence flex h-18 items-center justify-between">

          <Link
            href="/"
            className="text-lg font-bold tracking-[0.18em]"
          >
            EVIDENCE
          </Link>

          <nav className="hidden items-center gap-8 text-sm text-[#73757d] md:flex">
            <a
              href="#how-it-works"
              className="transition hover:text-black"
            >
              How it works
            </a>

            <a
              href="#for-candidates"
              className="transition hover:text-black"
            >
              Candidates
            </a>

            <a
              href="#for-recruiters"
              className="transition hover:text-black"
            >
              Recruiters
            </a>
          </nav>

          <div className="flex items-center gap-3">

            <Link
              href="/login"
              className="px-5 py-2.5 text-sm font-medium text-gray-700 transition hover:text-black"
            >
              Log in
            </Link>

            <Link
              href="/signup"
              className="rounded-full bg-black px-5 py-2.5 text-sm font-medium text-white transition hover:scale-[1.02] hover:bg-gray-800"
            >
              Sign up
            </Link>

          </div>

        </div>
      </header>


      {/* =========================================================
          HERO
      ========================================================= */}

      <section className="relative">

        <div className="evidence-grid absolute inset-0 opacity-40" />

        <div className="container-evidence relative grid min-h-[calc(100vh-72px)] items-center gap-16 py-20 lg:grid-cols-[1.05fr_0.95fr]">

          {/* LEFT */}

          <div className="animate-fade-up">

            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-[#d8d8cf] bg-white px-4 py-2 text-xs font-medium tracking-wide">
              <span className="h-2 w-2 rounded-full bg-[#c7ff4d]" />
              AI hiring, with receipts.
            </div>

            <h1 className="max-w-4xl text-balance text-5xl font-semibold leading-[0.98] tracking-[-0.045em] sm:text-6xl lg:text-8xl">
              Every score
              <br />
              comes with
              <span className="relative ml-3 inline-block">
                proof.
                <span className="absolute -bottom-1 left-0 -z-10 h-5 w-full -rotate-1 bg-[#c7ff4d]" />
              </span>
            </h1>

            <p className="mt-8 max-w-xl text-lg leading-8 text-[#73757d] sm:text-xl">
              Turn job-specific candidate answers into evidence-backed
              hiring signals — not another black-box AI score.
            </p>

            <div className="mt-10 flex flex-col gap-3 sm:flex-row">

              <Link
                href="/candidate/jobs"
                className="rounded-full bg-[#101116] px-7 py-4 text-center text-sm font-semibold text-white transition hover:-translate-y-0.5 hover:bg-[#25262b]"
              >
                Explore jobs →
              </Link>

              <Link
                href="/signup/company"
                className="rounded-full border border-[#cfcfc7] bg-white px-7 py-4 text-center text-sm font-semibold transition hover:-translate-y-0.5 hover:border-[#101116]"
              >
                I'm hiring
              </Link>

            </div>

            <div className="mt-10 flex flex-wrap gap-x-6 gap-y-3 text-xs text-[#73757d]">
              <span>✓ Job-specific assessments</span>
              <span>✓ Evidence-linked scoring</span>
              <span>✓ Inspectable AI evaluation</span>
            </div>

          </div>


          {/* =====================================================
              RIGHT — LIVE-STYLE EVIDENCE PREVIEW
          ===================================================== */}

          <div className="relative animate-fade-up lg:pl-8">

            <div className="ai-gradient relative overflow-hidden rounded-[28px] p-4 shadow-2xl sm:p-6">

              <div className="absolute -right-20 -top-20 h-56 w-56 rounded-full bg-[#7657ff]/30 blur-3xl" />

              <div className="absolute -bottom-20 -left-20 h-56 w-56 rounded-full bg-[#c7ff4d]/20 blur-3xl" />

              <div className="relative rounded-[20px] bg-white p-5 sm:p-7">

                {/* HEADER */}

                <div className="flex items-start justify-between border-b border-[#deded6] pb-5">

                  <div>
                    <p className="text-xs font-medium uppercase tracking-[0.18em] text-[#73757d]">
                      Candidate evidence
                    </p>

                    <h2 className="mt-1 text-xl font-semibold">
                      Frontend Developer
                    </h2>
                  </div>

                  <div className="text-right">

                    <p className="text-xs text-[#73757d]">
                      Assessment
                    </p>

                    <p className="text-2xl font-semibold">
                      8.7
                      <span className="text-sm text-[#73757d]">
                        {" "} / 10
                      </span>
                    </p>

                  </div>

                </div>


                {/* QUESTION SCORE */}

                <div className="py-6">

                  <div className="mb-3 flex items-center justify-between text-sm">

                    <span className="font-medium">
                      React architecture
                    </span>

                    <span className="font-semibold">
                      9 / 10
                    </span>

                  </div>

                  <div className="h-2 overflow-hidden rounded-full bg-[#ecece6]">
                    <div className="h-full w-[90%] rounded-full bg-[#c7ff4d]" />
                  </div>

                </div>


                {/* EVIDENCE */}

                <div className="rounded-2xl border border-[#deded6] bg-[#f7f7f2] p-5">

                  <div className="flex items-center justify-between">

                    <span className="text-xs font-medium uppercase tracking-[0.16em] text-[#73757d]">
                      Evidence
                    </span>

                    <span className="rounded-full bg-[#c7ff4d] px-3 py-1 text-xs font-semibold">
                      Strong
                    </span>

                  </div>

                  <p className="mt-4 font-mono text-sm leading-6 text-[#34363d]">
                    "I would first identify reusable UI patterns,
                    define clear component APIs, and separate
                    presentation from business logic..."
                  </p>

                  <div className="mt-5 border-t border-[#deded6] pt-4">

                    <p className="text-xs uppercase tracking-[0.16em] text-[#73757d]">
                      Evaluation criteria
                    </p>

                    <p className="mt-2 text-sm font-medium">
                      Reusability, component architecture,
                      maintainability and separation of concerns.
                    </p>

                  </div>

                </div>


                {/* TRACE */}

                <div className="mt-5 flex items-center gap-3 text-xs text-[#73757d]">

                  <span className="h-2 w-2 rounded-full bg-[#c7ff4d]" />

                  <span>
                    Score → Criteria → Answer
                  </span>

                  <span className="ml-auto font-medium text-[#101116]">
                    Inspect evidence →
                  </span>

                </div>

              </div>
            </div>
          </div>

        </div>

      </section>


      {/* =========================================================
          HOW IT WORKS
      ========================================================= */}

      <section
        id="how-it-works"
        className="border-t border-[#deded6] bg-white"
      >

        <div className="container-evidence py-24">

          <div className="max-w-3xl">

            <p className="text-xs font-medium uppercase tracking-[0.2em] text-[#73757d]">
              The difference
            </p>

            <h2 className="mt-4 text-4xl font-semibold tracking-[-0.035em] sm:text-5xl">
              A resume tells you what someone claims.
              <br />
              Evidence shows what they can do.
            </h2>

            <p className="mt-6 max-w-2xl text-lg leading-8 text-[#73757d]">
              Evidence connects a candidate's actual response to the
              evaluation criteria used to judge it — so recruiters can
              inspect the reasoning behind every hiring signal.
            </p>

          </div>


          <div className="mt-16 grid gap-px overflow-hidden rounded-3xl border border-[#deded6] bg-[#deded6] md:grid-cols-3">

            {[
              {
                number: "01",
                title: "Candidate claims",
                text: "A resume contains assertions about skills, experience and technologies.",
              },
              {
                number: "02",
                title: "Assessment creates evidence",
                text: "A short, job-specific assessment produces real answers to real problems.",
              },
              {
                number: "03",
                title: "Every score is inspectable",
                text: "Recruiters can see the answer, evaluation criteria, strengths, gaps and why the score follows.",
              },
            ].map((item) => (

              <div
                key={item.number}
                className="bg-white p-8 sm:p-10"
              >

                <span className="text-xs font-medium tracking-[0.2em] text-[#73757d]">
                  {item.number}
                </span>

                <h3 className="mt-12 text-2xl font-semibold">
                  {item.title}
                </h3>

                <p className="mt-4 leading-7 text-[#73757d]">
                  {item.text}
                </p>

              </div>

            ))}

          </div>

        </div>

      </section>


      {/* =========================================================
          CANDIDATES
      ========================================================= */}

      <section
        id="for-candidates"
        className="border-t border-[#deded6] bg-[#f7f7f2]"
      >

        <div className="container-evidence py-24">

          <div className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">

            <div>

              <p className="text-xs font-medium uppercase tracking-[0.2em] text-[#73757d]">
                For candidates
              </p>

              <h2 className="mt-4 text-4xl font-semibold tracking-[-0.035em] sm:text-5xl">
                Show what you can actually do.
              </h2>

              <p className="mt-6 max-w-xl text-lg leading-8 text-[#73757d]">
                Your profile says what you know. Evidence shows how you
                reason. Complete short assessments created specifically
                for the roles you apply to.
              </p>

              <Link
                href="/signup/candidate"
                className="mt-8 inline-flex rounded-full bg-black px-7 py-4 text-sm font-semibold text-white transition hover:-translate-y-0.5 hover:bg-[#25262b]"
              >
                Create candidate account →
              </Link>

            </div>


            <div className="grid gap-4 sm:grid-cols-2">

              <FeatureCard
                title="Job-specific"
                text="Answer questions built around the actual role, not a generic test."
              />

              <FeatureCard
                title="One assessment"
                text="Your submitted answers become part of your evidence profile."
              />

              <FeatureCard
                title="Transparent"
                text="See the evidence connected to your completed assessments."
              />

              <FeatureCard
                title="More than a resume"
                text="Demonstrate reasoning, decisions and practical understanding."
              />

            </div>

          </div>

        </div>

      </section>


      {/* =========================================================
          RECRUITERS
      ========================================================= */}

      <section
        id="for-recruiters"
        className="border-t border-[#deded6] bg-white"
      >

        <div className="container-evidence py-24">

          <div className="grid gap-12 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">

            <div className="order-2 lg:order-1">

              <div className="rounded-[28px] border border-[#deded6] bg-[#f7f7f2] p-6 sm:p-8">

                <div className="flex items-center justify-between border-b border-[#deded6] pb-5">

                  <div>
                    <p className="text-xs uppercase tracking-[0.18em] text-[#73757d]">
                      Hiring evidence
                    </p>

                    <p className="mt-1 text-xl font-semibold">
                      Candidate evaluation
                    </p>
                  </div>

                  <span className="rounded-full bg-[#c7ff4d] px-3 py-1 text-xs font-semibold">
                    Strong
                  </span>

                </div>

                <div className="py-6">

                  <div className="flex items-end justify-between">

                    <div>

                      <p className="text-sm text-[#73757d]">
                        Overall evidence score
                      </p>

                      <p className="mt-1 text-5xl font-semibold">
                        8.7
                        <span className="text-lg text-[#73757d]">
                          {" "} / 10
                        </span>
                      </p>

                    </div>

                    <span className="text-sm text-[#73757d]">
                      3 questions evaluated
                    </span>

                  </div>

                </div>

                <div className="space-y-3">

                  <EvidenceRow
                    label="Technical understanding"
                    score="9.0"
                  />

                  <EvidenceRow
                    label="Reasoning quality"
                    score="8.5"
                  />

                  <EvidenceRow
                    label="Practical depth"
                    score="8.6"
                  />

                </div>

              </div>

            </div>


            <div className="order-1 lg:order-2">

              <p className="text-xs font-medium uppercase tracking-[0.2em] text-[#73757d]">
                For recruiters
              </p>

              <h2 className="mt-4 text-4xl font-semibold tracking-[-0.035em] sm:text-5xl">
                Don't just rank candidates.
                <br />
                <span className="italic">
                  See why.
                </span>
              </h2>

              <p className="mt-6 max-w-xl text-lg leading-8 text-[#73757d]">
                Define what a strong answer should demonstrate. Candidates
                respond to three role-specific questions. Gemini evaluates
                the response, and your team can inspect the evidence behind
                the score.
              </p>

              <Link
                href="/signup/company"
                className="mt-8 inline-flex rounded-full bg-black px-7 py-4 text-sm font-semibold text-white transition hover:-translate-y-0.5 hover:bg-[#25262b]"
              >
                Start hiring →
              </Link>

            </div>

          </div>

        </div>

      </section>


      {/* =========================================================
          FINAL CTA
      ========================================================= */}

      <section className="bg-[#101116] text-white">

        <div className="container-evidence flex flex-col gap-10 py-20 sm:py-28 lg:flex-row lg:items-end lg:justify-between">

          <div>

            <p className="text-xs font-medium uppercase tracking-[0.2em] text-[#c7ff4d]">
              Hiring intelligence
            </p>

            <h2 className="mt-5 max-w-3xl text-4xl font-semibold tracking-[-0.035em] sm:text-6xl">
              Don't trust the score.
              <br />
              Inspect the evidence.
            </h2>

            <p className="mt-5 max-w-xl text-lg leading-7 text-white/50">
              Move from resume claims to job-specific evidence and
              inspectable AI evaluation.
            </p>

          </div>

          <Link
            href="/signup/company"
            className="w-full rounded-full bg-[#c7ff4d] px-7 py-4 text-center text-sm font-bold text-[#101116] transition hover:-translate-y-1 sm:w-auto"
          >
            Start with evidence →
          </Link>

        </div>

      </section>


      {/* =========================================================
          FOOTER
      ========================================================= */}

      <footer className="bg-[#101116] px-4 pb-8 text-white">

        <div className="container-evidence flex flex-col gap-4 border-t border-white/10 pt-8 text-sm text-white/50 sm:flex-row sm:items-center sm:justify-between">

          <span className="font-semibold tracking-[0.15em] text-white">
            EVIDENCE
          </span>

          <div className="flex flex-wrap gap-5">

            <a
              href="#how-it-works"
              className="hover:text-white"
            >
              How it works
            </a>

            <a
              href="#for-candidates"
              className="hover:text-white"
            >
              Candidates
            </a>

            <a
              href="#for-recruiters"
              className="hover:text-white"
            >
              Recruiters
            </a>

            <Link
              href="/login"
              className="hover:text-white"
            >
              Log in
            </Link>

          </div>

        </div>

        <div className="container-evidence pt-5 text-xs text-white/30">
          Hiring decisions with receipts.
        </div>

      </footer>

    </main>
  );
}


/* =============================================================
   SMALL COMPONENTS
   ============================================================= */

function FeatureCard({
  title,
  text,
}: {
  title: string;
  text: string;
}) {
  return (
    <div className="rounded-3xl border border-[#deded6] bg-white p-7">

      <h3 className="text-xl font-semibold">
        {title}
      </h3>

      <p className="mt-3 leading-7 text-[#73757d]">
        {text}
      </p>

    </div>
  );
}


function EvidenceRow({
  label,
  score,
}: {
  label: string;
  score: string;
}) {
  return (
    <div className="rounded-2xl border border-[#deded6] bg-white px-5 py-4">

      <div className="mb-3 flex items-center justify-between">

        <span className="text-sm font-medium">
          {label}
        </span>

        <span className="text-sm font-semibold">
          {score} / 10
        </span>

      </div>

      <div className="h-2 overflow-hidden rounded-full bg-[#ecece6]">

        <div
          className="h-full rounded-full bg-[#c7ff4d]"
          style={{
            width: `${Number(score) * 10}%`,
          }}
        />

      </div>

    </div>
  );
}