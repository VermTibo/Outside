begin;
create table public.outside_progress (
  user_id uuid primary key references auth.users(id) on delete cascade,
  xp bigint not null default 0 check (xp between 0 and 9007199254740991),
  level bigint generated always as (xp / 60) stored,
  photo_day text, quiz_day text, evening_day text,
  legacy_imported boolean not null default false,
  updated_at timestamptz not null default now()
);
create table public.outside_progress_events (
  user_id uuid not null references auth.users(id) on delete cascade,
  id uuid not null,
  kind text not null check (kind in ('photo', 'quiz', 'evening', 'break')),
  reward_day text not null,
  occurred_at timestamptz not null,
  primary key (user_id, id)
);
create unique index outside_progress_daily_reward
  on public.outside_progress_events(user_id, kind, reward_day) where kind <> 'break';
alter table public.outside_progress enable row level security;
alter table public.outside_progress_events enable row level security;
revoke all on public.outside_progress, public.outside_progress_events from anon, authenticated;
grant select on public.outside_progress to authenticated;
create policy "Read own Sunny progress" on public.outside_progress
  for select to authenticated using ((select auth.uid()) = user_id);
-- No direct writes or event-table access: the RPC owns reward calculation.
create function public.sync_my_progress(
  p_expected_user_id uuid, p_events jsonb default '[]'::jsonb, p_legacy jsonb default null
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  owner_id uuid := auth.uid();
  progress public.outside_progress%rowtype;
  event jsonb; event_kind text; event_day text; event_time timestamptz;
  local_time timestamp; offset_minutes integer; points integer; added integer;
  field text; old_day text;
begin
  if owner_id is null or owner_id is distinct from p_expected_user_id then
    raise exception 'Sign in to the matching account.' using errcode = '42501';
  end if;
  if p_events is null or jsonb_typeof(p_events) <> 'array' or jsonb_array_length(p_events) > 100 then
    raise exception 'Invalid reward batch.' using errcode = '22023';
  end if;
  insert into public.outside_progress(user_id) values (owner_id) on conflict do nothing;
  select * into progress from public.outside_progress where user_id = owner_id for update;
  -- Import the old device-only baseline once. Never reduce or add it twice.
  if p_legacy is not null and not progress.legacy_imported then
    if p_legacy->>'version' is distinct from '2' or coalesce(p_legacy->>'xp', '') !~ '^[0-9]{1,15}$' then
      raise exception 'Invalid previous progress.' using errcode = '22023';
    end if;
    progress.xp := greatest(progress.xp, (p_legacy->>'xp')::bigint);
    foreach field in array array['photo', 'quiz', 'evening'] loop
      old_day := p_legacy->>(field || 'Day');
      if old_day ~ '^[0-9]{4}-(0|[1-9]|1[01])-([1-9]|[12][0-9]|3[01])$' then
        insert into public.outside_progress_events(user_id, id, kind, reward_day, occurred_at)
          values (owner_id, gen_random_uuid(), field, old_day, now()) on conflict do nothing;
        if field = 'photo' and (progress.photo_day is null or string_to_array(old_day, '-')::int[] > string_to_array(progress.photo_day, '-')::int[]) then progress.photo_day := old_day; end if;
        if field = 'quiz' and (progress.quiz_day is null or string_to_array(old_day, '-')::int[] > string_to_array(progress.quiz_day, '-')::int[]) then progress.quiz_day := old_day; end if;
        if field = 'evening' and (progress.evening_day is null or string_to_array(old_day, '-')::int[] > string_to_array(progress.evening_day, '-')::int[]) then progress.evening_day := old_day; end if;
      end if;
    end loop;
    progress.legacy_imported := true;
  end if;
  for event in select value from jsonb_array_elements(p_events) loop
    event_kind := event->>'kind';
    points := case event_kind when 'photo' then 40 when 'quiz' then 20 when 'evening' then 30 when 'break' then 30 else null end;
    event_time := (event->>'occurredAt')::timestamptz;
    offset_minutes := (event->>'offsetMinutes')::integer;
    if points is null or event_time is null or not isfinite(event_time)
      or event_time > now() + interval '5 minutes'
      or offset_minutes is null or offset_minutes not between -840 and 840 then
      raise exception 'Invalid reward.' using errcode = '22023';
    end if;
    local_time := event_time at time zone 'UTC' - offset_minutes * interval '1 minute';
    -- Preserve the existing device calendar convention (month 0–11).
    event_day := extract(year from local_time)::int || '-' || (extract(month from local_time)::int - 1) || '-' || extract(day from local_time)::int;
    if event->>'day' is distinct from event_day or (event_kind = 'evening' and extract(hour from local_time) < 18) then
      raise exception 'Invalid reward day.' using errcode = '22023';
    end if;
    insert into public.outside_progress_events(user_id, id, kind, reward_day, occurred_at)
      values (owner_id, (event->>'id')::uuid, event_kind, event_day, event_time) on conflict do nothing;
    get diagnostics added = row_count;
    if added = 1 then progress.xp := progress.xp + points; end if;
    if event_kind = 'photo' and (progress.photo_day is null or string_to_array(event_day, '-')::int[] > string_to_array(progress.photo_day, '-')::int[]) then progress.photo_day := event_day; end if;
    if event_kind = 'quiz' and (progress.quiz_day is null or string_to_array(event_day, '-')::int[] > string_to_array(progress.quiz_day, '-')::int[]) then progress.quiz_day := event_day; end if;
    if event_kind = 'evening' and (progress.evening_day is null or string_to_array(event_day, '-')::int[] > string_to_array(progress.evening_day, '-')::int[]) then progress.evening_day := event_day; end if;
  end loop;
  update public.outside_progress set xp = progress.xp, photo_day = progress.photo_day,
    quiz_day = progress.quiz_day, evening_day = progress.evening_day,
    legacy_imported = progress.legacy_imported, updated_at = now() where user_id = owner_id;
  return jsonb_build_object('version', 2, 'xp', progress.xp, 'photoDay', progress.photo_day,
    'quizDay', progress.quiz_day, 'eveningDay', progress.evening_day);
end;
$$;
revoke all on function public.sync_my_progress(uuid, jsonb, jsonb) from public, anon;
grant execute on function public.sync_my_progress(uuid, jsonb, jsonb) to authenticated;
commit;
