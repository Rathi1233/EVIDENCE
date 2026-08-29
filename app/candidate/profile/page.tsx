"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";

type Education = {
  id: string;
  degree: string;
  institution: string;
  field: string;
  startYear: string;
  endYear: string;
  grade: string;
};

type Experience = {
  id: string;
  title: string;
  company: string;
  location: string;
  startDate: string;
  endDate: string;
  current: boolean;
  description: string;
};

type Project = {
  id: string;
  name: string;
  description: string;
  technologies: string[];
  role: string;
  githubUrl: string;
  liveUrl: string;
};

type Certification = {
  id: string;
  name: string;
  issuer: string;
  date: string;
  credentialId: string;
  credentialUrl: string;
};

type Achievement = {
  id: string;
  title: string;
  description: string;
  date: string;
};

type Links = {
  linkedin: string;
  github: string;
  portfolio: string;
  leetcode: string;
  other: string;
};

type Profile = {
  id: string;
  full_name: string | null;
  email: string | null;
  target_role: string | null;
  skills: string[] | null;
  location: string | null;
  phone: string | null;
  headline: string | null;
  summary: string | null;
  years_experience: string | null;
  education: Education[] | null;
  experience: Experience[] | null;
  projects: Project[] | null;
  certifications: Certification[] | null;
  achievements: Achievement[] | null;
  links: Links | null;
};

const emptyEducation = (): Education => ({
  id: crypto.randomUUID(),
  degree: "",
  institution: "",
  field: "",
  startYear: "",
  endYear: "",
  grade: "",
});

const emptyExperience = (): Experience => ({
  id: crypto.randomUUID(),
  title: "",
  company: "",
  location: "",
  startDate: "",
  endDate: "",
  current: false,
  description: "",
});

const emptyProject = (): Project => ({
  id: crypto.randomUUID(),
  name: "",
  description: "",
  technologies: [],
  role: "",
  githubUrl: "",
  liveUrl: "",
});

const emptyCertification = (): Certification => ({
  id: crypto.randomUUID(),
  name: "",
  issuer: "",
  date: "",
  credentialId: "",
  credentialUrl: "",
});

const emptyAchievement = (): Achievement => ({
  id: crypto.randomUUID(),
  title: "",
  description: "",
  date: "",
});

const emptyLinks = (): Links => ({
  linkedin: "",
  github: "",
  portfolio: "",
  leetcode: "",
  other: "",
});

