-- EVIDENCE: row-level security and least-privilege policies.
-- Apply to the Supabase project whose schema matches the supplied schema.
-- This migration intentionally protects assessment_questions (the table used
-- by the current application) and also locks down the legacy job_questions table.

begin;

-- ---------------------------------------------------------------------------
-- Trusted helper functions. SECURITY DEFINER avoids policy recursion when a
-- policy needs to check ownership across related tables.
-- ---------------------------------------------------------------------------

create or replace function public.current_profile_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select p.role
  from public.profiles as p
  where p.id = (select auth.uid())
  limit 1;
$$;

create or replace function public.owns_job(target_job_id bigint)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.jobs as j
    where j.id = target_job_id
      and j.company_id = (select auth.uid())
      and public.current_profile_role() = 'company'
  );
$$;

create or replace function public.has_applied_to_job(target_job_id bigint)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.applications as a
    where a.job_id = target_job_id
      and a.candidate_id = (select auth.uid())
  );
$$;

create or replace function public.owns_application(target_application_id bigint)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.applications as a
    where a.id = target_application_id
      and a.candidate_id = (select auth.uid())
      and public.current_profile_role() = 'candidate'
  );
$$;

create or replace function public.company_owns_application(target_application_id bigint)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.applications as a
    join public.jobs as j on j.id = a.job_id
    where a.id = target_application_id
      and j.company_id = (select auth.uid())
      and public.current_profile_role() = 'company'
  );
$$;

create or replace function public.can_submit_assessment_answer(
  target_application_id bigint,
  target_question_id bigint,
  target_candidate_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.applications as a
    join public.assessment_questions as q
      on q.job_id = a.job_id
     and q.id = target_question_id
    where a.id = target_application_id
      and a.candidate_id = (select auth.uid())
      and target_candidate_id = (select auth.uid())
      and a.status = 'applied'
      and public.current_profile_role() = 'candidate'
  );
$$;

create or replace function public.company_can_notify_selected_candidate(
  target_application_id bigint,
  target_user_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.applications as a
    where a.id = target_application_id
      and a.candidate_id = target_user_id
      and a.status = 'selected'
      and public.company_owns_application(a.id)
  );
$$;

revoke all on function public.current_profile_role() from public;
revoke all on function public.owns_job(bigint) from public;
revoke all on function public.has_applied_to_job(bigint) from public;
revoke all on function public.owns_application(bigint) from public;
revoke all on function public.company_owns_application(bigint) from public;
revoke all on function public.can_submit_assessment_answer(bigint, bigint, uuid) from public;
revoke all on function public.company_can_notify_selected_candidate(bigint, uuid) from public;

