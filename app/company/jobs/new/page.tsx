"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { supabase } from "@/lib/supabase";

type Question = {
  question: string;
  rubric: string;
};

export default function NewJobPage() {
  const router = useRouter();

  // Job fields
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [workType, setWorkType] = useState("");
  const [experience, setExperience] = useState("");
  const [skills, setSkills] = useState("");
  const [salary, setSalary] = useState("");

  // Exactly 3 assessment questions
  const [questions, setQuestions] = useState<Question[]>([
    {
      question: "",
      rubric: "",
    },
    {
      question: "",
      rubric: "",
    },
    {
      question: "",
      rubric: "",
    },
  ]);

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function updateQuestion(
    index: number,
    field: "question" | "rubric",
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

  async function handleCreateJob() {
    setError("");

    // ---------------------------------------------
    // BASIC VALIDATION
    // ---------------------------------------------

    if (
      !title.trim() ||
      !description.trim() ||
      !location.trim() ||
      !workType ||
      !experience.trim() ||
      !skills.trim()
    ) {
      setError("Please fill in all required job fields.");
      return;
    }

    // ---------------------------------------------
    // ASSESSMENT VALIDATION
    // ---------------------------------------------

    const incompleteQuestion = questions.some(
      (item) =>
        !item.question.trim() ||
        !item.rubric.trim()
    );

    if (incompleteQuestion) {
      setError(
        "Please provide all 3 assessment questions and all 3 rubrics."
      );
      return;
    }

    setLoading(true);

    try {
      // ---------------------------------------------
      // 1. GET LOGGED-IN USER
      // ---------------------------------------------

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        router.push("/login");
        return;
      }

      // ---------------------------------------------
      // 2. VERIFY COMPANY ROLE
      // ---------------------------------------------

      const { data: profile, error: profileError } =
        await supabase
          .from("profiles")
          .select("role, company_name")
          .eq("id", user.id)
          .single();

      if (profileError || !profile) {
        setError("Company profile could not be found.");
        return;
      }

      if (profile.role !== "company") {
        setError("Only company accounts can post jobs.");
        return;
      }

      // ---------------------------------------------
      // 3. CONVERT SKILLS INTO ARRAY
      // ---------------------------------------------

      const skillList = skills
        .split(",")
        .map((skill) => skill.trim())
        .filter(Boolean);

      // ---------------------------------------------
      // 4. CREATE JOB
      // ---------------------------------------------

      const { data: newJob, error: jobError } =
        await supabase
          .from("jobs")
          .insert({
            company_id: user.id,
            title: title.trim(),
            description: description.trim(),
            location: location.trim(),
            work_type: workType,
            experience: experience.trim(),
            skills: skillList,
            salary: salary.trim() || null,
            status: "active",
          })
          .select("id")
          .single();

      if (jobError || !newJob) {
        console.error("Job creation error:", jobError);

        setError(
          jobError?.message ||
            "Job could not be created."
        );

        return;
      }

      // ---------------------------------------------
      // 5. CREATE EXACTLY 3 QUESTIONS
      // ---------------------------------------------

      const questionRows = questions.map(
        (item, index) => ({
          job_id: newJob.id,
          question_number: index + 1,
          question: item.question.trim(),
          // The database and evaluation API use expected_answer.
          // The form's rubric field is the company's expected-answer guidance.
          expected_answer: item.rubric.trim(),
        })
      );

      const { error: questionsError } =
        await supabase
          .from("assessment_questions")
          .insert(questionRows);

      // ---------------------------------------------
      // 6. IF QUESTIONS FAIL, REMOVE THE JOB
      // ---------------------------------------------

      if (questionsError) {
        console.error(
          "Question creation error:",
          questionsError
        );

        // Attempt to prevent a job from existing
        // without its required assessment.
        await supabase
          .from("jobs")
          .delete()
          .eq("id", newJob.id);

        setError(
          `Job was not published because the assessment questions could not be saved: ${questionsError.message}`
        );

        return;
      }

      // ---------------------------------------------
      // 7. SUCCESS
      // ---------------------------------------------

      router.push("/company");
      router.refresh();
    } catch (err) {
      console.error(err);
      setError(
        "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#f8f8f5] text-[#111111]">

      {/* =================================================
          HEADER
      ================================================= */}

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
            href="/company"
            className="rounded-full border border-black/15 px-5 py-2.5 text-sm"
          >
            Company
          </Link>

        </div>

      </header>


      {/* =================================================
          PAGE
      ================================================= */}

      <section className="mx-auto max-w-3xl px-6 py-12">

        {/* TITLE */}

        <div className="mb-8">

          <p className="mb-3 text-xs uppercase tracking-[0.3em] text-[#607a9b]">
            Hiring
          </p>

          <h1 className="font-serif text-5xl">
            Post a job.
          </h1>

          <p className="mt-3 text-[#607a9b]">
            Create an opportunity and define the evidence
            you want candidates to demonstrate.
          </p>

        </div>


        {/* =================================================
            JOB FORM
        ================================================= */}

        <div className="rounded-3xl border border-black/10 bg-white p-7 md:p-9">

          {/* JOB TITLE */}

          <div className="mb-5">

            <label className="mb-2 block text-sm font-medium">
              Job title
            </label>

            <input
              type="text"
              value={title}
              onChange={(e) =>
                setTitle(e.target.value)
              }
              placeholder="e.g. Frontend Developer"
              className="w-full rounded-xl border border-black/15 bg-[#fafafa] px-4 py-3 text-sm outline-none focus:border-black focus:bg-white"
            />

          </div>


          {/* DESCRIPTION */}

          <div className="mb-5">

            <label className="mb-2 block text-sm font-medium">
              Job description
            </label>

            <textarea
              value={description}
              onChange={(e) =>
                setDescription(e.target.value)
              }
              placeholder="Describe the role, responsibilities and what the candidate will work on."
              rows={7}
              className="w-full resize-none rounded-xl border border-black/15 bg-[#fafafa] px-4 py-3 text-sm outline-none focus:border-black focus:bg-white"
            />

          </div>


          {/* LOCATION */}

          <div className="mb-5">

            <label className="mb-2 block text-sm font-medium">
              Location
            </label>

            <input
              type="text"
              value={location}
              onChange={(e) =>
                setLocation(e.target.value)
              }
              placeholder="e.g. Chennai, India"
              className="w-full rounded-xl border border-black/15 bg-[#fafafa] px-4 py-3 text-sm outline-none focus:border-black focus:bg-white"
            />

          </div>


          {/* WORK TYPE */}

          <div className="mb-5">

            <label className="mb-2 block text-sm font-medium">
              Work type
            </label>

            <select
              value={workType}
              onChange={(e) =>
                setWorkType(e.target.value)
              }
              className="w-full rounded-xl border border-black/15 bg-[#fafafa] px-4 py-3 text-sm outline-none focus:border-black focus:bg-white"
            >

              <option value="">
                Select work type
              </option>

              <option value="Remote">
                Remote
              </option>

              <option value="Hybrid">
                Hybrid
              </option>

              <option value="On-site">
                On-site
              </option>

            </select>

          </div>


          {/* EXPERIENCE */}

          <div className="mb-5">

            <label className="mb-2 block text-sm font-medium">
              Experience required
            </label>

            <input
              type="text"
              value={experience}
              onChange={(e) =>
                setExperience(e.target.value)
              }
              placeholder="e.g. 0–2 years"
              className="w-full rounded-xl border border-black/15 bg-[#fafafa] px-4 py-3 text-sm outline-none focus:border-black focus:bg-white"
            />

          </div>


          {/* SKILLS */}

          <div className="mb-5">

            <label className="mb-2 block text-sm font-medium">
              Required skills
            </label>

            <input
              type="text"
              value={skills}
              onChange={(e) =>
                setSkills(e.target.value)
              }
              placeholder="e.g. React, TypeScript, Next.js, Git"
              className="w-full rounded-xl border border-black/15 bg-[#fafafa] px-4 py-3 text-sm outline-none focus:border-black focus:bg-white"
            />

            <p className="mt-1.5 text-xs text-gray-400">
              Separate skills with commas.
            </p>

          </div>


          {/* SALARY */}

          <div className="mb-8">

            <label className="mb-2 block text-sm font-medium">
              Salary
              <span className="ml-1 text-xs text-gray-400">
                (optional)
              </span>
            </label>

            <input
              type="text"
              value={salary}
              onChange={(e) =>
                setSalary(e.target.value)
              }
              placeholder="e.g. ₹6–10 LPA"
              className="w-full rounded-xl border border-black/15 bg-[#fafafa] px-4 py-3 text-sm outline-none focus:border-black focus:bg-white"
            />

          </div>


          {/* =================================================
              ASSESSMENT SECTION
          ================================================= */}

          <div className="mb-8 border-t border-black/10 pt-8">

            <div className="mb-6">

              <p className="text-xs uppercase tracking-[0.25em] text-[#71809b]">
                Candidate assessment
              </p>

              <h2 className="mt-2 font-serif text-3xl">
                Define the evidence.
              </h2>

              <p className="mt-2 text-sm leading-6 text-gray-500">
                Add exactly 3 questions. Each question needs a
                rubric explaining how the answer should be evaluated.
              </p>

            </div>


            {/* QUESTIONS */}

            {questions.map((item, index) => (

              <div
                key={index}
                className="mb-6 rounded-2xl border border-black/10 bg-[#fafafa] p-5"
              >

                <div className="mb-5 flex items-center justify-between">

                  <p className="text-sm font-semibold">
                    Question {index + 1}
                  </p>

                  <span className="rounded-full bg-white px-3 py-1 text-xs text-gray-500">
                    Required
                  </span>

                </div>


                {/* QUESTION */}

                <div className="mb-5">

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
                        ? "e.g. How would you design a scalable React application?"
                        : index === 1
                        ? "e.g. How would you debug a slow web application?"
                        : "e.g. Describe how you would design an API for this role."
                    }
                    rows={4}
                    className="w-full resize-none rounded-xl border border-black/15 bg-white px-4 py-3 text-sm outline-none focus:border-black"
                  />

                </div>


                {/* RUBRIC */}

                <div>

                  <label className="mb-2 block text-xs uppercase tracking-wide text-gray-400">
                    Evaluation rubric
                  </label>

                  <textarea
                    value={item.rubric}
                    onChange={(e) =>
                      updateQuestion(
                        index,
                        "rubric",
                        e.target.value
                      )
                    }
                    placeholder={
                      "Example:\n9–10: Excellent technical depth and clear reasoning\n7–8: Good solution with minor gaps\n4–6: Basic understanding\n0–3: Poor or incomplete answer"
                    }
                    rows={5}
                    className="w-full resize-none rounded-xl border border-black/15 bg-white px-4 py-3 text-sm outline-none focus:border-black"
                  />

                </div>

              </div>

            ))}

          </div>


          {/* ERROR */}

          {error && (
            <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-600">
              {error}
            </div>
          )}


          {/* PUBLISH */}

          <button
            type="button"
            onClick={handleCreateJob}
            disabled={loading}
            className="w-full rounded-xl bg-black py-4 text-sm font-medium text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading
              ? "Publishing job and assessment..."
              : "Publish job"}
          </button>

        </div>

      </section>

    </main>
  );
}