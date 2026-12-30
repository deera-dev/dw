create table public.mail_items (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('bill', 'order', 'trip', 'event', 'appointment')),
  status text not null check (status in ('asking', 'open', 'done', 'cancelled', 'removed')),
  label text not null check (char_length(label) between 1 and 80),
  title text check (char_length(title) <= 80),
  ref text check (ref ~ '^[0-9a-f]{64}$'),
  part smallint not null default 0,
  customer text check (customer ~ '^[0-9a-f]{64}$'),
  period date,
  day date,
  starts_at timestamptz,
  place text check (char_length(place) <= 80),
  amount bigint check (amount > 0),
  pays_cash boolean not null default false,
  is_automatic boolean not null default false,
  is_estimated boolean not null default false,
  repeats boolean not null default false,
  choices text[],
  told_at timestamptz not null,
  settled_at timestamptz,
  reminder_id uuid references public.reminders (id) on delete set null,
  created_at timestamptz not null default now(),
  check (kind = 'bill' or ref is not null),
  check (kind <> 'bill' or period is not null)
);

create unique index mail_items_ref_idx
  on public.mail_items (kind, ref, part) where ref is not null;
create index mail_items_bill_idx
  on public.mail_items (label, period) where kind = 'bill';
create index mail_items_reminder_id_idx on public.mail_items (reminder_id);

alter table public.mail_items enable row level security;

create policy household_only on public.mail_items
  for all to authenticated
  using ((select public.is_household_member()))
  with check ((select public.is_household_member()));

revoke all on public.mail_items from anon, authenticated;
grant select, update (status, day, starts_at) on public.mail_items to authenticated;

create function public.stamp_mail_item()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.settled_at := case
    when new.status in ('done', 'cancelled') then coalesce(new.settled_at, now())
  end;
  return new;
end;
$$;

create trigger stamp_mail_item
  before insert or update of status on public.mail_items
  for each row execute function public.stamp_mail_item();

create function public.sync_mail_reminder()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_title text := case
    when new.kind <> 'bill' then coalesce(new.title, new.label)
    when new.is_automatic then new.label || ' diperpanjang otomatis'
    else 'Bayar ' || new.label
  end;
  v_description text := concat_ws(
    ' ',
    'Diisi DW dari email.',
    case when new.is_estimated then 'Tanggalnya perkiraan dari bulan lalu.' end,
    new.place
  );
  v_start timestamptz := coalesce(
    new.starts_at, (new.day + time '08:00') at time zone 'Asia/Jakarta'
  );
  v_reminder_id uuid := new.reminder_id;
begin
  if new.kind = 'order' then
    return null;
  end if;

  if new.status <> 'open' or v_start is null then
    update public.reminders set is_active = false
    where id = new.reminder_id and is_active;
  elsif exists (select 1 from public.reminders where id = new.reminder_id) then
    update public.reminders
    set title = v_title, description = v_description, start_at = v_start, is_active = true
    where id = new.reminder_id;
  else
    insert into public.reminders
      (title, description, category, start_at, recurrence, is_urgent, created_by)
    values (
      v_title,
      v_description,
      case new.kind
        when 'bill' then 'tagihan'
        when 'appointment' then 'kontrol_dokter'
        else 'umum'
      end,
      v_start,
      'sekali',
      new.kind = 'bill' and not new.is_automatic,
      (select id from public.profiles order by created_at, id limit 1)
    )
    returning id into v_reminder_id;
    delete from public.push_events where kind = 'reminder' and ref = v_reminder_id;
    update public.mail_items set reminder_id = v_reminder_id where id = new.id;
  end if;

  if new.status = 'open' and new.kind in ('trip', 'event') and new.place is not null
    and exists (
      select 1 from pg_catalog.pg_attribute
      where attrelid = 'public.reminders'::regclass
        and attname = 'place' and not attisdropped
    )
  then
    execute 'update public.reminders set place = $1 where id = $2'
    using new.place, v_reminder_id;
  end if;

  if new.kind = 'bill' and new.status = 'done' and new.repeats
    and new.day + interval '1 month' > current_date
    and not exists (
      select 1
      from public.mail_items m
      where m.kind = 'bill'
        and m.label = new.label
        and (m.customer is null or new.customer is null or m.customer = new.customer)
        and (
          m.period > new.period
          or m.is_estimated and m.status = 'removed'
        )
    )
  then
    insert into public.mail_items
      (kind, status, label, customer, period, day, amount, repeats, is_estimated, told_at)
    values (
      'bill', 'open', new.label, new.customer,
      (new.period + interval '1 month')::date, (new.day + interval '1 month')::date,
      new.amount, true, true, new.told_at
    );
  end if;
  return null;
end;
$$;

create trigger sync_mail_reminder
  after insert or update of status, day, starts_at, title, place, is_estimated
  on public.mail_items
  for each row execute function public.sync_mail_reminder();