export default function CandidateProfile() {
  const [profile, setProfile] =
    useState<Profile | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [editing, setEditing] =
    useState(false);

  const [saving, setSaving] =
    useState(false);

  const [savedMessage, setSavedMessage] =
    useState("");

  const [error, setError] =
    useState("");

  const [fullName, setFullName] =
    useState("");

  const [phone, setPhone] =
    useState("");

  const [headline, setHeadline] =
    useState("");

  const [targetRole, setTargetRole] =
    useState("");

  const [location, setLocation] =
    useState("");

  const [yearsExperience, setYearsExperience] =
    useState("");

  const [summary, setSummary] =
    useState("");

  const [skills, setSkills] =
    useState("");

  const [education, setEducation] =
    useState<Education[]>([]);

  const [experience, setExperience] =
    useState<Experience[]>([]);

  const [projects, setProjects] =
    useState<Project[]>([]);

  const [certifications, setCertifications] =
    useState<Certification[]>([]);

  const [achievements, setAchievements] =
    useState<Achievement[]>([]);

  const [links, setLinks] =
    useState<Links>(emptyLinks());

  useEffect(() => {
    loadProfile();
  }, []);

  // ==========================================================
  // LOAD PROFILE
  // ==========================================================

  async function loadProfile() {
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
        error: profileError,
      } = await supabase
        .from("profiles")
        .select(
          `
            id,
            full_name,
            email,
            target_role,
            skills,
            location,
            phone,
            headline,
            summary,
            years_experience,
            education,
            experience,
            projects,
            certifications,
            achievements,
            links
          `
        )
        .eq("id", user.id)
        .single();

      if (profileError) {
        console.error(
          "Profile error:",
          profileError
        );

        setError(
          profileError.message
        );

        return;
      }

      const loaded =
        data as Profile;

      setProfile(loaded);

      setFullName(
        loaded.full_name || ""
      );

      setPhone(
        loaded.phone || ""
      );

      setHeadline(
        loaded.headline || ""
      );

      setTargetRole(
        loaded.target_role || ""
      );

      setLocation(
        loaded.location || ""
      );

      setYearsExperience(
        loaded.years_experience || ""
      );

      setSummary(
        loaded.summary || ""
      );

      setSkills(
        (loaded.skills || []).join(", ")
      );

      setEducation(
        loaded.education || []
      );

      setExperience(
        loaded.experience || []
      );

      setProjects(
        loaded.projects || []
      );

      setCertifications(
        loaded.certifications || []
      );

      setAchievements(
        loaded.achievements || []
      );

      setLinks(
        loaded.links || emptyLinks()
      );
    } catch (err) {
      console.error(
        "Profile loading error:",
        err
      );

      setError(
        "Could not load your profile."
      );
    } finally {
      setLoading(false);
    }
  }

  // ==========================================================
  // SAVE PROFILE
  // ==========================================================

  async function saveProfile() {
    if (!profile) {
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSavedMessage("");

      const skillArray =
        skills
          .split(",")
          .map((skill) =>
            skill.trim()
          )
          .filter(Boolean);

      const cleanEducation =
        education.filter(
          (item) =>
            item.degree.trim() ||
            item.institution.trim() ||
            item.field.trim()
        );

      const cleanExperience =
        experience.filter(
          (item) =>
            item.title.trim() ||
            item.company.trim() ||
            item.description.trim()
        );

      const cleanProjects =
        projects.filter(
          (item) =>
            item.name.trim() ||
            item.description.trim()
        );

      const cleanCertifications =
        certifications.filter(
          (item) =>
            item.name.trim() ||
            item.issuer.trim()
        );

      const cleanAchievements =
        achievements.filter(
          (item) =>
            item.title.trim() ||
            item.description.trim()
        );

      const { data, error: saveError } =
        await supabase
          .from("profiles")
          .update({
            full_name:
              fullName.trim(),
            phone:
              phone.trim(),
            headline:
              headline.trim(),
            target_role:
              targetRole.trim(),
            location:
              location.trim(),
            years_experience:
              yearsExperience.trim(),
            summary:
              summary.trim(),
            skills:
              skillArray,
            education:
              cleanEducation,
            experience:
              cleanExperience,
            projects:
              cleanProjects,
            certifications:
              cleanCertifications,
            achievements:
              cleanAchievements,
            links,
          })
          .eq(
            "id",
            profile.id
          )
          .select()
          .single();

      if (saveError) {
        console.error(
          "Profile save error:",
          saveError
        );

        setError(
          saveError.message
        );

        return;
      }

      setProfile(
        data as Profile
      );

      setEducation(
        cleanEducation
      );

      setExperience(
        cleanExperience
      );

      setProjects(
        cleanProjects
      );

      setCertifications(
        cleanCertifications
      );

      setAchievements(
        cleanAchievements
      );

      setEditing(false);
      setSavedMessage(
        "Profile saved successfully."
      );

      setTimeout(() => {
        setSavedMessage("");
      }, 3000);
    } catch (err) {
      console.error(
        "Profile save error:",
        err
      );

      setError(
        "Could not save your profile."
      );
    } finally {
      setSaving(false);
    }
  }

  // ==========================================================
  // PROFILE STRENGTH
  // ==========================================================

  const profileStrength =
    useMemo(() => {
      const checks = [
        fullName.trim(),
        headline.trim(),
        targetRole.trim(),
        location.trim(),
        phone.trim(),
        summary.trim(),
        yearsExperience.trim(),
        skillArrayLength(skills),
        education.length,
        experience.length,
        projects.length,
        certifications.length,
        achievements.length,
        Object.values(links).filter(
          Boolean
        ).length,
      ];

      const completed =
        checks.filter(
          (item) =>
            typeof item ===
              "number"
              ? item > 0
              : Boolean(item)
        ).length;

      return Math.round(
        (completed /
          checks.length) *
          100
      );
    }, [
      fullName,
      headline,
      targetRole,
      location,
      phone,
      summary,
      yearsExperience,
      skills,
      education,
      experience,
      projects,
      certifications,
      achievements,
      links,
    ]);

  // ==========================================================
  // LOGOUT
  // ==========================================================

  async function logout() {
    await supabase.auth.signOut();
    window.location.href =
      "/login";
  }

  // ==========================================================
  // LOADING
  // ==========================================================

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f8f8f5]">

        <p className="text-sm text-gray-500">
          Loading your profile...
        </p>

      </main>
    );
  }

  // ==========================================================
  // PROFILE NOT FOUND
  // ==========================================================

  if (!profile) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f8f8f5]">

        <div className="text-center">

          <p className="text-gray-500">
            Profile not found.
          </p>

          <Link
            href="/candidate"
            className="mt-4 inline-block underline"
          >
            Back to dashboard
          </Link>

        </div>

      </main>
    );
  }

  // ==========================================================
  // RENDER
  // ==========================================================

  return (
    <main className="min-h-screen bg-[#f8f8f5] text-[#111111]">

      {/* =====================================================
          NAVBAR
      ====================================================== */}

      <header className="border-b border-black/10 bg-[#f8f8f5]">

        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 md:px-8">

          <Link
            href="/"
            className="text-lg font-semibold tracking-[0.25em]"
          >
            EVIDENCE
          </Link>

          <nav className="hidden items-center gap-7 text-sm text-gray-600 md:flex">

            <Link
              href="/candidate"
              className="hover:text-black"
            >
              Dashboard
            </Link>

            <Link
              href="/candidate/jobs"
              className="hover:text-black"
            >
              Jobs
            </Link>

            <Link
              href="/candidate/applications"
              className="hover:text-black"
            >
              Applications
            </Link>

            <Link
              href="/candidate/evidence"
              className="hover:text-black"
            >
              Evidence
            </Link>

          </nav>

          <button
            onClick={logout}
            className="rounded-full border border-black/15 bg-white px-5 py-2.5 text-sm transition hover:bg-black hover:text-white"
          >
            Log out
          </button>

        </div>

      </header>


      {/* =====================================================
          PAGE
      ====================================================== */}

      <section className="mx-auto max-w-6xl px-5 py-10 md:px-8 md:py-14">

        {/* HEADER */}

        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">

          <div>

            <p className="mb-2 text-xs uppercase tracking-[0.3em] text-[#607a9b]">
              Your professional profile
            </p>

            <h1 className="font-serif text-5xl md:text-6xl">
              {fullName || "Candidate"}
            </h1>

            <p className="mt-3 text-base text-gray-500">
              {headline ||
                targetRole ||
                "Build your professional identity"}
            </p>

            {location && (
              <p className="mt-1 text-sm text-gray-400">
                {location}
              </p>
            )}

          </div>


          {!editing ? (

            <button
              onClick={() => {
                setEditing(true);
                setError("");
              }}
              className="rounded-full border border-black/15 bg-white px-6 py-3 text-sm font-medium transition hover:bg-black hover:text-white"
            >
              Edit profile
            </button>

          ) : (

            <div className="flex gap-3">

              <button
                onClick={() => {
                  setEditing(false);
                  loadProfile();
                }}
                disabled={saving}
                className="rounded-full border border-black/15 bg-white px-5 py-2.5 text-sm disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                onClick={
                  saveProfile
                }
                disabled={saving}
                className="rounded-full bg-black px-6 py-2.5 text-sm font-medium text-white disabled:opacity-50"
              >
                {saving
                  ? "Saving..."
                  : "Save profile"}
              </button>

            </div>

          )}

        </div>


        {/* STATUS */}

        {savedMessage && (
          <div className="mt-6 rounded-2xl border border-green-200 bg-green-50 px-5 py-4 text-sm text-green-700">
            {savedMessage}
          </div>
        )}

        {error && (
          <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-600">
            {error}
          </div>
        )}


        {/* =================================================
            PROFILE STRENGTH
        ================================================== */}

        <section className="mt-8 rounded-3xl border border-black/10 bg-white p-6 md:p-8">

          <div className="flex items-end justify-between">

            <div>

              <p className="text-sm font-semibold">
                Profile strength
              </p>

              <p className="mt-1 text-sm text-gray-500">
                Complete your profile to make it function as
                your living professional résumé.
              </p>

            </div>

            <span className="text-xl font-semibold">
              {profileStrength}%
            </span>

          </div>

          <div className="mt-5 h-2 overflow-hidden rounded-full bg-gray-100">

            <div
              className="h-full rounded-full bg-[#b7ff32] transition-all"
              style={{
                width: `${profileStrength}%`,
              }}
            />

          </div>

        </section>


        {/* =================================================
            BASIC INFORMATION
        ================================================== */}

        <ProfileSection
          eyebrow="Identity"
          title="Basic information"
        >

          <div className="grid gap-5 md:grid-cols-2">

            <Field
              label="Full name"
              value={fullName}
              editing={editing}
              onChange={
                setFullName
              }
            />

            <Field
              label="Email"
              value={
                profile.email || ""
              }
              editing={false}
              onChange={() => {}}
            />

            <Field
              label="Phone"
              value={phone}
              editing={editing}
              onChange={setPhone}
              placeholder="+91 XXXXX XXXXX"
            />

            <Field
              label="Location"
              value={location}
              editing={editing}
              onChange={setLocation}
              placeholder="Chennai, India"
            />

            <Field
              label="Target role"
              value={targetRole}
              editing={editing}
              onChange={
                setTargetRole
              }
              placeholder="Frontend Developer"
            />

            <Field
              label="Years of experience"
              value={
                yearsExperience
              }
              editing={editing}
              onChange={
                setYearsExperience
              }
              placeholder="0–2 years"
            />

            <div className="md:col-span-2">

              <Field
                label="Professional headline"
                value={headline}
                editing={editing}
                onChange={
                  setHeadline
                }
                placeholder="Frontend developer building accessible web applications"
              />

            </div>

          </div>

        </ProfileSection>


        {/* =================================================
            SUMMARY
        ================================================== */}

        <ProfileSection
          eyebrow="About"
          title="Professional summary"
        >

          {editing ? (

            <textarea
              value={summary}
              onChange={(e) =>
                setSummary(
                  e.target.value
                )
              }
              rows={6}
              placeholder="Write a concise summary of your background, strengths, interests and the kind of work you want to do."
              className="w-full resize-none rounded-2xl border border-black/15 bg-[#fafafa] px-5 py-4 text-sm leading-7 outline-none focus:border-black focus:bg-white"
            />

          ) : (

            <p className="whitespace-pre-line text-sm leading-7 text-gray-600">
              {summary ||
                "No professional summary added yet."}
            </p>

          )}

        </ProfileSection>


        {/* =================================================
            SKILLS
        ================================================== */}

        <ProfileSection
          eyebrow="Skills"
          title="What you can do"
        >

          {editing ? (

            <div>

              <input
                value={skills}
                onChange={(e) =>
                  setSkills(
                    e.target.value
                  )
                }
                placeholder="React, TypeScript, JavaScript, HTML, CSS"
                className="w-full rounded-xl border border-black/15 bg-[#fafafa] px-4 py-3 text-sm outline-none focus:border-black"
              />

              <p className="mt-2 text-xs text-gray-400">
                Separate skills with commas.
              </p>

            </div>

          ) : (

            <div className="flex flex-wrap gap-3">

              {(profile.skills || [])
                .length > 0 ? (

                (profile.skills || [])
                  .map((skill) => (

                    <span
                      key={skill}
                      className="rounded-full border border-black/10 bg-[#f8f8f5] px-4 py-2 text-sm"
                    >
                      {skill}
                    </span>

                  ))

              ) : (

                <p className="text-sm text-gray-400">
                  No skills added yet.
                </p>

              )}

            </div>

          )}

        </ProfileSection>


        {/* =================================================
            EDUCATION
        ================================================== */}

        <ProfileSection
          eyebrow="Education"
          title="Academic background"
          action={
            editing ? (
              <SmallButton
                onClick={() =>
                  setEducation(
                    (current) => [
                      ...current,
                      emptyEducation(),
                    ]
                  )
                }
              >
                + Add education
              </SmallButton>
            ) : undefined
          }
        >

          {education.length === 0 ? (

            <EmptySection
              text="No education added yet."
              editing={editing}
              buttonText="Add education"
              onAdd={() =>
                setEducation([
                  emptyEducation(),
                ])
              }
            />

          ) : (

            <div className="space-y-5">

              {education.map(
                (item, index) => (

                  <div
                    key={item.id}
                    className="rounded-2xl border border-black/10 p-5"
                  >

                    {editing ? (

                      <div className="space-y-4">

                        <div className="grid gap-4 md:grid-cols-2">

                          <Input
                            label="Degree"
                            value={
                              item.degree
                            }
                            onChange={(
                              value
                            ) =>
                              updateEducation(
                                setEducation,
                                index,
                                {
                                  degree:
                                    value,
                                }
                              )
                            }
                          />

                          <Input
                            label="Institution"
                            value={
                              item.institution
                            }
                            onChange={(
                              value
                            ) =>
                              updateEducation(
                                setEducation,
                                index,
                                {
                                  institution:
                                    value,
                                }
                              )
                            }
                          />

                          <Input
                            label="Field of study"
                            value={
                              item.field
                            }
                            onChange={(
                              value
                            ) =>
                              updateEducation(
                                setEducation,
                                index,
                                {
                                  field:
                                    value,
                                }
                              )
                            }
                          />

                          <Input
                            label="CGPA / Percentage"
                            value={
                              item.grade
                            }
                            onChange={(
                              value
                            ) =>
                              updateEducation(
                                setEducation,
                                index,
                                {
                                  grade:
                                    value,
                                }
                              )
                            }
                          />

                          <Input
                            label="Start year"
                            value={
                              item.startYear
                            }
                            onChange={(
                              value
                            ) =>
                              updateEducation(
                                setEducation,
                                index,
                                {
                                  startYear:
                                    value,
                                }
                              )
                            }
                          />

                          <Input
                            label="End year"
                            value={
                              item.endYear
                            }
                            onChange={(
                              value
                            ) =>
                              updateEducation(
                                setEducation,
                                index,
                                {
                                  endYear:
                                    value,
                                }
                              )
                            }
                          />

                        </div>

                        <DeleteButton
                          onClick={() =>
                            setEducation(
                              (current) =>
                                current.filter(
                                  (
                                    _,
                                    i
                                  ) =>
                                    i !==
                                    index
                                )
                            )
                          }
                        />

                      </div>

                    ) : (

                      <div>

                        <h3 className="text-lg font-semibold">
                          {item.degree}
                        </h3>

                        <p className="mt-1 text-sm text-gray-600">
                          {item.institution}
                        </p>

                        <p className="mt-1 text-sm text-gray-500">
                          {item.field}
                        </p>

                        <p className="mt-2 text-xs text-gray-400">
                          {item.startYear}
                          {item.startYear &&
                          item.endYear
                            ? " – "
                            : ""}
                          {item.endYear}
                          {item.grade
                            ? ` · ${item.grade}`
                            : ""}
                        </p>

                      </div>

                    )}

                  </div>

                )
              )}

            </div>

          )}

        </ProfileSection>


        {/* =================================================
            EXPERIENCE
        ================================================== */}

        <ProfileSection
          eyebrow="Experience"
          title="Professional experience"
          action={
            editing ? (
              <SmallButton
                onClick={() =>
                  setExperience(
                    (current) => [
                      ...current,
                      emptyExperience(),
                    ]
                  )
                }
              >
                + Add experience
              </SmallButton>
            ) : undefined
          }
        >

          {experience.length === 0 ? (

            <EmptySection
              text="No professional experience added yet. Internships count too."
              editing={editing}
              buttonText="Add experience"
              onAdd={() =>
                setExperience([
                  emptyExperience(),
                ])
              }
            />

          ) : (

            <div className="space-y-5">

              {experience.map(
                (item, index) => (

                  <div
                    key={item.id}
                    className="rounded-2xl border border-black/10 p-5"
                  >

                    {editing ? (

                      <div className="space-y-4">

                        <div className="grid gap-4 md:grid-cols-2">

                          <Input
                            label="Job title"
                            value={
                              item.title
                            }
                            onChange={(
                              value
                            ) =>
                              updateExperience(
                                setExperience,
                                index,
                                {
                                  title:
                                    value,
                                }
                              )
                            }
                          />

                          <Input
                            label="Company"
                            value={
                              item.company
                            }
                            onChange={(
                              value
                            ) =>
                              updateExperience(
                                setExperience,
                                index,
                                {
                                  company:
                                    value,
                                }
                              )
                            }
                          />

                          <Input
                            label="Location"
                            value={
                              item.location
                            }
                            onChange={(
                              value
                            ) =>
                              updateExperience(
                                setExperience,
                                index,
                                {
                                  location:
                                    value,
                                }
                              )
                            }
                          />

                          <Input
                            label="Start date"
                            value={
                              item.startDate
                            }
                            onChange={(
                              value
                            ) =>
                              updateExperience(
                                setExperience,
                                index,
                                {
                                  startDate:
                                    value,
                                }
                              )
                            }
                          />

                          {!item.current && (
                            <Input
                              label="End date"
                              value={
                                item.endDate
                              }
                              onChange={(
                                value
                              ) =>
                                updateExperience(
                                  setExperience,
                                  index,
                                  {
                                    endDate:
                                      value,
                                  }
                                )
                              }
                            />
                          )}

                        </div>

                        <label className="flex items-center gap-2 text-sm">

                          <input
                            type="checkbox"
                            checked={
                              item.current
                            }
                            onChange={(e) =>
                              updateExperience(
                                setExperience,
                                index,
                                {
                                  current:
                                    e.target
                                      .checked,
                                  endDate:
                                    "",
                                }
                              )
                            }
                          />

                          I currently work here

                        </label>

                        <textarea
                          value={
                            item.description
                          }
                          onChange={(e) =>
                            updateExperience(
                              setExperience,
                              index,
                              {
                                description:
                                  e.target
                                    .value,
                              }
                            )
                          }
                          rows={5}
                          placeholder="Describe your responsibilities, impact and key achievements."
                          className="w-full resize-none rounded-xl border border-black/15 bg-[#fafafa] px-4 py-3 text-sm leading-6 outline-none focus:border-black"
                        />

                        <DeleteButton
                          onClick={() =>
                            setExperience(
                              (current) =>
                                current.filter(
                                  (
                                    _,
                                    i
                                  ) =>
                                    i !==
                                    index
                                )
                            )
                          }
                        />

                      </div>

                    ) : (

                      <div>

                        <div className="flex flex-col justify-between gap-2 md:flex-row">

                          <div>

                            <h3 className="text-lg font-semibold">
                              {item.title}
                            </h3>

                            <p className="mt-1 text-sm text-gray-600">
                              {item.company}
                              {item.location
                                ? ` · ${item.location}`
                                : ""}
                            </p>

                          </div>

                          <p className="text-sm text-gray-400">
                            {item.startDate}
                            {item.startDate
                              ? " – "
                              : ""}
                            {item.current
                              ? "Present"
                              : item.endDate}
                          </p>

                        </div>

                        {item.description && (
                          <p className="mt-4 whitespace-pre-line text-sm leading-7 text-gray-600">
                            {item.description}
                          </p>
                        )}

                      </div>

                    )}

                  </div>

                )
              )}

            </div>

          )}

        </ProfileSection>


        {/* =================================================
            PROJECTS
        ================================================== */}

        <ProfileSection
          eyebrow="Projects"
          title="Things you've built"
          action={
            editing ? (
              <SmallButton
                onClick={() =>
                  setProjects(
                    (current) => [
                      ...current,
                      emptyProject(),
                    ]
                  )
                }
              >
                + Add project
              </SmallButton>
            ) : undefined
          }
        >

          {projects.length === 0 ? (

            <EmptySection
              text="No projects added yet."
              editing={editing}
              buttonText="Add project"
              onAdd={() =>
                setProjects([
                  emptyProject(),
                ])
              }
            />

          ) : (

            <div className="space-y-5">

              {projects.map(
                (item, index) => (

                  <div
                    key={item.id}
                    className="rounded-2xl border border-black/10 p-5"
                  >

                    {editing ? (

                      <div className="space-y-4">

                        <div className="grid gap-4 md:grid-cols-2">

                          <Input
                            label="Project name"
                            value={
                              item.name
                            }
                            onChange={(
                              value
                            ) =>
                              updateProject(
                                setProjects,
                                index,
                                {
                                  name:
                                    value,
                                }
                              )
                            }
                          />

                          <Input
                            label="Your role"
                            value={
                              item.role
                            }
                            onChange={(
                              value
                            ) =>
                              updateProject(
                                setProjects,
                                index,
                                {
                                  role:
                                    value,
                                }
                              )
                            }
                          />

                          <Input
                            label="GitHub URL"
                            value={
                              item.githubUrl
                            }
                            onChange={(
                              value
                            ) =>
                              updateProject(
                                setProjects,
                                index,
                                {
                                  githubUrl:
                                    value,
                                }
                              )
                            }
                          />

                          <Input
                            label="Live demo URL"
                            value={
                              item.liveUrl
                            }
                            onChange={(
                              value
                            ) =>
                              updateProject(
                                setProjects,
                                index,
                                {
                                  liveUrl:
                                    value,
                                }
                              )
                            }
                          />

                        </div>

                        <Input
                          label="Technologies"
                          value={
                            item.technologies.join(
                              ", "
                            )
                          }
                          onChange={(
                            value
                          ) =>
                            updateProject(
                              setProjects,
                              index,
                              {
                                technologies:
                                  value
                                    .split(
                                      ","
                                    )
                                    .map(
                                      (
                                        technology
                                      ) =>
                                        technology.trim()
                                    )
                                    .filter(
                                      Boolean
                                    ),
                              }
                            )
                          }
                          placeholder="React, Node.js, PostgreSQL"
                        />

                        <textarea
                          value={
                            item.description
                          }
                          onChange={(e) =>
                            updateProject(
                              setProjects,
                              index,
                              {
                                description:
                                  e.target
                                    .value,
                              }
                            )
                          }
                          rows={4}
                          placeholder="Describe the problem, what you built and the result."
                          className="w-full resize-none rounded-xl border border-black/15 bg-[#fafafa] px-4 py-3 text-sm leading-6 outline-none focus:border-black"
                        />

                        <DeleteButton
                          onClick={() =>
                            setProjects(
                              (current) =>
                                current.filter(
                                  (
                                    _,
                                    i
                                  ) =>
                                    i !==
                                    index
                                )
                            )
                          }
                        />

                      </div>

                    ) : (

                      <div>

                        <div className="flex flex-col justify-between gap-3 md:flex-row">

                          <div>

                            <h3 className="text-lg font-semibold">
                              {item.name}
                            </h3>

                            {item.role && (
                              <p className="mt-1 text-sm text-gray-500">
                                {item.role}
                              </p>
                            )}

                          </div>

                          <div className="flex gap-4 text-sm">

                            {item.githubUrl && (
                              <a
                                href={
                                  item.githubUrl
                                }
                                target="_blank"
                                rel="noreferrer"
                                className="underline underline-offset-4"
                              >
                                GitHub
                              </a>
                            )}

                            {item.liveUrl && (
                              <a
                                href={
                                  item.liveUrl
                                }
                                target="_blank"
                                rel="noreferrer"
                                className="underline underline-offset-4"
                              >
                                Live demo
                              </a>
                            )}

                          </div>

                        </div>

                        {item.description && (
                          <p className="mt-4 whitespace-pre-line text-sm leading-7 text-gray-600">
                            {item.description}
                          </p>
                        )}

                        {item.technologies
                          .length >
                          0 && (
                          <div className="mt-4 flex flex-wrap gap-2">

                            {item.technologies.map(
                              (
                                technology
                              ) => (
                                <span
                                  key={
                                    technology
                                  }
                                  className="rounded-full bg-[#f0f0eb] px-3 py-1.5 text-xs"
                                >
                                  {
                                    technology
                                  }
                                </span>
                              )
                            )}

                          </div>
                        )}

                      </div>

                    )}

                  </div>

                )
              )}

            </div>

          )}

        </ProfileSection>


        {/* =================================================
            CERTIFICATIONS
        ================================================== */}

        <ProfileSection
          eyebrow="Certifications"
          title="Credentials"
          action={
            editing ? (
              <SmallButton
                onClick={() =>
                  setCertifications(
                    (current) => [
                      ...current,
                      emptyCertification(),
                    ]
                  )
                }
              >
                + Add certification
              </SmallButton>
            ) : undefined
          }
        >

          {certifications.length === 0 ? (

            <EmptySection
              text="No certifications added yet."
              editing={editing}
              buttonText="Add certification"
              onAdd={() =>
                setCertifications([
                  emptyCertification(),
                ])
              }
            />

          ) : (

            <div className="space-y-4">

              {certifications.map(
                (item, index) => (

                  <div
                    key={item.id}
                    className="rounded-2xl border border-black/10 p-5"
                  >

                    {editing ? (

                      <div className="space-y-4">

                        <div className="grid gap-4 md:grid-cols-2">

                          <Input
                            label="Certification"
                            value={
                              item.name
                            }
                            onChange={(
                              value
                            ) =>
                              updateCertification(
                                setCertifications,
                                index,
                                {
                                  name:
                                    value,
                                }
                              )
                            }
                          />

                          <Input
                            label="Issuer"
                            value={
                              item.issuer
                            }
                            onChange={(
                              value
                            ) =>
                              updateCertification(
                                setCertifications,
                                index,
                                {
                                  issuer:
                                    value,
                                }
                              )
                            }
                          />

                          <Input
                            label="Issue date"
                            value={
                              item.date
                            }
                            onChange={(
                              value
                            ) =>
                              updateCertification(
                                setCertifications,
                                index,
                                {
                                  date:
                                    value,
                                }
                              )
                            }
                          />

                          <Input
                            label="Credential ID"
                            value={
                              item.credentialId
                            }
                            onChange={(
                              value
                            ) =>
                              updateCertification(
                                setCertifications,
                                index,
                                {
                                  credentialId:
                                    value,
                                }
                              )
                            }
                          />

                        </div>

                        <Input
                          label="Credential URL"
                          value={
                            item.credentialUrl
                          }
                          onChange={(
                            value
                          ) =>
                            updateCertification(
                              setCertifications,
                              index,
                              {
                                credentialUrl:
                                  value,
                              }
                            )
                          }
                        />

                        <DeleteButton
                          onClick={() =>
                            setCertifications(
                              (current) =>
                                current.filter(
                                  (
                                    _,
                                    i
                                  ) =>
                                    i !==
                                    index
                                )
                            )
                          }
                        />

                      </div>

                    ) : (

                      <div>

                        <h3 className="font-semibold">
                          {item.name}
                        </h3>

                        <p className="mt-1 text-sm text-gray-500">
                          {item.issuer}
                          {item.date
                            ? ` · ${item.date}`
                            : ""}
                        </p>

                        {item.credentialId && (
                          <p className="mt-1 text-xs text-gray-400">
                            Credential ID:{" "}
                            {
                              item.credentialId
                            }
                          </p>
                        )}

                        {item.credentialUrl && (
                          <a
                            href={
                              item.credentialUrl
                            }
                            target="_blank"
                            rel="noreferrer"
                            className="mt-3 inline-block text-sm underline underline-offset-4"
                          >
                            Verify credential →
                          </a>
                        )}

                      </div>

                    )}

                  </div>

                )
              )}

            </div>

          )}

        </ProfileSection>


        {/* =================================================
            ACHIEVEMENTS
        ================================================== */}

        <ProfileSection
          eyebrow="Achievements"
          title="Awards & highlights"
          action={
            editing ? (
              <SmallButton
                onClick={() =>
                  setAchievements(
                    (current) => [
                      ...current,
                      emptyAchievement(),
                    ]
                  )
                }
              >
                + Add achievement
              </SmallButton>
            ) : undefined
          }
        >

          {achievements.length === 0 ? (

            <EmptySection
              text="No achievements added yet."
              editing={editing}
              buttonText="Add achievement"
              onAdd={() =>
                setAchievements([
                  emptyAchievement(),
                ])
              }
            />

          ) : (

            <div className="space-y-4">

              {achievements.map(
                (item, index) => (

                  <div
                    key={item.id}
                    className="rounded-2xl border border-black/10 p-5"
                  >

                    {editing ? (

                      <div className="space-y-4">

                        <div className="grid gap-4 md:grid-cols-2">

                          <Input
                            label="Achievement"
                            value={
                              item.title
                            }
                            onChange={(
                              value
                            ) =>
                              updateAchievement(
                                setAchievements,
                                index,
                                {
                                  title:
                                    value,
                                }
                              )
                            }
                          />

                          <Input
                            label="Date"
                            value={
                              item.date
                            }
                            onChange={(
                              value
                            ) =>
                              updateAchievement(
                                setAchievements,
                                index,
                                {
                                  date:
                                    value,
                                }
                              )
                            }
                          />

                        </div>

                        <textarea
                          value={
                            item.description
                          }
                          onChange={(e) =>
                            updateAchievement(
                              setAchievements,
                              index,
                              {
                                description:
                                  e.target
                                    .value,
                              }
                            )
                          }
                          rows={3}
                          placeholder="Describe the achievement."
                          className="w-full resize-none rounded-xl border border-black/15 bg-[#fafafa] px-4 py-3 text-sm leading-6 outline-none focus:border-black"
                        />

                        <DeleteButton
                          onClick={() =>
                            setAchievements(
                              (current) =>
                                current.filter(
                                  (
                                    _,
                                    i
                                  ) =>
                                    i !==
                                    index
                                )
                            )
                          }
                        />

                      </div>

                    ) : (

                      <div>

                        <div className="flex justify-between gap-4">

                          <h3 className="font-semibold">
                            {item.title}
                          </h3>

                          {item.date && (
                            <p className="text-xs text-gray-400">
                              {item.date}
                            </p>
                          )}

                        </div>

                        {item.description && (
                          <p className="mt-2 text-sm leading-6 text-gray-500">
                            {item.description}
                          </p>
                        )}

                      </div>

                    )}

                  </div>

                )
              )}

            </div>

          )}

        </ProfileSection>


        {/* =================================================
            LINKS
        ================================================== */}

        <ProfileSection
          eyebrow="Links"
          title="Across the web"
        >

          <div className="grid gap-5 md:grid-cols-2">

            <Field
              label="LinkedIn"
              value={links.linkedin}
              editing={editing}
              onChange={(value) =>
                setLinks(
                  (current) => ({
                    ...current,
                    linkedin:
                      value,
                  })
                )
              }
              placeholder="https://linkedin.com/in/..."
            />

            <Field
              label="GitHub"
              value={links.github}
              editing={editing}
              onChange={(value) =>
                setLinks(
                  (current) => ({
                    ...current,
                    github:
                      value,
                  })
                )
              }
              placeholder="https://github.com/..."
            />

            <Field
              label="Portfolio"
              value={links.portfolio}
              editing={editing}
              onChange={(value) =>
                setLinks(
                  (current) => ({
                    ...current,
                    portfolio:
                      value,
                  })
                )
              }
              placeholder="https://..."
            />

            <Field
              label="LeetCode"
              value={links.leetcode}
              editing={editing}
              onChange={(value) =>
                setLinks(
                  (current) => ({
                    ...current,
                    leetcode:
                      value,
                  })
                )
              }
              placeholder="https://leetcode.com/..."
            />

            <div className="md:col-span-2">

              <Field
                label="Other"
                value={links.other}
                editing={editing}
                onChange={(value) =>
                  setLinks(
                    (current) => ({
                      ...current,
                      other:
                        value,
                    })
                  )
                }
                placeholder="Any other professional link"
              />

            </div>

          </div>

        </ProfileSection>


        {/* =================================================
            RESUME VIEW
        ================================================== */}

        <section className="mt-8 overflow-hidden rounded-3xl bg-[#111116] p-7 text-white md:p-9">

          <div className="flex flex-col gap-7 md:flex-row md:items-center md:justify-between">

            <div>

              <div className="mb-3 flex items-center gap-2">

                <span className="h-2 w-2 rounded-full bg-[#b7ff32]" />

                <span className="text-xs uppercase tracking-[0.2em] text-gray-400">
                  Professional profile
                </span>

              </div>

              <h2 className="font-serif text-3xl md:text-4xl">
                Your profile is your living résumé.
              </h2>

              <p className="mt-3 max-w-2xl text-sm leading-6 text-gray-400">
                Skills, projects, experience, education and
                assessment evidence stay together instead of being
                scattered across separate documents.
              </p>

            </div>

            <Link
              href="/candidate/evidence"
              className="whitespace-nowrap rounded-full bg-[#b7ff32] px-6 py-3 text-sm font-semibold text-black"
            >
              View my evidence →
            </Link>

          </div>

        </section>

      </section>

    </main>
  );
}


