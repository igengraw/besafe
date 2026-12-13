-- BeSafe: base schema for anonymous reports.
--
-- The original file was never committed. This one was rebuilt on 2026-12-13
-- from the structure of the live database, so a new project can be created from
-- the repository. For NEW databases only: where `reports` already exists it stops
-- with an error on purpose, because running it again would undo the access rules
-- tightened by later migrations.

create table public.reports (
  id            uuid primary key default gen_random_uuid(),
  lat           double precision not null check (lat >= -90 and lat <= 90),
  lng           double precision not null check (lng >= -180 and lng <= 180),
  category      text not null check (category in (
                  'harassment', 'stalking', 'threat', 'physical', 'emotional',
                  'drink_spiking', 'sexual_violence', 'unsafe', 'other')),
  who           text check (who in ('known', 'unknown')),
  context       text check (context in (
                  'home', 'public_space', 'transport', 'workplace', 'school_university',
                  'leisure_nightlife', 'relationship', 'online', 'medical', 'other')),
  motivation    text check (motivation in (
                  'misogyny', 'queerphobia', 'transphobia', 'racism', 'ableism', 'ageism',
                  'abuse_of_power', 'personal_conflict', 'none', 'other')),
  incident_date date not null default current_date check (incident_date <= current_date + 1),
  time_of_day   text check (time_of_day in ('morning', 'afternoon', 'evening', 'night')),
  description   text check (char_length(description) <= 1000),
  lang          text check (lang in ('en', 'ru', 'kk')),
  status        text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_day   date not null default current_date
);

create index reports_status_date_idx
  on public.reports (status, incident_date);

-- Privacy trigger: forces "pending", keeps only the day of creation and shifts
-- the point, so the original position is never stored.
create or replace function public.prepare_report()
returns trigger
language plpgsql
as $$
declare
  dist double precision;
  ang  double precision;
begin
  if current_user in ('anon', 'authenticated', 'service_role') then
    new.status      := 'pending';
    new.created_day := current_date;
    dist := 200 + random() * 100;      -- 200 to 300 metres
    ang  := random() * 2 * pi();       -- random direction
    new.lat := new.lat + (dist * cos(ang)) / 111320.0;
    new.lng := new.lng + (dist * sin(ang)) / (111320.0 * cos(radians(new.lat)));
  end if;
  return new;
end;
$$;

create trigger reports_prepare
before insert on public.reports
for each row execute function public.prepare_report();

-- Access: the public may read approved reports only.
alter table public.reports enable row level security;

grant select on public.reports to anon, authenticated;
grant all on public.reports to service_role;

create policy "public can read approved reports"
on public.reports for select to anon, authenticated
using (status = 'approved');
