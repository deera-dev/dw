create table public.money_day_checks (
  day date primary key,
  checked_by uuid not null default auth.uid() references public.profiles (id),
  checked_at timestamptz not null default now()
);

alter table public.money_day_checks enable row level security;

create policy household_only on public.money_day_checks
  for all to authenticated
  using ((select public.is_household_member()))
  with check ((select public.is_household_member()));

revoke all on public.money_day_checks from anon, authenticated;
grant select, insert on public.money_day_checks to authenticated;
grant select, insert on public.money_day_checks to service_role;

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.money_day_checks;
  end if;
end;
$$;

create or replace function public.note_push_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_kind text := tg_argv[0];
  v_actor uuid;
  v_wakes boolean;
begin
  if v_kind = 'purchase' then
    v_kind := 'purchase_' || new.status;
  end if;
  if v_kind = 'shopping_done'
    and exists (select 1 from public.shopping_items where not is_done and cleared_at is null)
  then
    return null;
  end if;

  v_actor := nullif(current_setting('dw.push_answered_by', true), '')::uuid;
  if v_actor is null and current_setting('role', true) = 'authenticated' then
    v_actor := auth.uid();
  end if;
  v_wakes := not exists (
    select 1 from public.push_events
    where woke_sender and created_at > clock_timestamp() - interval '4 seconds'
  );
  insert into public.push_events (kind, ref, actor, woke_sender, created_at)
  values (v_kind, new.id, v_actor, v_wakes, clock_timestamp());
  if v_wakes then
    perform public.wake_push_sender('{"wait": true}'::jsonb);
  end if;
  return null;
exception when others then
  raise warning 'push event skipped: %', sqlstate;
  return null;
end;
$$;

create or replace function public.push_event_details(p_kind text, p_ref uuid)
returns jsonb
language plpgsql
stable
set search_path = ''
as $$
declare
  v_details jsonb;
begin
  case
    when p_kind = 'transaction' then
      select jsonb_build_object(
        'direction', case t.type when 'pemasukan' then 'in' else 'out' end,
        'amount', t.amount, 'title', coalesce(nullif(btrim(t.description), ''), t.category)
      ) into v_details
      from public.transactions t
      where t.id = p_ref
        and t.transaction_date::date >= current_date - 3
        and not exists (
          select 1
          from public.push_events v
          join public.money_entries e on e.id = v.ref
          where v.kind = 'review' and e.transaction_id = t.id and e.status <> 'merged'
        );
    when p_kind = 'transfer' then
      select jsonb_build_object(
        'amount', t.amount, 'title', a.name || ' ke ' || b.name
      ) into v_details
      from public.account_transfers t
      join public.accounts a on a.id = t.from_account_id
      join public.accounts b on b.id = t.to_account_id
      where t.id = p_ref and t.transfer_date::date >= current_date - 3;
    when p_kind = 'review' then
      select jsonb_build_object(
        'direction', e.direction, 'amount', e.amount, 'title', coalesce(e.merchant, e.note),
        'reason', e.reason
      ) into v_details
      from public.money_entries e
      where e.id = p_ref and e.status = 'needs_review';
    when p_kind like 'purchase_%' then
      select jsonb_build_object('amount', u.price, 'title', u.name) into v_details
      from public.purchases u
      where u.id = p_ref and 'purchase_' || u.status = p_kind;
    when p_kind = 'shopping' then
      select jsonb_build_object('title', i.title) into v_details
      from public.shopping_items i
      where i.id = p_ref and not i.is_done and i.cleared_at is null;
    when p_kind = 'shopping_done' then
      select '{}'::jsonb into v_details
      where not exists (
        select 1 from public.shopping_items where not is_done and cleared_at is null
      );
    when p_kind = 'meal' then
      select jsonb_build_object('title', m.menu_description) into v_details
      from public.meal_plans m
      where m.id = p_ref and m.meal_date::date >= current_date;
    when p_kind = 'reminder' then
      select jsonb_build_object('title', r.title) into v_details
      from public.reminders r
      where r.id = p_ref and r.is_active;
    when p_kind = 'trip' then
      select jsonb_build_object('title', p.destination) into v_details
      from public.travel_plans p
      where p.id = p_ref;
    when p_kind = 'note' then
      select '{}'::jsonb into v_details from public.notes n where n.id = p_ref;
    else
      return null;
  end case;
  return v_details;
end;
$$;

create or replace function public.push_facts(p_now timestamptz default now())
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_zone constant text := 'Asia/Jakarta';
  v_today date := (p_now at time zone v_zone)::date;
  v_midnight timestamptz := v_today::timestamp at time zone v_zone;
  v_plan jsonb;
  v_coming jsonb;
