create table public.food_orders (
  id uuid primary key default gen_random_uuid(),
  shop text not null check (char_length(btrim(shop)) between 1 and 80),
  dishes text[] not null default '{}',
  total bigint not null check (total > 0),
  ordered_at timestamptz not null,
  created_at timestamptz not null default now(),
  unique (shop, ordered_at)
);

create table public.order_skips (
  choice text not null check (choice <> ''),
  skipped_on date not null default (clock_timestamp() at time zone 'Asia/Jakarta')::date,
  primary key (choice, skipped_on)
);

alter table public.food_orders enable row level security;
alter table public.order_skips enable row level security;

create policy household_only on public.food_orders
  for all to authenticated
  using ((select public.is_household_member()))
  with check ((select public.is_household_member()));

create policy household_only on public.order_skips
  for all to authenticated
  using ((select public.is_household_member()))
  with check ((select public.is_household_member()));

revoke all on public.food_orders, public.order_skips from anon, authenticated;
grant select, delete on public.food_orders to authenticated;
grant select, insert, delete on public.order_skips to authenticated;

create function public.food_visits(p_today date)
returns table (shop text, day date, clock time, amount bigint, dishes text[], is_order boolean)
language sql
stable
set search_path = ''
as $$
  with paid as (
    select
      btrim(e.merchant) as shop,
      e.occurred_at at time zone 'Asia/Jakarta' as at,
      e.amount,
      e.source
    from public.money_entries e
    left join public.transactions t on t.id = e.transaction_id
    where e.direction = 'out'
      and e.status = 'recorded'
      and btrim(coalesce(e.merchant, '')) <> ''
      and lower(btrim(coalesce(t.category, e.category, ''))) ~ '^(makan|jajan|food|kuliner|kopi|ngopi)'
  ),
  orders as (
    select btrim(o.shop) as shop, o.ordered_at at time zone 'Asia/Jakarta' as at, o.total, o.dishes
    from public.food_orders o
  )
  select o.shop, o.at::date, o.at::time, o.total, o.dishes, true
  from orders o
  where o.at::date between p_today - 180 and p_today
  union all
  select p.shop, p.at::date, case when p.source = 'email' then p.at::time end, p.amount,
    '{}'::text[], false
  from paid p
  where p.at::date between p_today - 180 and p_today
    and not exists (
      select 1 from orders o
      where lower(o.shop) = lower(p.shop) and o.at::date = p.at::date
    );
$$;

create function public.order_ideas(p_now timestamptz default now())
returns jsonb
language plpgsql
stable
set search_path = ''
as $$
declare
  c_ideas constant integer := 3;
  c_rest_days constant integer := 3;
  v_now timestamp := p_now at time zone 'Asia/Jakarta';
  v_today date := v_now::date;
  v_is_noon boolean := v_now::time < '15:00';
  v_type text := case when v_is_noon then 'siang' else 'malam' end;
  v_category text;
  v_advice jsonb;
  v_room bigint;
  v_ideas jsonb;
  v_usual time;
  v_visits integer;
