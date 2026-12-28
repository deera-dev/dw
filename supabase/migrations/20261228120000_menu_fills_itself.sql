alter table public.meal_plans
  add column filled_by_dw_at timestamptz,
  add column is_ordered boolean not null default false;

create table public.automation_settings (
  id boolean primary key default true check (id),
  fills_menu boolean not null default true,
  updated_at timestamptz not null default now()
);

create table public.skipped_meals (
  meal_date date not null,
  meal_type text not null,
  primary key (meal_date, meal_type)
);

alter table public.automation_settings enable row level security;
alter table public.skipped_meals enable row level security;

create policy household_only on public.automation_settings
  for all to authenticated
  using ((select public.is_household_member()))
  with check ((select public.is_household_member()));

create policy household_only on public.skipped_meals
  for all to authenticated
  using ((select public.is_household_member()))
  with check ((select public.is_household_member()));

revoke all on public.automation_settings, public.skipped_meals from anon, authenticated;
grant select on public.automation_settings to authenticated;

create function public.make_room_for_own_meal()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.filled_by_dw_at is null then
    delete from public.meal_plans
    where meal_date = new.meal_date
      and meal_type = new.meal_type
      and filled_by_dw_at is not null;
  end if;
  return new;
end;
$$;

create function public.keep_own_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.filled_by_dw_at is not distinct from old.filled_by_dw_at then
    new.filled_by_dw_at := null;
  end if;
  return new;
end;
$$;

create function public.remember_skipped_meal()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is not null then
    insert into public.skipped_meals (meal_date, meal_type)
    values (old.meal_date::date, old.meal_type)
    on conflict do nothing;
  end if;
  return null;
end;
$$;

create trigger make_room_for_own_meal
  before insert on public.meal_plans
  for each row execute function public.make_room_for_own_meal();

create trigger keep_own_change
  before update on public.meal_plans
  for each row when (new.menu_description is distinct from old.menu_description)
  execute function public.keep_own_change();

create trigger remember_skipped_meal
  after delete on public.meal_plans
  for each row execute function public.remember_skipped_meal();

drop trigger if exists push_meal_insert on public.meal_plans;
drop trigger if exists push_meal_update on public.meal_plans;

create trigger push_meal_insert
  after insert on public.meal_plans
  for each row when (new.filled_by_dw_at is null)
  execute function public.note_push_event('meal');

create trigger push_meal_update
  after update of menu_description on public.meal_plans
  for each row when (
    new.menu_description is distinct from old.menu_description
    and new.filled_by_dw_at is null
  )
  execute function public.note_push_event('meal');

create function public.known_dishes(p_today date)
returns table (
  name text,
  recipe_id uuid,
  meal_types text[],
  rank bigint,
  times_ahead bigint,
  last_ahead date
)
language sql
stable
set search_path = ''
as $$
  with eaten as (
    select
      lower(btrim(m.menu_description)) as key,
      btrim(m.menu_description) as name,
      m.meal_date::date as day,
      m.meal_type
    from public.meal_plans m
    where m.meal_date::date >= p_today - 56
      and btrim(m.menu_description) <> ''
      and not m.is_ordered
  ),
  dishes as (
    select distinct on (lower(btrim(r.name)))
      lower(btrim(r.name)) as key, btrim(r.name) as name, r.id, r.is_favorite
    from public.recipes r
    where btrim(r.name) <> ''
    order by lower(btrim(r.name)), r.is_favorite desc, r.id
  ),
  every as (
    select * from dishes
    union all
    select e.key, min(e.name), null, false
    from eaten e
    where not exists (select 1 from dishes d where d.key = e.key)
    group by e.key
  ),
  scored as (
    select
      v.key,
      v.name,
      v.id,
      coalesce(array_agg(distinct e.meal_type) filter (where e.meal_type is not null),
        array['siang', 'malam']) as meal_types,
      least(p_today - coalesce(max(e.day) filter (where e.day < p_today), p_today - 30), 30)
        + case when v.is_favorite then 7 else 0 end as score,
      count(e.day) filter (where e.day >= p_today) as times_ahead,
      max(e.day) filter (where e.day >= p_today) as last_ahead
    from every v
    left join eaten e on e.key = v.key
    group by v.key, v.name, v.id, v.is_favorite
  )
  select
    s.name, s.id, s.meal_types, row_number() over (order by s.score desc, s.key),
    s.times_ahead, s.last_ahead
  from scored s;
$$;

create function public.usual_meal_types(p_today date)
returns text[]
language sql
stable
set search_path = ''
as $$
  with counted as (
    select m.meal_type, count(*) as times
    from public.meal_plans m
    where m.meal_date::date >= p_today - 56 and m.meal_type in ('sarapan', 'siang', 'malam')
    group by m.meal_type
  )
  select coalesce(array_agg(meal_type), array['malam'])
  from counted
  where times * 3 >= (select max(times) from counted);
$$;

create function public.fill_menu(p_now timestamptz default now())
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  c_fewest_dishes constant integer := 3;
  c_days_ahead constant integer := 7;
  v_now timestamp := p_now at time zone 'Asia/Jakarta';
  v_today date := v_now::date;
  v_types text[] := public.usual_meal_types(v_today);
  v_planner uuid;
  v_slot record;
  v_filled integer := 0;
