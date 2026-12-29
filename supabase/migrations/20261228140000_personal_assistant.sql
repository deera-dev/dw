alter table public.reminders
  add column place text check (char_length(btrim(place)) between 1 and 80),
  add column travel_minutes smallint check (travel_minutes between 1 and 720),
  add column bring text[] not null default '{}' check (cardinality(bring) <= 12);

create table public.errands (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 1 and 120),
  assigned_to uuid references public.profiles (id) on delete set null,
  due_on date,
  due_time time,
  done_at timestamptz,
  done_by uuid references public.profiles (id) on delete set null,
  created_by uuid not null default auth.uid() references public.profiles (id),
  created_at timestamptz not null default now(),
  check (due_time is null or due_on is not null),
  check (done_by is null or done_at is not null)
);

create index errands_open_idx on public.errands (due_on) where done_at is null;

create table public.household_facts (
  id uuid primary key default gen_random_uuid(),
  kind text not null
    check (kind in ('document', 'service', 'vaccination', 'size', 'preference', 'other')),
  title text not null check (char_length(btrim(title)) between 1 and 80),
  detail text check (char_length(btrim(detail)) between 1 and 200),
  due_on date,
  repeat_months smallint check (repeat_months between 1 and 120),
  remind_days smallint not null default 14 check (remind_days between 0 and 365),
  last_done_on date,
  created_by uuid not null default auth.uid() references public.profiles (id),
  created_at timestamptz not null default now(),
  constraint household_facts_hold_no_numbers check (
    concat_ws(' ', title, detail) !~ '[0-9]([ .-]?[0-9]){8,}'
    and concat_ws(' ', title, detail) !~ '[A-Za-z][ -]?[0-9]{6,}'
  )
);

alter table public.errands enable row level security;
alter table public.household_facts enable row level security;

create policy household_only on public.errands
  for all to authenticated
  using ((select public.is_household_member()))
  with check ((select public.is_household_member()));

create policy household_only on public.household_facts
  for all to authenticated
  using ((select public.is_household_member()))
  with check ((select public.is_household_member()));

revoke all on public.errands from anon;
revoke all on public.household_facts from anon;
grant select, insert, update, delete on public.errands to authenticated;
grant select, insert, update, delete on public.household_facts to authenticated;

create function public.answer_errand(p_person_id uuid, p_ref uuid, p_answer text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_answer <> 'yes' or not exists (
    select 1 from public.profiles where id = p_person_id
  ) then
    raise exception 'answer_wrong' using errcode = '22023';
  end if;
  update public.errands
  set done_at = now(), done_by = p_person_id
  where id = p_ref and done_at is null;
end;
$$;

create function public.personal_facts(p_now timestamptz default now())
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_today date := (p_now at time zone 'Asia/Jakarta')::date;
begin
  return jsonb_build_object(
    'errands', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', e.id,
        'title', e.title,
        'assignedTo', e.assigned_to,
        'assignedName', a.name,
        'createdBy', e.created_by,
        'createdName', c.name,
        'createdAt', e.created_at,
        'dueOn', e.due_on,
        'dueTime', to_char(e.due_time, 'HH24:MI'),
        'doneAt', e.done_at,
        'doneBy', e.done_by,
        'doneName', d.name
      ) order by e.due_on nulls last, e.created_at)
      from public.errands e
      left join public.profiles a on a.id = e.assigned_to
      left join public.profiles c on c.id = e.created_by
      left join public.profiles d on d.id = e.done_by
      where e.done_at is null or e.done_at > p_now - interval '18 hours'
    ), '[]'::jsonb),
    'facts', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', f.id,
        'kind', f.kind,
        'title', f.title,
        'dueOn', f.due_on,
        'remindDays', f.remind_days
      ) order by f.due_on)
      from public.household_facts f
      where f.due_on - f.remind_days <= v_today
    ), '[]'::jsonb),
    'outings', coalesce((
      select jsonb_agg(jsonb_build_object(
        'reminderId', r.id,
        'place', r.place,
        'travelMinutes', r.travel_minutes,
        'bring', to_jsonb(r.bring)
      ))
      from public.reminders r
      where r.is_active
        and (r.place is not null or r.travel_minutes is not null or r.bring <> '{}')
    ), '[]'::jsonb),
    'trips', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', t.id,
        'destination', t.destination,
        'day', t.planned_date::date,
        'left', coalesce((
          select jsonb_agg(i.title order by i.created_at)
          from public.travel_checklist_items i
          where i.travel_plan_id = t.id and not i.is_done
        ), '[]'::jsonb)
      ) order by t.planned_date)
      from public.travel_plans t
      where t.status = 'rencana'
        and t.planned_date::date between v_today and v_today + 1
    ), '[]'::jsonb),
    'area', (
      select jsonb_build_object(
        'latitude', round(p.latitude::numeric, 1),
        'longitude', round(p.longitude::numeric, 1)
      )
      from public.saved_places p
      where p.category = 'rumah'
      order by p.created_at
      limit 1
    )
  );
end;
$$;

revoke execute on function public.answer_errand(uuid, uuid, text)
  from public, anon, authenticated;
revoke execute on function public.personal_facts(timestamptz)
  from public, anon, authenticated;
grant execute on function public.answer_errand(uuid, uuid, text) to service_role;
grant execute on function public.personal_facts(timestamptz) to service_role;

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.errands, public.household_facts;
  end if;
end;
$$;