/* ============================================================
   HELPERS
============================================================ */

function skillArrayLength(
  value: string
) {
  return value
    .split(",")
    .map((item) =>
      item.trim()
    )
    .filter(Boolean)
    .length;
}

function updateEducation(
  setter: React.Dispatch<
    React.SetStateAction<Education[]>
  >,
  index: number,
  patch: Partial<Education>
) {
  setter((current) =>
    current.map(
      (item, i) =>
        i === index
          ? {
              ...item,
              ...patch,
            }
          : item
    )
  );
}

function updateExperience(
  setter: React.Dispatch<
    React.SetStateAction<Experience[]>
  >,
  index: number,
  patch: Partial<Experience>
) {
  setter((current) =>
    current.map(
      (item, i) =>
        i === index
          ? {
              ...item,
              ...patch,
            }
          : item
    )
  );
}

function updateProject(
  setter: React.Dispatch<
    React.SetStateAction<Project[]>
  >,
  index: number,
  patch: Partial<Project>
) {
  setter((current) =>
    current.map(
      (item, i) =>
        i === index
          ? {
              ...item,
              ...patch,
            }
          : item
    )
  );
}

function updateCertification(
  setter: React.Dispatch<
    React.SetStateAction<Certification[]>
  >,
  index: number,
  patch: Partial<Certification>
) {
  setter((current) =>
    current.map(
      (item, i) =>
        i === index
          ? {
              ...item,
              ...patch,
            }
          : item
    )
  );
}

