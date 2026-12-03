-- BeSafe: captcha step.
-- Reports are now saved only by the Edge Function `submit-report`, which checks
-- the captcha first. The function writes with the service_role, so the privacy
-- trigger must cover that role too. Direct inserts from the browser are closed.
-- Run this AFTER the function is deployed and the frontend is updated.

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

-- Close the temporary direct-insert path
drop policy if exists "public can add pending reports" on public.reports;
revoke insert on public.reports from anon, authenticated;
