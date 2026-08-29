# EVIDENCE — Hire with Evidence

## 1. Project Title
**EVIDENCE — Evidence-Based Job Search & Hiring Platform**

## 2. Brief One-Line Summary
A unified job-search and hiring platform where companies create jobs and role-specific assessments, candidates maintain a resume-equivalent profile and submit answers, and AI analyzes those answers against the job context to produce inspectable evidence scores for recruiters.

## 3. Overview
The modern job-search experience is fragmented across job boards, application portals, professional profiles, interview-preparation tools, communities, and networking platforms. EVIDENCE combines these activities into one ecosystem.

The platform has two primary portals:

### Candidate Portal
Candidates can:
- Discover and search jobs.
- View job requirements.
- Apply for jobs.
- Build and edit a resume-equivalent professional profile.
- Add skills, education, experience, projects, certifications, achievements, and professional links.
- Take role-specific assessments.
- View assessment/evidence scores.
- Inspect their evidence.
- Use an AI Job Assistant to understand a role, prepare, and compare their profile with the job.
- Participate in Community discussions.
- Network with recruiters and professionals.
- Receive hiring notifications.

### Company / Recruiter Portal
Companies can:
- Create and publish jobs.
- Define role requirements and required skills.
- Create exactly three assessment questions for each job.
- Enter expected-answer guidance / evaluation criteria.
- Receive and review applications.
- View candidate profiles.
- Inspect assessment evidence.
- Compare candidates using evidence scores.
- Select a candidate.
- Trigger an in-app notification to the selected candidate.

---

## 4. Problem Statement
Candidates often switch between multiple platforms for:
- Finding jobs
- Maintaining a professional profile
- Applying
- Preparing for interviews
- Asking career questions
- Networking

Recruiters separately manage:
- Job postings
- Applications
- Candidate profiles
- Assessments
- Hiring communication

This creates context switching and makes it difficult to verify what a candidate can actually do.

EVIDENCE addresses this by connecting the full job-search and hiring journey in one platform.

---

## 5. Core Idea
> **Don't just show what a candidate claims. Show evidence of what they can actually do.**

The platform connects:

**Candidate Profile + Job Requirements + Role-Specific Assessment + Candidate Answers + AI Analysis = Evidence**

Instead of relying only on a resume, recruiters can inspect evidence produced from questions designed specifically for the role.

---

## 6. Innovation
EVIDENCE is not intended to recreate LinkedIn, Indeed, Naukri, or Glassdoor.

Its primary innovation is the **evidence layer** between candidate ability and recruiter decisions.

For each job:
1. The company defines the role.
2. The company defines three assessment questions.
3. The company provides expected-answer guidance / evaluation criteria.
4. The candidate answers the questions.
5. AI analyzes the answers in the context of the specific job.
6. The system generates per-question evidence scores.
7. The scores form an overall evidence score.
8. Recruiters can inspect the evidence before selecting a candidate.

Example demo comparison:
- Strong candidate: **10.0/10**
- Weaker candidate: **3.3/10**

This demonstrates why evidence can be more informative than a resume alone.

---

## 7. AI Usage
The project uses **Google Gemini API** for AI-powered analysis.

The evaluator receives relevant context such as:
- Job title
- Job description
- Required skills
- Candidate profile
- Candidate experience/projects/education
- Assessment questions
- Expected-answer guidance
- Candidate answers

The AI then evaluates:
- Technical correctness
- Relevance
- Practical understanding
- Reasoning quality
- Completeness
- Alignment with role requirements
- Important gaps

### Important clarification
The system does **not train a new AI model from scratch** for every company.

Instead, the application uses a generative AI model with role-specific prompts and context. The result is a **role-aware evaluation**, not model retraining.

---

## 8. System Architecture

```text
                         EVIDENCE
                            |
              +-------------+-------------+
              |                           |
        CANDIDATE PORTAL            COMPANY PORTAL
              |                           |
       +------+-------+             +-----+------+
       |              |             |            |
    Profile          Jobs        Job Posting   Applicants
       |              |             |            |
    Projects         Apply       Questions   Profile Review
       |              |             |            |
   Assessment -------+------------+--------> Evidence Review
       |
   Candidate Answers
       |
       v
   Gemini AI Evaluation
       |
       v
 Question-Level Scores
       |
       v
 Overall Evidence Score
       |
       +----------------------+
       |                      |
       v                      v
Candidate Dashboard      Recruiter Dashboard
       |                      |
 Notifications           Select Candidate
       |                      |
       +-----------> Notification
```

---

## 9. Technology Stack

### Frontend
- Next.js
- React
- TypeScript
- Tailwind CSS

### Backend / Database
- Supabase
- PostgreSQL
- Supabase Authentication
- Row Level Security (RLS)

### AI
- Google Gemini API
- Prompt-based role-specific evaluation
- AI Job Assistant

### Development
- VS Code
- Git / GitHub
- Browser developer tools

---

## 10. Data / Dataset
The project does not depend on a public ML dataset.

Instead, it uses structured application data.

