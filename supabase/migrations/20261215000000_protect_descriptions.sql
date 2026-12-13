-- BeSafe: keep report descriptions private.
--
-- Row Level Security limits rows, not columns, so anyone holding the public key
-- could read the description of every approved report through the API.
-- Visitors now get only the columns that the map and statistics use.

-- Also removes leftover DELETE, TRUNCATE, REFERENCES and TRIGGER privileges.
revoke all on public.reports from anon, authenticated;

-- `status` is needed because the site filters by it.
grant select (id, lat, lng, category, who, context, time_of_day, incident_date, status)
on public.reports to anon;

-- Moderators use the `authenticated` role and need every column. Anyone can sign
-- up, so the public policy must not apply to that role: otherwise an ordinary
-- account could still read the descriptions. Moderators keep their own policy,
-- "moderators_read_all_reports". An account without moderator access sees no
-- reports while it is signed in.
grant select on public.reports to authenticated;

drop policy if exists "public can read approved reports" on public.reports;
create policy "public can read approved reports"
on public.reports for select to anon
using (status = 'approved');

notify pgrst, 'reload schema';