begin
  select t.category into v_category
  from public.transactions t
  where t.type = 'pengeluaran'
    and lower(btrim(t.category)) ~ '^(makan|jajan|food|kuliner)'
    and t.transaction_date::date >= v_today - 90
  group by t.category
  order by count(*) desc, t.category
  limit 1;
  if v_category is not null then
    v_advice := public.purchase_advice(1, v_category, v_today);
    if v_advice ->> 'verdict' <> 'unknown' and v_advice ->> 'room' is not null then
      v_room := greatest((v_advice ->> 'room')::bigint, 0);
    end if;
  end if;

  with hidden as (
    select k.choice
    from public.order_skips k
    where k.skipped_on >= v_today - 60
    group by k.choice
    having max(k.skipped_on) > v_today - 7 or count(*) >= 3
  ),
  shops as (
    select
      lower(v.shop) as key,
      (array_agg(v.shop order by v.day desc))[1] as name,
      round(percentile_cont(0.5) within group (order by v.amount))::bigint as price,
      max(v.day) as last_on,
      least(count(distinct v.day), 5) * 2
        + least(v_today - max(v.day), 30) / 3.0
        + case when bool_or(v.is_order) then 4 else 0 end
        + case when bool_or((v.clock < '15:00') = v_is_noon) then 3 else 0 end as score
    from public.food_visits(v_today) v
    group by lower(v.shop)
  ),
  choices as (
    select
      1 as place, s.score, s.key, s.name, s.price, s.last_on, 'shop' as kind
    from shops s
    where s.last_on <= v_today - c_rest_days
      and (v_room is null or s.price <= v_room)
    union all
    select
      2, -k.rank, lower(k.name), k.name, null::bigint, null::date, 'dish'
    from public.known_dishes(v_today) k
    where v_type = any (k.meal_types)
      and not exists (
        select 1 from public.meal_plans m
        where lower(btrim(m.menu_description)) = lower(k.name)
          and m.meal_date::date between v_today - c_rest_days + 1 and v_today - 1
      )
  )
  select coalesce(jsonb_agg(
    jsonb_build_object(
      'name', i.name, 'kind', i.kind, 'price', i.price, 'lastOn', i.last_on,
      'dishes', coalesce((
        select jsonb_agg(d.dish order by d.times desc, d.dish)
        from (
          select x.dish, count(*) as times
          from public.food_visits(v_today) v
          cross join lateral unnest(v.dishes) x (dish)
          where lower(v.shop) = i.key and i.kind = 'shop'
          group by x.dish
          order by count(*) desc, x.dish
          limit 2
        ) d
      ), '[]'::jsonb)
    )
    order by i.place, i.score desc, i.key
  ), '[]'::jsonb)
  into v_ideas
  from (
    select c.*
    from choices c
    where not exists (select 1 from hidden h where h.choice = c.key)
    order by c.place, c.score desc, c.key
    limit c_ideas
  ) i;

  select count(*), percentile_disc(0.5) within group (order by v.clock)
  into v_visits, v_usual
  from public.food_visits(v_today) v
  where case
    when v_is_noon then v.clock between '10:00' and '14:59'
    else v.clock between '15:00' and '21:00'
  end;

  return jsonb_build_object(
    'date', v_today,
    'meal', v_type,
    'askAt', to_char(case
      when v_visits >= 3 then v_usual - interval '30 minutes'
      when v_is_noon then time '11:00'
      else time '17:00'
    end, 'HH24:MI'),
    'isChosen', exists (
      select 1 from public.meal_plans m
      where m.meal_date::date = v_today
        and m.meal_type = v_type
        and m.filled_by_dw_at is null
    ),
    'room', v_room,
    'ideas', v_ideas
  );
end;
$$;

create function public.skip_order_idea(p_name text)
returns void
language sql
set search_path = ''
as $$
  insert into public.order_skips (choice) values (lower(btrim(p_name)))
  on conflict do nothing;
$$;

create function public.fill_in(p_now timestamptz default now())
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  begin
    perform public.fill_menu(p_now);
  exception when others then
    raise warning 'menu not filled: %', sqlerrm;
  end;
  begin
    perform public.fill_shopping(p_now);
  exception when others then
    raise warning 'shopping not filled: %', sqlerrm;
  end;
end;
$$;

create function public.automation_report(p_now timestamptz default now())
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'menu', public.menu_automation(p_now),
    'staples', public.staples_overview(p_now),
    'order', public.order_ideas(p_now)
  );
$$;

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.food_orders, public.order_skips;
  end if;
end;
$$;

revoke execute on function public.food_visits(date) from public, anon;
revoke execute on function public.order_ideas(timestamptz) from public, anon;
revoke execute on function public.skip_order_idea(text) from public, anon;
revoke execute on function public.fill_in(timestamptz) from public, anon, authenticated;
revoke execute on function public.automation_report(timestamptz) from public, anon, authenticated;
grant execute on function public.food_visits(date), public.order_ideas(timestamptz)
  to authenticated, service_role;
grant execute on function public.skip_order_idea(text) to authenticated;
grant execute on function public.automation_report(timestamptz) to service_role;
