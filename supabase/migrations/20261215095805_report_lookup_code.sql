-- A short code a student gets when they send a report, to look up their teacher's grade later without an account.
-- The student's browser makes the code (8 characters, with no 0/O or 1/I: about 10^12 choices) and sends it with
-- the report. Looking a code up returns only that report's title, date, grade and remarks, never the work itself.
-- The database advisor warns that anyone may call report_grade; that is on purpose, as students have no accounts.

alter table public.reports
  add column lookup_code text unique check (lookup_code ~ '^[A-HJ-NP-Z2-9]{8}$');

grant insert (lookup_code) on public.reports to anon, authenticated;

create function public.report_grade(code text)
returns table (title text, student_name text, received_at timestamptz, status text, grade_score text, teacher_remarks text, graded_at timestamptz)
language sql stable security definer set search_path = ''
as $$
  select r.title, r.student_name, r.received_at, r.status, r.grade_score, r.teacher_remarks, r.graded_at
  from public.reports r
  where r.lookup_code = upper(regexp_replace(coalesce(code, ''), '[^A-Za-z0-9]', '', 'g'));
$$;
revoke execute on function public.report_grade(text) from public;
grant execute on function public.report_grade(text) to anon, authenticated;