### Company-defined data
- Job title
- Job description
- Location
- Work type
- Experience
- Salary
- Required skills
- Assessment questions
- Expected-answer guidance / evaluation criteria

### Candidate-defined data
- Name
- Email
- Target role
- Location
- Summary
- Skills
- Experience
- Education
- Projects
- Certifications
- Achievements
- GitHub
- LinkedIn
- Portfolio
- Other professional links
- Assessment answers

### Generated evidence
- Application
- Question
- Score
- Evidence strength
- Overall evidence score

---

## 11. Core Data Entities

### Profiles
Stores candidate and company identity and professional information.

### Jobs
Stores company-created jobs and job requirements.

### Applications
Connects candidates to jobs and tracks progress.

Typical lifecycle:

```text
applied
   ↓
assessment
   ↓
evaluated
   ↓
selected
```

### Assessments / Questions
Stores role-specific questions configured by the company.

### Evidence
Stores evaluation results for candidate answers.

Conceptually:

```text
Application
   |
   +--> Question 1 --> Score
   |
   +--> Question 2 --> Score
   |
   +--> Question 3 --> Score
                      |
                      v
              Overall Evidence Score
```

### Notifications
Stores candidate-facing hiring updates.

### Community / Networking
Supports discussions and professional connections.

---

## 12. Candidate Workflow

```text
Sign up
   ↓
Complete profile
   ↓
Discover jobs
   ↓
Open a job
   ↓
Use AI Job Assistant
   ↓
Apply
   ↓
Take assessment
   ↓
Submit answers
   ↓
AI evaluation
   ↓
Evidence score
   ↓
View evidence
   ↓
Recruiter review
   ↓
Selection / other decision
   ↓
Notification
```

---

## 13. Company Workflow

```text
Sign up as company
   ↓
Company dashboard
   ↓
Create job
   ↓
Enter role requirements
   ↓
Create 3 assessment questions
   ↓
Enter expected-answer guidance
   ↓
Publish
   ↓
Receive applications
   ↓
Review candidates
   ↓
View profile
   ↓
Inspect evidence
   ↓
Select candidate
   ↓
Notification sent
```

---

## 14. Assessment Method
Each job uses exactly three role-specific questions.

Three questions provide a balance between:
- Evaluation quality
- Candidate effort
- Recruiter review time
- Simple product experience

Questions can cover multiple dimensions of the role.

### Frontend example
1. Component architecture
2. Performance/debugging
3. API integration and state handling

### Backend example
1. API architecture
2. Database optimization
3. Concurrency / data consistency

---

## 15. AI Job Assistant
Candidates can ask:
- Explain this role to me.
- What should I prepare?
- How does my profile match?

The assistant uses the actual job and candidate information, making the response personalized instead of generic.

---

## 16. Resume-Equivalent Profile
The platform is designed so the candidate profile can function as a resume equivalent.

It contains:
- Basic information
- Professional summary
- Target role
- Skills
- Education
- Experience
- Projects
- Certifications
- Achievements
- Professional links

The recruiter can open the profile directly from an application.

---

## 17. Community
The community module allows candidates and professionals to:
- Ask questions
- Share interview experiences
- Discuss roles
- Discuss companies
- Discuss projects
- Discuss career decisions
- Reply to posts

The goal is to reduce the need to leave the platform for career discussions.

---

## 18. Networking
The networking module connects:
- Candidates
- Recruiters
- Professionals

Users can:
- Discover profiles
- View professional information
- Send connection requests
- Accept or decline requests
- Build professional relationships

---

## 19. Notifications
When a recruiter selects a candidate:

```text
Recruiter selects candidate
        ↓
Application status = selected
        ↓
Notification is created
        ↓
Candidate dashboard displays update
        ↓
Candidate opens Notifications
        ↓
Candidate views application
```

Example:

> **You have been selected!**

The application detail page then shows:

```text
Frontend Engineer
SELECTED

Evidence
10.0 /10
```

---

## 20. Candidate Dashboard
The candidate dashboard includes:
- Job matches
- Applications
- Assessments
- Evidence score
- Profile strength
- Recent applications
- Notifications
- Selected application status

Example:

```text
Job Matches       2
Applications      1
Assessments       1
Evidence Score    10.0/10
Profile Strength  100%
```

---

## 21. Recruiter Dashboard
The recruiter dashboard includes:
- Active jobs
- Applications
- Unique candidates
- Evidence reviewed
- Candidate scores
- Selected candidates

Example:

```text
Applications      3
Candidates        3
Evaluated         3
Selected          1
Average Score     7.8/10
```

---

## 22. Evidence View
The evidence view exposes the reasoning behind the score.

Example:

```text
Frontend Developer
Overall evidence score: 10.0 / 10

Question 1: 10.0 / 10
Question 2: 10.0 / 10
Question 3: 10.0 / 10
```

A weaker candidate can show a substantially lower result such as **3.3/10**.

This makes the hiring signal inspectable rather than a black-box candidate ranking.

---

## 23. Demo Scenario

### Company
**PixelForge Technologies**

### Recruiter
**Meera Iyer**

### Job
**Frontend Engineer**