grant execute on function public.current_profile_role() to authenticated;
grant execute on function public.owns_job(bigint) to authenticated;
grant execute on function public.has_applied_to_job(bigint) to authenticated;
grant execute on function public.owns_application(bigint) to authenticated;
grant execute on function public.company_owns_application(bigint) to authenticated;
grant execute on function public.can_submit_assessment_answer(bigint, bigint, uuid) to authenticated;
grant execute on function public.company_can_notify_selected_candidate(bigint, uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Safe networking/community profile projection. Contact fields (email/phone)
-- are deliberately not exposed through this view.
-- ---------------------------------------------------------------------------

create or replace view public.public_profiles
with (security_invoker = false)
as
select
  id,
  full_name,
  role,
  target_role,
  skills,
  location,
  headline,
  summary,
  years_experience,
  education,
  experience,
  projects,
  certifications,
  achievements,
  links
from public.profiles;

revoke all on public.public_profiles from anon;
grant select on public.public_profiles to authenticated;

-- ---------------------------------------------------------------------------
-- Enable RLS on every application table.
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.jobs enable row level security;
alter table public.job_questions enable row level security;
alter table public.assessment_questions enable row level security;
alter table public.applications enable row level security;
alter table public.assessment_answers enable row level security;
alter table public.evidence enable row level security;
alter table public.community_posts enable row level security;
alter table public.community_replies enable row level security;
alter table public.connections enable row level security;
alter table public.notifications enable row level security;

-- ---------------------------------------------------------------------------
-- Profiles: private rows are visible to their owner and to the company that
-- received that candidate's application. Public networking uses public_profiles.
-- ---------------------------------------------------------------------------

drop policy if exists profiles_select_self_or_applicant_company on public.profiles;
create policy profiles_select_self_or_applicant_company
on public.profiles for select to authenticated
using (
  id = (select auth.uid())
  or (
    role = 'candidate'
    and exists (
      select 1
      from public.applications as a
      join public.jobs as j on j.id = a.job_id
      where a.candidate_id = profiles.id
        and j.company_id = (select auth.uid())
        and public.current_profile_role() = 'company'
    )
  )
);

drop policy if exists profiles_update_self on public.profiles;
create policy profiles_update_self
on public.profiles for update to authenticated
using (id = (select auth.uid()))
with check (id = (select auth.uid()));

-- A user must never be able to promote their own account by editing role.
revoke update on public.profiles from authenticated;
grant update (
  full_name, company_name, target_role, skills, location, phone, headline,
  summary, years_experience, education, experience, projects, certifications,
  achievements, links
) on public.profiles to authenticated;

-- ---------------------------------------------------------------------------
-- Jobs: active vacancies are discoverable; companies manage only their jobs.
-- A candidate can still view a closed vacancy they previously applied to.
-- ---------------------------------------------------------------------------

drop policy if exists jobs_select_active_or_owner_or_applicant on public.jobs;
create policy jobs_select_active_or_owner_or_applicant
on public.jobs for select to authenticated
using (
  status = 'active'
  or company_id = (select auth.uid())
  or public.has_applied_to_job(id)
);

drop policy if exists jobs_insert_company_owner on public.jobs;
create policy jobs_insert_company_owner
on public.jobs for insert to authenticated
with check (
  company_id = (select auth.uid())
  and public.current_profile_role() = 'company'
);

drop policy if exists jobs_update_company_owner on public.jobs;
create policy jobs_update_company_owner
on public.jobs for update to authenticated
using (public.owns_job(id))
with check (public.owns_job(id));

drop policy if exists jobs_delete_company_owner on public.jobs;
create policy jobs_delete_company_owner
on public.jobs for delete to authenticated
using (public.owns_job(id));

-- ---------------------------------------------------------------------------
-- Assessment questions: hiring company manages them; applicants can read them.
-- ---------------------------------------------------------------------------

drop policy if exists assessment_questions_select_owner_or_applicant on public.assessment_questions;
create policy assessment_questions_select_owner_or_applicant
on public.assessment_questions for select to authenticated
using (
  public.owns_job(job_id)
  or public.has_applied_to_job(job_id)
);

drop policy if exists assessment_questions_insert_owner on public.assessment_questions;
create policy assessment_questions_insert_owner
on public.assessment_questions for insert to authenticated
with check (public.owns_job(job_id));

drop policy if exists assessment_questions_update_owner on public.assessment_questions;
create policy assessment_questions_update_owner
on public.assessment_questions for update to authenticated
using (public.owns_job(job_id))
with check (public.owns_job(job_id));

drop policy if exists assessment_questions_delete_owner on public.assessment_questions;
create policy assessment_questions_delete_owner
on public.assessment_questions for delete to authenticated
using (public.owns_job(job_id));

-- Lock down the legacy table as well; current application code uses
-- assessment_questions, not job_questions.
drop policy if exists job_questions_select_owner_or_applicant on public.job_questions;
create policy job_questions_select_owner_or_applicant
on public.job_questions for select to authenticated
using (
  public.owns_job(job_id)
  or public.has_applied_to_job(job_id)
);

drop policy if exists job_questions_manage_owner on public.job_questions;
create policy job_questions_manage_owner
on public.job_questions for all to authenticated
using (public.owns_job(job_id))
with check (public.owns_job(job_id));

-- ---------------------------------------------------------------------------
-- Applications: candidate owns their row; company can access applications
-- submitted to jobs it owns. Candidate may only move applied -> assessment.
-- ---------------------------------------------------------------------------

drop policy if exists applications_select_candidate_or_company on public.applications;
create policy applications_select_candidate_or_company
on public.applications for select to authenticated
using (
  candidate_id = (select auth.uid())
  or public.owns_job(job_id)
);

drop policy if exists applications_insert_candidate on public.applications;
create policy applications_insert_candidate
on public.applications for insert to authenticated
with check (
  candidate_id = (select auth.uid())
  and status = 'applied'
  and public.current_profile_role() = 'candidate'
  and exists (
    select 1
    from public.jobs as j
    where j.id = applications.job_id
      and j.status = 'active'
  )
);

drop policy if exists applications_candidate_submit_assessment on public.applications;
create policy applications_candidate_submit_assessment
on public.applications for update to authenticated
using (
  candidate_id = (select auth.uid())
  and status = 'applied'
  and public.current_profile_role() = 'candidate'
)
with check (
  candidate_id = (select auth.uid())
  and status = 'assessment'
  and public.current_profile_role() = 'candidate'
);

drop policy if exists applications_company_update on public.applications;
create policy applications_company_update
on public.applications for update to authenticated
using (public.owns_job(job_id))
with check (public.owns_job(job_id));

revoke update on public.applications from authenticated;
grant update (status) on public.applications to authenticated;

-- ---------------------------------------------------------------------------
-- Assessment answers: candidates submit their own answers; the hiring company
-- may read answers for its applicants. No client-side update/delete.
-- ---------------------------------------------------------------------------

drop policy if exists assessment_answers_select_candidate_or_company on public.assessment_answers;
create policy assessment_answers_select_candidate_or_company
on public.assessment_answers for select to authenticated
using (
  public.owns_application(application_id)
  or public.company_owns_application(application_id)
);

drop policy if exists assessment_answers_insert_candidate on public.assessment_answers;
create policy assessment_answers_insert_candidate
on public.assessment_answers for insert to authenticated
with check (
  public.can_submit_assessment_answer(application_id, question_id, candidate_id)
);

-- ---------------------------------------------------------------------------
-- Evidence is read-only to authenticated users. The server evaluation route
-- uses the service-role key for writes after verifying the candidate session.
-- ---------------------------------------------------------------------------

drop policy if exists evidence_select_candidate_or_company on public.evidence;
create policy evidence_select_candidate_or_company
on public.evidence for select to authenticated
using (
  public.owns_application(application_id)
  or public.company_owns_application(application_id)
);

-- ---------------------------------------------------------------------------
-- Community: authenticated members can read; authors manage their own content.
-- ---------------------------------------------------------------------------

drop policy if exists community_posts_select_authenticated on public.community_posts;
create policy community_posts_select_authenticated
on public.community_posts for select to authenticated
using (true);

drop policy if exists community_posts_insert_author on public.community_posts;
create policy community_posts_insert_author
on public.community_posts for insert to authenticated
with check (
  author_id = (select auth.uid())
  and public.current_profile_role() in ('candidate', 'company')
);

drop policy if exists community_posts_update_author on public.community_posts;
create policy community_posts_update_author
on public.community_posts for update to authenticated
using (author_id = (select auth.uid()))
with check (author_id = (select auth.uid()));

drop policy if exists community_posts_delete_author on public.community_posts;
create policy community_posts_delete_author
on public.community_posts for delete to authenticated
using (author_id = (select auth.uid()));

revoke update on public.community_posts from authenticated;
grant update (title, content, category) on public.community_posts to authenticated;

drop policy if exists community_replies_select_authenticated on public.community_replies;
create policy community_replies_select_authenticated
on public.community_replies for select to authenticated
using (true);

drop policy if exists community_replies_insert_author on public.community_replies;
create policy community_replies_insert_author
on public.community_replies for insert to authenticated
with check (
  author_id = (select auth.uid())
  and exists (
    select 1
    from public.community_posts as p
    where p.id = community_replies.post_id
  )
);

drop policy if exists community_replies_update_author on public.community_replies;
create policy community_replies_update_author
on public.community_replies for update to authenticated
using (author_id = (select auth.uid()))
with check (author_id = (select auth.uid()));

drop policy if exists community_replies_delete_author on public.community_replies;
create policy community_replies_delete_author
on public.community_replies for delete to authenticated
using (author_id = (select auth.uid()));

revoke update on public.community_replies from authenticated;
grant update (content) on public.community_replies to authenticated;

-- ---------------------------------------------------------------------------
-- Connections: participants can see/delete their connection; only the
-- recipient can accept a pending request.
-- ---------------------------------------------------------------------------

drop policy if exists connections_select_participant on public.connections;
create policy connections_select_participant
on public.connections for select to authenticated
using (
  requester_id = (select auth.uid())
  or receiver_id = (select auth.uid())
);

drop policy if exists connections_insert_requester on public.connections;
create policy connections_insert_requester
on public.connections for insert to authenticated
with check (
  requester_id = (select auth.uid())
  and receiver_id <> (select auth.uid())
  and status = 'pending'
);

drop policy if exists connections_accept_receiver on public.connections;
create policy connections_accept_receiver
on public.connections for update to authenticated
using (
  receiver_id = (select auth.uid())
  and status = 'pending'
)
with check (
  receiver_id = (select auth.uid())
  and status = 'accepted'
);

drop policy if exists connections_delete_participant on public.connections;
create policy connections_delete_participant
on public.connections for delete to authenticated
using (
  requester_id = (select auth.uid())
  or receiver_id = (select auth.uid())
);

revoke update on public.connections from authenticated;
grant update (status) on public.connections to authenticated;

-- ---------------------------------------------------------------------------
-- Notifications: recipient reads/marks read; company may create a selection
-- notification only for a candidate selected on one of its own jobs.
-- ---------------------------------------------------------------------------

drop policy if exists notifications_select_recipient on public.notifications;
create policy notifications_select_recipient
on public.notifications for select to authenticated
using (user_id = (select auth.uid()));

drop policy if exists notifications_update_recipient on public.notifications;
create policy notifications_update_recipient
on public.notifications for update to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

drop policy if exists notifications_insert_selection_by_company on public.notifications;
create policy notifications_insert_selection_by_company
on public.notifications for insert to authenticated
with check (
  type = 'selection'
  and related_application_id is not null
  and public.company_can_notify_selected_candidate(
    related_application_id,
    user_id
  )
);

revoke update on public.notifications from authenticated;
grant update (is_read) on public.notifications to authenticated;

commit;