function updateAchievement(
  setter: React.Dispatch<
    React.SetStateAction<Achievement[]>
  >,
  index: number,
  patch: Partial<Achievement>
) {
  setter((current) =>
    current.map(
      (item, i) =>
        i === index
          ? {
              ...item,
              ...patch,
            }
          : item
    )
  );
}


/* ============================================================
   PROFILE SECTION
============================================================ */

function ProfileSection({
  eyebrow,
  title,
  action,
  children,
}: {
  eyebrow: string;
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-6 rounded-3xl border border-black/10 bg-white p-6 md:p-8">

      <div className="mb-6 flex items-end justify-between gap-4">

        <div>

          <p className="text-xs uppercase tracking-[0.2em] text-gray-400">
            {eyebrow}
          </p>

          <h2 className="mt-1 font-serif text-2xl">
            {title}
          </h2>

        </div>

        {action}

      </div>

      {children}

    </section>
  );
}


/* ============================================================
   FIELD
============================================================ */

function Field({
  label,
  value,
  editing,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  editing: boolean;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <div>

      <label className="mb-2 block text-xs uppercase tracking-wider text-gray-400">
        {label}
      </label>

      {editing ? (

        <input
          value={value}
          onChange={(e) =>
            onChange(
              e.target.value
            )
          }
          placeholder={
            placeholder
          }
          className="w-full rounded-xl border border-black/15 bg-[#fafafa] px-4 py-3 text-sm outline-none focus:border-black focus:bg-white"
        />

      ) : (

        <div className="rounded-xl border border-black/10 bg-[#fafafa] px-4 py-3 text-sm">
          {value || "Not added"}
        </div>

      )}

    </div>
  );
}