- Location: Chennai, India
- Work type: Hybrid
- Experience: 0–2 years
- Salary: ₹6–10 LPA

### Required skills

```text
React
JavaScript
TypeScript
HTML
CSS
Tailwind CSS
Node.js
Express.js
REST APIs
SQL
PostgreSQL
Git
GitHub
```

### Candidate
**Rathi S.**

Target direction:
**Web Developer / Full-Stack Web Developer**

Relevant skills:

```text
React
JavaScript
TypeScript
HTML
CSS
Node.js
Express.js
REST APIs
SQL
PostgreSQL
Git
GitHub
```

### Demo assessment
The assessment can cover:
1. Scalable REST API / component architecture
2. Database or application performance
3. Concurrent database updates / reliability

---

## 24. Representative Result

A complete demo can show:

```text
Candidate A
10.0/10
Strong evidence

Candidate B
3.3/10
Weak evidence
```

The recruiter then:
1. Opens Rathi's profile.
2. Inspects her evidence.
3. Selects her.
4. The application changes to `selected`.
5. A notification is created.
6. Rathi sees the selection notification.
7. Rathi opens the exact application.

---

## 25. How to Run This Project

### Prerequisites
Install:
- Node.js
- npm
- Git

You also need:
- A Supabase project
- A Gemini API key

### Install dependencies

```bash
npm install
```

### Environment variables

Create:

```text
.env.local
```

Example:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key

GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=your_configured_gemini_model
```

Never commit `.env.local` or API keys to GitHub.

### Run locally

```bash
npm run dev
```

Open:

```text
http://localhost:3000
```

---

## 26. Supabase Configuration
The application requires database policies that keep candidate and company data separated.

Examples:
- Candidates can manage their own profile.
- Candidates can create their own applications.
- Candidates can view their own applications.
- Companies can view applications belonging to their jobs.
- Companies can update applications belonging to their jobs.
- Candidates can view their own notifications.
- Candidates can mark their own notifications as read.

Row Level Security is used to enforce these permissions.

---

## 27. Key Insights

### Resumes are useful but incomplete
A resume summarizes experience but does not necessarily demonstrate how well a candidate reasons about a role-specific problem.

### Evidence should be role-specific
The same question should not be used blindly for every job. Companies define what matters for their own role.

### Recruiters need inspectable signals
An overall number is more useful when the underlying questions and evidence can be opened.

### AI is most useful when grounded in context
The evaluator receives job and candidate context rather than evaluating answers in isolation.

### Hiring is an end-to-end workflow
Discovery, profile building, preparation, application, assessment, networking, communication, and hiring decisions are connected.

---

## 28. Results & Conclusion
The prototype demonstrates an end-to-end workflow covering:

- Job posting
- Job discovery
- Applications
- Professional profiles
- Role-specific assessments
- AI evaluation
- Evidence scores
- Recruiter candidate review
- Candidate selection
- Notifications
- Community discussions
- Professional networking

The central result is the transition from:

```text
Resume-based hiring
        ↓
Evidence-based hiring
```

The candidate is represented by more than a resume, and the recruiter has more than a resume to make a decision.

---

## 29. Future Work

Potential extensions:

1. More explainable AI scoring showing which answer elements contributed to the score.
2. Automated skill-gap recommendations.
3. PDF resume export from the profile.
4. Coding challenges and MCQs.
5. Portfolio / GitHub verification.
6. Interview scheduling and structured interview feedback.
7. Real-time notifications.
8. Candidate comparison dashboards.
9. AI-powered explainable job matching.
10. Personalized learning and career recommendations.

---
## 30. System Design Principles

EVIDENCE follows several practical system design principles:

### 1. Role-Based Access Control
The platform separates candidate and company workflows using authenticated user roles. Candidates and recruiters receive different dashboards, actions, and data access.

### 2. Authentication and Authorization
Supabase Authentication is used for user identity, while authorization is enforced through application-level role checks and PostgreSQL Row Level Security policies.

### 3. Separation of Concerns
The frontend handles presentation and user interaction, Supabase handles persistent application data and authentication, and Next.js API routes handle server-side AI integration.

### 4. Persistent Application State
Important business states such as application status, evaluation status, candidate selection, and notifications are stored in the database rather than relying only on client-side state.

### 5. Database-Level Security
Row Level Security ensures that users can access or modify only the records they are authorized to access. For example, a company can manage applications associated with its own jobs.

### 6. External Service Integration
The AI evaluation layer is separated from the user interface and communicates with the Gemini API through a backend API route.

### 7. Event-Driven Workflow
A recruiter selection triggers a sequence of persistent state changes: the application status becomes `selected`, a notification is generated, and the candidate can view the resulting update.

### 8. Modular Feature Architecture
Candidate profiles, jobs, applications, evidence, community, networking, and notifications are implemented as separate feature areas, allowing the platform to be extended independently.

## 31. Project Credits

Project:EVIDENCE — Hire with Evidence

Developed by: Rathi S
Contact: rathi25110290@snuchennai.edu.in

Built with:Next.js, React, TypeScript, Tailwind CSS, Supabase/PostgreSQL, and Google Gemini API.