begin
  begin
    v_plan := public.money_plan(null, v_today);
    v_coming := public.money_plan(null, v_today + 3);
  exception when others then
    v_plan := null;
    v_coming := null;
  end;

  return jsonb_build_object(
    'people', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', p.id,
        'name', p.name,
        'exactReminders', p.notify_urgent,
        'summary', p.notify_digest,
        'muted', coalesce(to_jsonb(s.muted), '[]'::jsonb),
        'quietFrom', to_char(coalesce(s.quiet_from, '22:00'::time), 'HH24:MI'),
        'quietTo', to_char(coalesce(s.quiet_to, '06:00'::time), 'HH24:MI'),
        'hidesAmounts', coalesce(s.hides_amounts, false),
        'tracksWater', exists (
          select 1 from public.water_logs w
          where w.created_by = p.id and w.recorded_at >= p_now - interval '3 days'
        ),
        'needsWater', p.daily_water_target_glasses > 0 and coalesce((
          select sum(w.amount_glasses)
          from public.water_logs w
          where w.created_by = p.id and w.recorded_at >= v_midnight
        ), 0) < p.daily_water_target_glasses,
        'lastDrinkAt', (
          select max(w.recorded_at)
          from public.water_logs w
          where w.created_by = p.id and w.recorded_at >= v_midnight
        ),
        'needsExercise', not exists (
          select 1 from public.exercise_logs e
          where e.created_by = p.id and e.recorded_at >= v_midnight
        ) and (coalesce(p.gender = 'pria', false) or not exists (
          select 1 from public.pregnancy_profile g
          where g.is_enabled and g.tracking_mode = 'hamil'
        )),
        'exerciseHour', (
          select percentile_disc(0.5) within group (
            order by extract(hour from e.recorded_at at time zone v_zone)::integer
          )
          from public.exercise_logs e
          where e.created_by = p.id and e.recorded_at >= p_now - interval '28 days'
        ),
        'phones', (
          select jsonb_agg(jsonb_build_object(
            'id', d.id, 'endpoint', d.endpoint, 'p256dh', d.p256dh, 'auth', d.auth,
            'since', d.created_at
          ))
          from public.push_subscriptions d
          where d.profile_id = p.id
        )
      ))
      from public.profiles p
      left join public.push_preferences s on s.profile_id = p.id
      where exists (
        select 1 from public.push_subscriptions d where d.profile_id = p.id
      )
    ), '[]'::jsonb),
    'events', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'id', e.id, 'kind', e.kind, 'ref', e.ref, 'actor', e.actor, 'actorName', e.name,
          'at', e.created_at
        ) || e.details
        order by e.id
      )
      from (
        select v.*, a.name, public.push_event_details(v.kind, v.ref) as details
        from public.push_events v
        left join public.profiles a on a.id = v.actor
        where v.created_at between p_now - interval '18 hours' and p_now
      ) e
      where e.details is not null
    ), '[]'::jsonb),
    'pockets', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', k ->> 'id',
        'month', k ->> 'month',
        'name', k ->> 'name',
        'kind', k ->> 'kind',
        'planned', (k ->> 'carried')::bigint + (k ->> 'allocated')::bigint,
        'spent', (k ->> 'spent')::bigint,
        'dueOn', k ->> 'dueOn',
        'isUsedToday', exists (
          select 1
          from public.transactions t
          join public.pocket_categories c on c.category_key = lower(btrim(t.category))
          where t.type = 'pengeluaran'
            and t.transaction_date::date = v_today
            and c.pocket_id = (k ->> 'id')::uuid
        )
      ))
      from (
        select p || jsonb_build_object('month', v_plan -> 'month') as k
        from jsonb_array_elements(v_plan -> 'pockets') p
        union all
        select p || jsonb_build_object('month', v_coming -> 'month')
        from jsonb_array_elements(v_coming -> 'pockets') p
        where p ->> 'kind' = 'bill' and v_coming ->> 'month' <> v_plan ->> 'month'
      ) every
    ), '[]'::jsonb),
    'meals', coalesce((
      select jsonb_agg(jsonb_build_object(
        'date', m.meal_date::date, 'type', m.meal_type, 'title', m.menu_description
      ))
      from public.meal_plans m
      where m.meal_date::date between v_today and v_today + 1
    ), '[]'::jsonb),
    'today', (
      select jsonb_build_object(
        'spent', coalesce(sum(t.amount) filter (where t.type = 'pengeluaran'), 0),
        'received', coalesce(sum(t.amount) filter (where t.type = 'pemasukan'), 0),
        'count', count(*),
        'isChecked', exists (
          select 1 from public.money_day_checks c where c.day = v_today
        )
      )
      from public.transactions t
      where t.transaction_date::date = v_today
        and not exists (
          select 1
          from public.money_entries e
          where e.transaction_id = t.id
            and e.status = 'needs_review'
            and e.reason = 'possible_transfer'
        )
    ),
    'largeAmount', (select s.agreement_above from public.assistant_settings s),
    'reviewsLeft', (
      select count(*) from public.money_entries e where e.status = 'needs_review'
    ),
    'shoppingLeft', (
      select count(*) from public.shopping_items i
      where not i.is_done and i.cleared_at is null
    )
  );
end;
$$;

create function public.push_answer(
  p_person_id uuid,
  p_kind text,
  p_ref text,
  p_answer text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_today date := (now() at time zone 'Asia/Jakarta')::date;
begin
  if not exists (select 1 from public.profiles where id = p_person_id) then
    raise exception 'person_missing' using errcode = '22023';
  end if;
  perform set_config('dw.push_answered_by', p_person_id::text, true);
  perform set_config('request.jwt.claim.sub', p_person_id::text, true);
  perform set_config(
    'request.jwt.claims', jsonb_build_object('sub', p_person_id)::text, true
  );

  if p_kind = 'purchase' and p_answer in ('yes', 'no') then
    perform public.answer_purchase(p_ref::uuid, p_answer = 'yes');
  elsif p_kind = 'water' and p_answer = 'yes' then
    insert into public.water_logs (amount_glasses, created_by) values (1, p_person_id);
  elsif p_kind = 'day' and p_answer = 'yes'
    and p_ref in (v_today::text, (v_today - 1)::text)
  then
    insert into public.money_day_checks (day, checked_by)
    values (p_ref::date, p_person_id)
    on conflict (day) do nothing;
  elsif p_kind = 'errand' and p_answer = 'yes' then
    perform public.answer_errand(p_person_id, p_ref::uuid, p_answer);
  else
    raise exception 'answer_wrong' using errcode = '22023';
  end if;
end;
$$;

revoke execute on function public.push_answer(uuid, text, text, text)
  from public, anon, authenticated;
grant execute on function public.push_answer(uuid, text, text, text) to service_role;