create function public.remove_mail_item_of_reminder()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.mail_items
  set status = 'removed',
      reminder_id = case when tg_op = 'UPDATE' then reminder_id end
  where reminder_id = old.id and status = 'open';
  if tg_op = 'DELETE' then
    return old;
  end if;
  return null;
end;
$$;

create trigger remove_mail_item
  after update of is_active on public.reminders
  for each row
  when (old.is_active and not new.is_active)
  execute function public.remove_mail_item_of_reminder();

create trigger remove_mail_item_before_delete
  before delete on public.reminders
  for each row execute function public.remove_mail_item_of_reminder();

create function public.apply_mail_bill(p_item public.mail_items)
returns void
language plpgsql
set search_path = ''
as $$
declare
  v_old public.mail_items;
begin
  if p_item.status = 'cancelled' then
    update public.mail_items set status = 'cancelled', told_at = p_item.told_at
    where kind = 'bill' and label = p_item.label and status in ('open', 'asking')
      and told_at <= p_item.told_at;
    return;
  end if;

  if p_item.period is null then
    if exists (
      select 1 from public.mail_items m
      where m.kind = 'bill' and m.label = p_item.label and m.status = 'done'
        and (m.customer is null or p_item.customer is null or m.customer = p_item.customer)
        and m.settled_at > p_item.told_at - interval '5 days'
    ) then
      return;
    end if;
    select m.* into v_old
    from public.mail_items m
    where m.kind = 'bill' and m.label = p_item.label and m.status in ('open', 'asking')
      and (m.customer is null or p_item.customer is null or m.customer = p_item.customer)
      and m.told_at <= p_item.told_at
    order by m.period
    limit 1;
    if not found then
      return;
    end if;
  else
    select m.* into v_old
    from public.mail_items m
    where m.kind = 'bill' and m.label = p_item.label and m.period = p_item.period
      and (m.customer is null or p_item.customer is null or m.customer = p_item.customer)
    order by m.customer is not distinct from p_item.customer desc
    limit 1;
    if not found then
      insert into public.mail_items select (p_item).*;
      return;
    end if;
  end if;

  if v_old.status not in ('open', 'asking')
    or p_item.status <> 'done' and p_item.told_at <= v_old.told_at
  then
    return;
  end if;
  update public.mail_items
  set status = case
        when p_item.status = 'done' then 'done'
        when p_item.status = 'asking' and v_old.day is null then 'asking'
        else 'open'
      end,
      day = coalesce(p_item.day, v_old.day),
      amount = coalesce(p_item.amount, v_old.amount),
      customer = coalesce(v_old.customer, p_item.customer),
      repeats = v_old.repeats or p_item.repeats,
      is_estimated = v_old.is_estimated and p_item.day is null,
      told_at = p_item.told_at
  where id = v_old.id;
end;
$$;

create function public.apply_mail_booking(p_item public.mail_items)
returns void
language plpgsql
set search_path = ''
as $$
declare
  v_old public.mail_items;
begin
  if p_item.status = 'cancelled' and p_item.kind <> 'order' then
    update public.mail_items set status = 'cancelled', told_at = p_item.told_at
    where kind = p_item.kind and ref = p_item.ref and status in ('open', 'asking')
      and told_at <= p_item.told_at;
    return;
  end if;

  select m.* into v_old
  from public.mail_items m
  where m.kind = p_item.kind and m.ref = p_item.ref and m.part = p_item.part;
  if not found then
    insert into public.mail_items select (p_item).*;
    return;
  end if;
  if v_old.status in ('removed', 'done')
    or v_old.status = 'cancelled' and (p_item.kind = 'order' or p_item.told_at <= v_old.told_at)
    or p_item.status in ('open', 'asking') and p_item.told_at <= v_old.told_at
  then
    return;
  end if;

  if p_item.status = 'asking' and v_old.day is not null
    and (cardinality(p_item.choices) = 0 or v_old.day::text = any (p_item.choices))
  then
    p_item.status := 'open';
    p_item.day := v_old.day;
    p_item.starts_at := v_old.starts_at;
  end if;
  update public.mail_items
  set status = p_item.status,
      title = coalesce(p_item.title, v_old.title),
      place = coalesce(p_item.place, v_old.place),
      amount = coalesce(p_item.amount, v_old.amount),
      pays_cash = v_old.pays_cash or p_item.pays_cash,
      day = case when p_item.status = 'asking' then null else coalesce(p_item.day, v_old.day) end,
      starts_at = case when p_item.day is null then v_old.starts_at else p_item.starts_at end,
      choices = p_item.choices,
      told_at = p_item.told_at
  where id = v_old.id;
end;
$$;

