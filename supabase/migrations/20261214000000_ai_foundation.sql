-- BeSafe AI foundation. Additive migration: existing report and moderation flows remain authoritative.
create table if not exists public.ai_report_analyses (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.reports(id) on delete cascade,
  moderator_id uuid not null references auth.users(id) on delete restrict,
  model_version text not null,
  summary text not null,
  privacy_flags jsonb not null default '[]'::jsonb,
  review_flags jsonb not null default '[]'::jsonb,
  suggested_next_step text not null,
  created_at timestamptz not null default now()
);
create index if not exists idx_ai_report_analyses_report_created
  on public.ai_report_analyses(report_id, created_at desc);
alter table public.ai_report_analyses enable row level security;
revoke all on public.ai_report_analyses from public, anon, authenticated;
grant select on public.ai_report_analyses to authenticated;
drop policy if exists "moderators_read_ai_report_analyses" on public.ai_report_analyses;
create policy "moderators_read_ai_report_analyses"
on public.ai_report_analyses for select to authenticated
using (exists(select 1 from public.moderators m where m.user_id=(select auth.uid())));
-- Writes are performed only by the server-side service role in the Edge Function.
-- No public chat transcript table is created by design.