/* ============================================================
   INPUT
============================================================ */

function Input({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <div>

      <label className="mb-2 block text-xs uppercase tracking-wider text-gray-400">
        {label}
      </label>

      <input
        value={value}
        onChange={(e) =>
          onChange(
            e.target.value
          )
        }
        placeholder={
          placeholder
        }
        className="w-full rounded-xl border border-black/15 bg-[#fafafa] px-4 py-3 text-sm outline-none focus:border-black focus:bg-white"
      />

    </div>
  );
}


/* ============================================================
   SMALL BUTTON
============================================================ */

function SmallButton({
  onClick,
  children,
}: {
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-full border border-black/15 bg-white px-4 py-2 text-xs font-medium transition hover:bg-black hover:text-white"
    >
      {children}
    </button>
  );
}


/* ============================================================
   DELETE
============================================================ */

function DeleteButton({
  onClick,
}: {
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="text-sm text-red-500 underline underline-offset-4"
    >
      Remove
    </button>
  );
}


/* ============================================================
   EMPTY
============================================================ */

function EmptySection({
  text,
  editing,
  buttonText,
  onAdd,
}: {
  text: string;
  editing: boolean;
  buttonText: string;
  onAdd: () => void;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-black/15 p-7 text-center">

      <p className="text-sm text-gray-500">
        {text}
      </p>

      {editing && (
        <button
          type="button"
          onClick={onAdd}
          className="mt-4 rounded-full bg-black px-5 py-2.5 text-sm font-medium text-white"
        >
          + {buttonText}
        </button>
      )}

    </div>
  );
}