begin
  delete from public.skipped_meals where meal_date < v_today;
  if not coalesce((select fills_menu from public.automation_settings), true)
    or (select count(*) from public.known_dishes(v_today)) < c_fewest_dishes
  then
    return 0;
  end if;

  select m.created_by into v_planner
  from public.meal_plans m
  order by m.meal_date::date desc
  limit 1;
  v_planner := coalesce(v_planner, (select r.created_by from public.recipes r limit 1));

  for v_slot in
    select d::date as day, t.type
    from generate_series(v_today, v_today + c_days_ahead, interval '1 day') d
    cross join (values
      ('sarapan', time '08:00', 1), ('siang', '12:00', 2), ('malam', '18:00', 3)
    ) as t (type, starts_at, place)
    where t.type = any (v_types)
      and (d::date > v_today or v_now::time < t.starts_at)
      and not exists (
        select 1 from public.meal_plans m
        where m.meal_date::date = d::date and m.meal_type = t.type
      )
      and not exists (
        select 1 from public.skipped_meals s
        where s.meal_date = d::date and s.meal_type = t.type
      )
    order by d, t.place
  loop
    insert into public.meal_plans
      (meal_date, meal_type, menu_description, recipe_id, created_by, filled_by_dw_at)
    select v_slot.day, v_slot.type, k.name, k.recipe_id, v_planner, p_now
    from public.known_dishes(v_today) k
    where v_slot.type = any (k.meal_types)
    order by k.times_ahead, k.last_ahead nulls first, k.rank
    limit 1
    on conflict do nothing;
    if found then
      v_filled := v_filled + 1;
    end if;
  end loop;
  return v_filled;
end;
$$;

create function public.swap_meal(p_id uuid, p_now timestamptz default clock_timestamp())
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_today date := (p_now at time zone 'Asia/Jakarta')::date;
  v_meal public.meal_plans;
  v_rank bigint;
  v_dish record;
begin
  if not public.is_household_member() then
    raise exception 'not_allowed';
  end if;
  select * into v_meal
  from public.meal_plans
  where id = p_id and filled_by_dw_at is not null
  for update;
  if not found then
    raise exception 'meal_changed';
  end if;

  select k.rank into v_rank
  from public.known_dishes(v_today) k
  where lower(k.name) = lower(btrim(v_meal.menu_description));

  select k.name, k.recipe_id into v_dish
  from public.known_dishes(v_today) k
  where v_meal.meal_type = any (k.meal_types)
    and lower(k.name) <> lower(btrim(v_meal.menu_description))
  order by k.times_ahead > 0, k.rank < coalesce(v_rank, 0), k.rank
  limit 1;
  if not found then
    raise exception 'no_other_dish';
  end if;

  update public.meal_plans
  set menu_description = v_dish.name,
      recipe_id = v_dish.recipe_id,
      filled_by_dw_at = greatest(p_now, v_meal.filled_by_dw_at + interval '1 microsecond')
  where id = p_id;
  return v_dish.name;
end;
$$;

create function public.set_menu_filling(p_is_on boolean)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_changed integer;
begin
  if not public.is_household_member() then
    raise exception 'not_allowed';
  end if;
  insert into public.automation_settings (fills_menu)
  values (p_is_on)
  on conflict (id) do update
  set fills_menu = excluded.fills_menu, updated_at = now();

  if p_is_on then
    delete from public.skipped_meals;
    return public.fill_menu(clock_timestamp());
  end if;
  delete from public.meal_plans
  where filled_by_dw_at is not null
    and meal_date::date >= (clock_timestamp() at time zone 'Asia/Jakarta')::date;
  get diagnostics v_changed = row_count;
  return v_changed;
end;
$$;

create function public.menu_automation(p_now timestamptz default now())
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'status', case
      when not coalesce((select s.fills_menu from public.automation_settings s), true) then 'off'
      when d.dishes < 3 then 'needs_dishes'
      else 'on'
    end,
    'dishes', d.dishes,
    'needed', 3,
    'meals', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'date', m.meal_date::date,
          'type', m.meal_type,
          'title', m.menu_description,
          'isFromDw', m.filled_by_dw_at is not null
        )
        order by m.meal_date::date, array_position(array['sarapan', 'siang', 'malam'], m.meal_type::text)
      )
      from public.meal_plans m
      where m.meal_date::date between t.today and t.today + 2
    ), '[]'::jsonb)
  )
  from (select (p_now at time zone 'Asia/Jakarta')::date as today) t
  cross join lateral (select count(*) as dishes from public.known_dishes(t.today)) d;
$$;

revoke execute on function public.make_room_for_own_meal() from public, anon, authenticated;
revoke execute on function public.keep_own_change() from public, anon, authenticated;
revoke execute on function public.remember_skipped_meal() from public, anon, authenticated;
revoke execute on function public.known_dishes(date) from public, anon;
revoke execute on function public.usual_meal_types(date) from public, anon, authenticated;
revoke execute on function public.fill_menu(timestamptz) from public, anon, authenticated;
revoke execute on function public.swap_meal(uuid, timestamptz) from public, anon;
revoke execute on function public.set_menu_filling(boolean) from public, anon;
revoke execute on function public.menu_automation(timestamptz) from public, anon;
grant execute on function public.known_dishes(date) to authenticated, service_role;
grant execute on function public.swap_meal(uuid, timestamptz) to authenticated;
grant execute on function public.set_menu_filling(boolean) to authenticated;
grant execute on function public.menu_automation(timestamptz) to authenticated, service_role;
