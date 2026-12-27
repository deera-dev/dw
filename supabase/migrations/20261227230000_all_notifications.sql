create table public.push_preferences (
  profile_id uuid primary key default auth.uid() references public.profiles (id) on delete cascade,
  muted text[] not null default '{}',
  quiet_from time not null default '22:00',
  quiet_to time not null default '06:00',
  hides_amounts boolean not null default false,
  updated_at timestamptz not null default now()
);

create table public.push_events (
  id bigint generated always as identity primary key,
  kind text not null,
  ref uuid not null,
  actor uuid references public.profiles (id) on delete set null,
  woke_sender boolean not null default false,
  created_at timestamptz not null default now()
);

create index push_events_created_at_idx on public.push_events (created_at);
create index push_deliveries_sent_at_idx on public.push_deliveries (sent_at);

alter table public.push_preferences enable row level security;
alter table public.push_events enable row level security;

create policy household_members on public.push_preferences
  as restrictive for all to public
  using ((select public.is_household_member()))
  with check ((select public.is_household_member()));

create policy household_members on public.push_events
  as restrictive for all to public
  using ((select public.is_household_member()))
  with check ((select public.is_household_member()));

create policy own_preferences on public.push_preferences
  for all to authenticated
  using ((select auth.uid()) = profile_id)
  with check ((select auth.uid()) = profile_id);

revoke all on public.push_preferences from anon, authenticated;
revoke all on public.push_events from anon, authenticated;
grant select, insert, update on public.push_preferences to authenticated;

create function public.wake_push_sender(p_body jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform net.http_post(
    url := 'https://sjksvdfvjzblqfkddrnn.supabase.co/functions/v1/send-web-push',
    headers := jsonb_build_object(
      'content-type', 'application/json',
      'x-cron-secret', s.cron_secret
    ),
    body := p_body,
    timeout_milliseconds := 30000
  )
  from public.push_settings s
  where s.public_key is null or exists (select 1 from public.push_subscriptions);
end;
$$;

create function public.push_tick()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if extract(minute from now()) = 0 then
    delete from public.push_events where created_at < now() - interval '2 days';
    delete from public.push_deliveries where sent_at < now() - interval '60 days';
    begin
      delete from cron.job_run_details d
      using cron.job j
      where j.jobid = d.jobid
        and j.jobname = 'send-web-push'
        and d.end_time < now() - interval '2 days';
    exception when others then
      raise warning 'push history kept: %', sqlstate;
    end;
  end if;
  perform public.wake_push_sender('{}'::jsonb);
end;
$$;

create function public.note_push_event()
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

  if current_setting('role', true) = 'authenticated' then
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

do $$
declare
  v_trigger record;
begin
  for v_trigger in
    select * from (values
      ('transactions', 'transaction', 'insert', 'true'),
      ('account_transfers', 'transfer', 'insert', 'true'),
      ('money_entries', 'review', 'update of status',
        'new.status = ''needs_review'' and old.status is distinct from new.status'),
      ('purchases', 'purchase', 'insert', 'new.status = ''asking'''),
      ('purchases', 'purchase', 'update of status',
        'new.status is distinct from old.status and new.status in (''asking'', ''agreed'', ''declined'')'),
      ('shopping_items', 'shopping', 'insert', 'not new.is_done'),
      ('shopping_items', 'shopping_done', 'update of is_done', 'new.is_done and not old.is_done'),
      ('meal_plans', 'meal', 'insert', 'true'),
      ('meal_plans', 'meal', 'update of menu_description',
        'new.menu_description is distinct from old.menu_description'),
      ('reminders', 'reminder', 'insert', 'true'),
      ('travel_plans', 'trip', 'insert', 'true'),
      ('notes', 'note', 'insert', 'true')
    ) as t (table_name, kind, moment, condition)
    where to_regclass('public.' || table_name) is not null
  loop
    execute format(
      'create trigger %I after %s on public.%I
       for each row when (%s) execute function public.note_push_event(%L)',
      'push_' || v_trigger.kind || '_' || split_part(v_trigger.moment, ' ', 1),
      v_trigger.moment, v_trigger.table_name, v_trigger.condition, v_trigger.kind
    );
  end loop;
end;
$$;

create function public.push_event_details(p_kind text, p_ref uuid)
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
        'direction', e.direction, 'amount', e.amount, 'title', e.merchant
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

create function public.push_facts(p_now timestamptz default now())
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
          'id', e.id, 'kind', e.kind, 'actor', e.actor, 'actorName', e.name,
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
        'dueOn', k ->> 'dueOn'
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
      select jsonb_agg(jsonb_build_object('type', m.meal_type, 'title', m.menu_description))
      from public.meal_plans m
      where m.meal_date::date = v_today
    ), '[]'::jsonb)
  );
end;
$$;

revoke execute on function public.wake_push_sender(jsonb) from public, anon, authenticated;
revoke execute on function public.push_tick() from public, anon, authenticated;
revoke execute on function public.note_push_event() from public, anon, authenticated;
revoke execute on function public.push_event_details(text, uuid) from public, anon, authenticated;
revoke execute on function public.push_facts(timestamptz) from public, anon, authenticated;
grant execute on function public.push_facts(timestamptz) to service_role;
