-- BeSafe: moderators can edit the description of a pending report to remove
-- personal data before approval.
--
-- The previous text is deliberately NOT kept anywhere: storing it would keep the
-- personal data that was just removed. Only the fact of the edit is logged.

alter table public.moderation_log
  drop constraint if exists moderation_log_action_check;
alter table public.moderation_log
  add constraint moderation_log_action_check
  check (action in ('approved', 'rejected', 'edited'));

create or replace function public.edit_report_description(
  p_report_id uuid,
  p_description text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_moderator_id uuid := auth.uid();
  v_status text;
  v_old text;
  v_new text := nullif(pg_catalog.btrim(p_description), '');
begin
  if v_moderator_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  if not exists (select 1 from public.moderators m where m.user_id = v_moderator_id) then
    raise exception 'Moderator access required' using errcode = '42501';
  end if;

  if pg_catalog.char_length(v_new) > 1000 then
    raise exception 'Description must not exceed 1000 characters' using errcode = '22023';
  end if;

  select r.status, r.description into v_status, v_old
  from public.reports r
  where r.id = p_report_id
  for update;

  if not found then
    raise exception 'Report not found' using errcode = 'P0002';
  end if;

  if v_status <> 'pending' then
    raise exception 'Only pending reports can be edited' using errcode = '55000';
  end if;

  if v_new is distinct from v_old then
    update public.reports set description = v_new where id = p_report_id;
    insert into public.moderation_log (report_id, moderator_id, action)
    values (p_report_id, v_moderator_id, 'edited');
  end if;

  return pg_catalog.jsonb_build_object('report_id', p_report_id, 'description', v_new);
end;
$$;

revoke all on function public.edit_report_description(uuid, text) from public, anon, authenticated;
grant execute on function public.edit_report_description(uuid, text) to authenticated;

notify pgrst, 'reload schema';