create function public.record_mail_items(p_key text, p_mail jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_told_at timestamptz := least((p_mail ->> 'told_at')::timestamptz, now());
  v_person_id uuid := (select id from public.profiles order by created_at, id limit 1);
  v_food jsonb := nullif(p_mail -> 'food', 'null'::jsonb);
  v_given jsonb;
  v_item public.mail_items;
begin
  if not exists (
    select 1 from public.mail_keys where key_hash = sha256(convert_to(p_key, 'UTF8'))
  ) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if v_told_at is null or jsonb_typeof(p_mail -> 'items') is distinct from 'array'
    or jsonb_array_length(p_mail -> 'items') > 20
  then
    raise exception 'mail_wrong' using errcode = '22023';
  end if;
  if v_told_at < now() - interval '60 days' then
    return;
  end if;
  perform pg_advisory_xact_lock(hashtext('dw_mail_items'));
  perform set_config('request.jwt.claim.sub', v_person_id::text, true);
  perform set_config(
    'request.jwt.claims', jsonb_build_object('sub', v_person_id)::text, true
  );

  for v_given in select value from jsonb_array_elements(p_mail -> 'items')
  loop
    v_item := null;
    v_item.id := gen_random_uuid();
    v_item.kind := v_given ->> 'kind';
    v_item.label := v_given ->> 'label';
    v_item.title := v_given ->> 'title';
    v_item.ref := v_given ->> 'ref';
    v_item.part := coalesce((v_given ->> 'part')::smallint, 0);
    v_item.customer := v_given ->> 'customer';
    v_item.period := (v_given ->> 'period')::date;
    v_item.day := (v_given ->> 'day')::date;
    v_item.starts_at := (v_given ->> 'startsAt')::timestamptz;
    v_item.place := v_given ->> 'place';
    v_item.amount := (v_given ->> 'amount')::bigint;
    v_item.pays_cash := coalesce((v_given ->> 'paysCash')::boolean, false);
    v_item.is_automatic := coalesce((v_given ->> 'isAutomatic')::boolean, false);
    v_item.is_estimated := false;
    v_item.repeats := coalesce((v_given ->> 'repeats')::boolean, false);
    v_item.told_at := v_told_at;
    v_item.created_at := now();
    if jsonb_typeof(v_given -> 'choices') = 'array' then
      v_item.choices := array(select jsonb_array_elements_text(v_given -> 'choices'));
    end if;
    v_item.status := case
      when v_given ->> 'state' = 'open' and v_item.choices is not null then 'asking'
      else v_given ->> 'state'
    end;

    if v_item.kind = 'bill' then
      perform public.apply_mail_bill(v_item);
    else
      perform public.apply_mail_booking(v_item);
    end if;
  end loop;

  if (v_food ->> 'total')::bigint > 0 and to_regclass('public.food_orders') is not null then
    insert into public.food_orders (shop, dishes, total, ordered_at)
    select
      v_food ->> 'shop',
      array(select jsonb_array_elements_text(v_food -> 'dishes')),
      (v_food ->> 'total')::bigint,
      v_told_at
    where not exists (
      select 1 from public.food_orders o
      where o.shop = v_food ->> 'shop'
        and o.total = (v_food ->> 'total')::bigint
        and o.ordered_at between v_told_at - interval '1 day' and v_told_at + interval '1 day'
    );
  end if;
end;
$$;

create function public.mail_facts(p_now timestamptz default now())
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with today as (select (p_now at time zone 'Asia/Jakarta')::date as day)
  select jsonb_build_object(
    'bills', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', m.id, 'name', m.label, 'amount', m.amount, 'day', m.day,
        'isAutomatic', m.is_automatic, 'isEstimated', m.is_estimated
      ) order by m.day)
      from public.mail_items m
      where m.kind = 'bill' and m.status = 'open'
        and m.day <= today.day + 3
        and m.day >= today.day - case when m.is_automatic then 0 else 14 end
    ), '[]'::jsonb),
    'parcels', (
      select jsonb_build_object(
        'underway', count(*) filter (where m.status = 'open'),
        'cash', coalesce(sum(m.amount) filter (where m.status = 'open' and m.pays_cash), 0),
        'arrivedToday', count(*) filter (
          where m.status = 'done'
            and (m.settled_at at time zone 'Asia/Jakarta')::date = today.day
        )
      )
      from public.mail_items m
      where m.kind = 'order' and m.told_at > p_now - interval '14 days'
    ),
    'questions', (select count(*) from public.mail_items m where m.status = 'asking'),
    'visits', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', m.id, 'kind', m.kind, 'title', m.title, 'day', m.day,
        'startsAt', m.starts_at,
        'place', case when m.kind <> 'appointment' then m.place end
      ) order by m.day, m.starts_at)
      from public.mail_items m
      where m.kind in ('trip', 'event', 'appointment') and m.status = 'open'
        and m.day between today.day and today.day + 1
    ), '[]'::jsonb)
  )
  from today;
$$;

revoke execute on function
  public.stamp_mail_item(),
  public.sync_mail_reminder(),
  public.remove_mail_item_of_reminder(),
  public.apply_mail_bill(public.mail_items),
  public.apply_mail_booking(public.mail_items),
  public.record_mail_items(text, jsonb),
  public.mail_facts(timestamptz)
from public, anon, authenticated, service_role;

grant execute on function public.record_mail_items(text, jsonb) to anon;
grant execute on function public.mail_facts(timestamptz) to service_role;

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.mail_items;
  end if;
end;
$$;
