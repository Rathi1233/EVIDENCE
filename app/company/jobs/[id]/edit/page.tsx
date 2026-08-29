"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Question = {
  id?: number;
  question_number: number;
  question: string;
  expected_answer: string;
  evaluation_criteria?: unknown;
};

type Job = {
  id: number;
  title: string;
  company_id: string;
};

export default function EditAssessmentPage() {
  const params = useParams();
  const router = useRouter();

  const jobId = Number(params.id);

  const [job, setJob] = useState<Job | null>(null);

  const [questions, setQuestions] = useState<Question[]>([
    {
      question_number: 1,
      question: "",
      expected_answer: "",
    },
    {
      question_number: 2,
      question: "",
      expected_answer: "",
    },
    {
      question_number: 3,
      question: "",
      expected_answer: "",
    },
  ]);

  const [companyName, setCompanyName] =
    useState("Company");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    if (!Number.isNaN(jobId)) {
      loadAssessment();
    }
  }, [jobId]);

  async function loadAssessment() {
    try {
      setLoading(true);
      setError("");
      setSuccess("");

      // --------------------------------------------
      // 1. GET LOGGED-IN USER
      // --------------------------------------------

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        router.push("/login");
        return;
      }

      // --------------------------------------------
      // 2. VERIFY COMPANY
      // --------------------------------------------

      const { data: profile, error: profileError } =
        await supabase
          .from("profiles")
          .select("role, company_name, full_name")
          .eq("id", user.id)
          .single();

      if (profileError || !profile) {
        setError("Company profile could not be found.");
        return;
      }

      if (profile.role !== "company") {
        router.push("/candidate");
        return;
      }

      setCompanyName(
        profile.company_name ||
          profile.full_name ||
          user.user_metadata?.company_name ||
          "Company"
      );

      // --------------------------------------------
      // 3. GET THIS COMPANY'S JOB
      // --------------------------------------------

      const { data: jobData, error: jobError } =
        await supabase
          .from("jobs")
          .select("id, title, company_id")
          .eq("id", jobId)
          .eq("company_id", user.id)
          .single();

      if (jobError || !jobData) {
        setError(
          "This job does not exist or does not belong to your company."
        );
        return;
      }

      setJob(jobData);

      // --------------------------------------------
      // 4. GET EXISTING QUESTIONS
      // --------------------------------------------

      const {
        data: questionData,
        error: questionError,
      } = await supabase
        .from("assessment_questions")
        .select(
          "id, question_number, question, expected_answer, evaluation_criteria"
        )
        .eq("job_id", jobId)
        .order("question_number", {
          ascending: true,
        });

      if (questionError) {
        console.error(
          "Question load error:",
          questionError
        );

        setError(questionError.message);
        return;
      }

      // --------------------------------------------
      // 5. CREATE 3 EMPTY SLOTS
      // --------------------------------------------

      const loadedQuestions: Question[] = [
        {
          question_number: 1,
          question: "",
          expected_answer: "",
        },
        {
          question_number: 2,
          question: "",
          expected_answer: "",
        },
        {
          question_number: 3,
          question: "",
          expected_answer: "",
        },
      ];

      // --------------------------------------------
      // 6. PUT EXISTING QUESTIONS INTO SLOTS
      // --------------------------------------------

      (questionData || []).forEach((item) => {
        if (
          item.question_number >= 1 &&
          item.question_number <= 3
        ) {
          loadedQuestions[item.question_number - 1] = {
            id: item.id,
            question_number: item.question_number,
            question: item.question || "",
            expected_answer:
              item.expected_answer || "",
            evaluation_criteria:
              item.evaluation_criteria || null,
          };
        }
      });

      setQuestions(loadedQuestions);
    } catch (err) {
      console.error(err);

      setError(
        "Something went wrong while loading the assessment."
      );
    } finally {
      setLoading(false);
    }
  }

  // --------------------------------------------
  // UPDATE QUESTION
  // --------------------------------------------

  function updateQuestion(
    index: number,
    field: "question" | "expected_answer",
    value: string
  ) {
    setQuestions((current) =>
      current.map((item, i) =>
        i === index
          ? {
              ...item,
              [field]: value,
            }
          : item
      )
    );
  }

  // --------------------------------------------
  // SAVE
  // --------------------------------------------

  async function handleSave() {
    setError("");
    setSuccess("");

    // --------------------------------------------
    // VALIDATION
    // --------------------------------------------

    const incomplete = questions.some(
      (item) =>
        !item.question.trim() ||
        !item.expected_answer.trim()
    );

    if (incomplete) {
      setError(
        "All 3 questions and all 3 expected answers are required."
      );
      return;
    }

    if (!job) {
      setError("Job information is missing.");
      return;
    }

    setSaving(true);

    try {
      // --------------------------------------------
      // 1. GET CURRENT USER
      // --------------------------------------------

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        router.push("/login");
        return;
      }

      // --------------------------------------------
      // 2. VERIFY COMPANY OWNS JOB
      // --------------------------------------------

      const {
        data: ownedJob,
        error: ownedJobError,
      } = await supabase
        .from("jobs")
        .select("id")
        .eq("id", job.id)
        .eq("company_id", user.id)
        .single();

      if (ownedJobError || !ownedJob) {
        setError(
          "You are not authorized to modify this job."
        );
        return;
      }

      // --------------------------------------------
      // 3. SAVE EACH OF THE 3 QUESTIONS
      //
      // IMPORTANT:
      // We DO NOT delete existing questions.
      // This preserves question IDs and therefore
      // preserves existing candidate answers.
      // --------------------------------------------

      for (let index = 0; index < questions.length; index++) {
        const item = questions[index];

        const row = {
          job_id: job.id,
          question_number: index + 1,
          question: item.question.trim(),
          expected_answer:
            item.expected_answer.trim(),

          // Existing AI criteria become stale when
          // the expected answer is edited.
          evaluation_criteria: null,
        };

        if (item.id) {
          // ----------------------------------------
          // UPDATE EXISTING QUESTION
          // ----------------------------------------

          const { error: updateError } =
            await supabase
              .from("assessment_questions")
              .update(row)
              .eq("id", item.id)
              .eq("job_id", job.id);

          if (updateError) {
            console.error(
              "Question update error:",
              updateError
            );

            setError(updateError.message);
            return;
          }
        } else {
          // ----------------------------------------
          // INSERT NEW QUESTION
          // ----------------------------------------

          const { data: insertedQuestion, error: insertError } =
            await supabase
              .from("assessment_questions")
              .insert(row)
              .select(
                "id, question_number, question, expected_answer, evaluation_criteria"
              )
              .single();

          if (insertError) {
            console.error(
              "Question insert error:",
              insertError
            );

            setError(insertError.message);
            return;
          }

          // Keep newly created ID in state
          if (insertedQuestion) {
            setQuestions((current) =>
              current.map((question, i) =>
                i === index
                  ? {
                      ...question,
                      id: insertedQuestion.id,
                    }
                  : question
              )
            );
          }
        }
      }

      // --------------------------------------------
      // 4. SUCCESS
      // --------------------------------------------

      setSuccess(
        "Assessment saved successfully."
      );

      // Return to the job page
      setTimeout(() => {
        router.push(`/company/jobs/${job.id}`);
        router.refresh();
      }, 800);
    } catch (err) {
      console.error(err);

      setError(
        "Something went wrong while saving the assessment."
      );
    } finally {
      setSaving(false);
    }
  }

  // --------------------------------------------
  // LOADING
  // --------------------------------------------

  if (loading) {
    return (
      <main className="min-h-screen bg-[#f8f8f5] text-[#111111]">

        <div className="flex min-h-screen items-center justify-center">

          <p className="text-sm text-gray-500">
            Loading assessment...
          </p>

        </div>

      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f8f8f5] text-[#111111]">

      {/* NAVBAR */}

      <header className="border-b border-black/10 bg-[#f8f8f5]">

        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">

          <Link
            href="/company"
            className="text-lg font-semibold tracking-[0.25em]"
          >
            EVIDENCE
          </Link>

          <nav className="hidden items-center gap-8 text-sm md:flex">

            <Link
              href="/company"
              className="text-gray-600 hover:text-black"
            >
              Dashboard
            </Link>

            <Link
              href="/company/jobs"
              className="font-medium text-black"
            >
              Jobs
            </Link>

            <Link
              href="/company/candidates"
              className="text-gray-600 hover:text-black"
            >
              Candidates
            </Link>

            <Link
              href="/company/evidence"
              className="text-gray-600 hover:text-black"
            >
              Evidence
            </Link>

          </nav>

          <Link
            href="/company/profile"
            className="rounded-full border border-black/15 bg-white px-5 py-2.5 text-sm"
          >
            {companyName}
          </Link>

        </div>

      </header>


      {/* CONTENT */}

      <section className="mx-auto max-w-4xl px-6 py-12 md:py-14">

        {/* BACK */}

        <Link
          href={`/company/jobs/${jobId}`}
          className="text-sm text-[#607a9b] underline underline-offset-4"
        >
          ← Back to job
        </Link>


        {/* HEADER */}

        <div className="mt-8">

          <p className="text-xs uppercase tracking-[0.3em] text-[#607a9b]">
            Assessment
          </p>

          <h1 className="mt-3 font-serif text-5xl">
            Edit assessment.
          </h1>

          {job && (
            <p className="mt-3 text-lg text-[#607a9b]">
              {job.title}
            </p>
          )}

          <p className="mt-3 max-w-2xl text-sm leading-6 text-gray-500">
            Define exactly three questions and provide an
            expected strong answer for each. Candidates will
            not see the expected answers. Evidence will use
            them to build the evaluation criteria.
          </p>

        </div>


        {/* FORM */}

        <div className="mt-8 rounded-3xl border border-black/10 bg-white p-7 md:p-9">

          {questions.map((item, index) => (

            <div
              key={item.id ?? index}
              className="mb-7 rounded-2xl border border-black/10 bg-[#fafafa] p-6 last:mb-0"
            >

              {/* QUESTION HEADER */}

              <div className="mb-5 flex items-center justify-between">

                <p className="text-sm font-semibold">
                  Question {index + 1}
                </p>

                <span className="rounded-full bg-white px-3 py-1 text-xs text-gray-500">
                  Required
                </span>

              </div>


              {/* QUESTION */}

              <div>

                <label className="mb-2 block text-xs uppercase tracking-wide text-gray-400">
                  Assessment question
                </label>

                <textarea
                  value={item.question}
                  onChange={(e) =>
                    updateQuestion(
                      index,
                      "question",
                      e.target.value
                    )
                  }
                  placeholder={
                    index === 0
                      ? "e.g. How would you design a scalable REST API for a high-traffic application?"
                      : index === 1
                      ? "e.g. A database query is slow in production. How would you investigate and optimize it?"
                      : "e.g. How would you handle concurrent requests that update the same database record?"
                  }
                  rows={5}
                  className="w-full resize-none rounded-xl border border-black/15 bg-white px-4 py-3 text-sm leading-6 outline-none focus:border-black"
                />

              </div>


              {/* EXPECTED ANSWER */}

              <div className="mt-5">

                <label className="mb-2 block text-xs uppercase tracking-wide text-gray-400">
                  Expected answer
                </label>

                <textarea
                  value={item.expected_answer}
                  onChange={(e) =>
                    updateQuestion(
                      index,
                      "expected_answer",
                      e.target.value
                    )
                  }
                  placeholder={
                    "Describe what a strong answer should demonstrate. Include important concepts, reasoning, trade-offs, or approaches you expect.\n\nExample:\nA strong answer should discuss stateless services, horizontal scaling, load balancing, caching, rate limiting, database optimization, security, and monitoring."
                  }
                  rows={8}
                  className="w-full resize-none rounded-xl border border-black/15 bg-white px-4 py-3 text-sm leading-6 outline-none focus:border-black"
                />

                <p className="mt-2 text-xs leading-5 text-gray-400">
                  This is the company's reference answer.
                  Candidates will never see it. Evidence will
                  use it to understand what a strong response
                  should demonstrate.
                </p>

              </div>

            </div>

          ))}


          {/* ERROR */}

          {error && (
            <div className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-600">
              {error}
            </div>
          )}


          {/* SUCCESS */}

          {success && (
            <div className="mt-6 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm leading-6 text-green-700">
              {success}
            </div>
          )}


          {/* SAVE */}

          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="mt-7 w-full rounded-xl bg-black py-4 text-sm font-medium text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving
              ? "Saving assessment..."
              : "Save 3-question assessment"}
          </button>

        </div>


        {/* INFO */}

        <div className="mt-6 rounded-2xl border border-black/10 bg-white px-6 py-5">

          <p className="text-sm font-medium">
            How this works
          </p>

          <p className="mt-2 text-sm leading-6 text-gray-500">
            These three questions are specific to{" "}
            {job?.title || "this job"}. The expected answers
            are private to the hiring company. Evidence will
            later analyze them and generate evaluation criteria
            automatically.
          </p>

        </div>

      </section>

    </main>
  );
}