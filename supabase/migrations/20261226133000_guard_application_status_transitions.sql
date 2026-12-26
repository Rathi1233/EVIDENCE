-- Enforce legal application status transitions even when a caller has
-- UPDATE permission on the status column. RLS answers "which row"; this trigger
-- answers "which state transition is allowed".

begin;

create or replace function public.guard_application_status_transition()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller_role text;
  job_company_id uuid;
begin
  -- Trusted server-side evaluation uses the service-role key only after the
  -- API route verifies the candidate's session and application ownership.
  if coalesce(auth.role(), '') = 'service_role' then
    return new;
  end if;

  if new.status is not distinct from old.status then
    return new;
  end if;

  caller_role := public.current_profile_role();

  if caller_role = 'candidate' then
    if old.candidate_id <> auth.uid()
       or old.status <> 'applied'
       or new.status <> 'assessment' then
      raise exception 'Candidates may only submit their own assessment once.'
        using errcode = '42501';
    end if;

    return new;
  end if;

  if caller_role = 'company' then
    select j.company_id
      into job_company_id
    from public.jobs as j
    where j.id = old.job_id;

    if job_company_id <> auth.uid()
       or old.status <> 'evaluated'
       or new.status not in ('selected', 'rejected') then
      raise exception 'Companies may only select or reject evaluated applicants for their own jobs.'
        using errcode = '42501';
    end if;

    return new;
  end if;

  raise exception 'Not authorised to change application status.'
    using errcode = '42501';
end;
$$;

drop trigger if exists applications_guard_status_transition
on public.applications;

create trigger applications_guard_status_transition
before update of status on public.applications
for each row
execute function public.guard_application_status_transition();

commit;
