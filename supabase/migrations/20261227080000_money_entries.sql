create table public.account_transfers (
  id uuid primary key default gen_random_uuid(),
  from_account_id uuid not null references public.accounts (id),
  to_account_id uuid not null references public.accounts (id),
  amount bigint not null check (amount > 0),
  description text,
  transfer_date date not null,
  recorded_by uuid not null default auth.uid() references public.profiles (id),
  created_at timestamptz not null default now(),
  constraint account_transfers_two_accounts check (from_account_id <> to_account_id)
);

create index account_transfers_from_account_id_idx
  on public.account_transfers (from_account_id);
create index account_transfers_to_account_id_idx
  on public.account_transfers (to_account_id);

create table public.money_entries (
  id uuid primary key default gen_random_uuid(),
  source text not null
    check (source in ('note', 'email', 'notification', 'statement', 'manual')),
  source_key text not null check (source_key <> ''),
  person_id uuid not null references public.profiles (id),
  direction text not null check (direction in ('in', 'out', 'transfer')),
  amount bigint not null check (amount > 0),
  merchant text,
  note text,
  category text,
  account_id uuid references public.accounts (id) on delete set null,
  to_account_id uuid references public.accounts (id) on delete set null,
  occurred_at timestamptz not null,
  status text not null
    check (status in ('recorded', 'merged', 'transfer', 'needs_review', 'undone')),
  reason text
    check (reason in ('category', 'account', 'possible_double', 'possible_transfer')),
  transaction_id uuid references public.transactions (id) on delete set null,
  transfer_id uuid references public.account_transfers (id) on delete set null,
  matched_transaction_id uuid references public.transactions (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (source, source_key),
  constraint money_entries_reason_for_review check ((status = 'needs_review') = (reason is not null))
);

create index money_entries_transaction_id_idx on public.money_entries (transaction_id);
create index money_entries_transfer_id_idx on public.money_entries (transfer_id);
create index money_entries_matched_transaction_id_idx
  on public.money_entries (matched_transaction_id);
create index money_entries_open_idx
  on public.money_entries (occurred_at) where status = 'needs_review';

create table public.category_rules (
  id uuid primary key default gen_random_uuid(),
  match_on text not null check (match_on in ('merchant', 'note')),
  match_key text not null check (match_key <> ''),
  direction text not null check (direction in ('in', 'out')),
  category text not null check (btrim(category) <> ''),
  updated_at timestamptz not null default now(),
  unique (match_on, match_key, direction)
);

alter table public.account_transfers enable row level security;
alter table public.money_entries enable row level security;
alter table public.category_rules enable row level security;

create policy household_only on public.account_transfers
  for all to authenticated
  using ((select public.is_household_member()))
  with check ((select public.is_household_member()));

create policy household_only on public.category_rules
  for all to authenticated
  using ((select public.is_household_member()))
  with check ((select public.is_household_member()));

create policy household_reads on public.money_entries
  for select to authenticated
  using ((select public.is_household_member()));

revoke all on public.account_transfers, public.money_entries, public.category_rules
  from anon, authenticated;
grant select, insert, update, delete on public.account_transfers, public.category_rules
  to authenticated;
grant select on public.money_entries to authenticated;

create function public.money_match_key(p_text text)
returns text
language sql
immutable
set search_path = ''
as $$
  select nullif(btrim(regexp_replace(
    regexp_replace(lower(coalesce(p_text, '')), '\S*\d\S*', ' ', 'g'),
    '[^[:alpha:]]+', ' ', 'g'
  )), '');
$$;

create function public.learned_category(p_merchant text, p_note text, p_direction text)
returns text
language sql
stable
set search_path = ''
as $$
  select r.category
  from public.category_rules r
  where r.direction = p_direction
    and (
      (r.match_on = 'merchant' and r.match_key = public.money_match_key(p_merchant))
      or (
        r.match_on = 'note'
        and position(
          ' ' || r.match_key || ' ' in ' ' || public.money_match_key(p_note) || ' '
        ) > 0
      )
    )
  order by (r.match_on = 'merchant') desc, length(r.match_key) desc
  limit 1;
$$;

create function public.learn_category(p_entry public.money_entries, p_category text)
returns void
language sql
set search_path = ''
as $$
  insert into public.category_rules (match_on, match_key, direction, category)
  select match_on, match_key, p_entry.direction, btrim(p_category)
  from (
    select
      case when public.money_match_key(p_entry.merchant) is null
        then 'note' else 'merchant' end as match_on,
      coalesce(
        public.money_match_key(p_entry.merchant),
        public.money_match_key(p_entry.note)
      ) as match_key
  ) found
  where match_key is not null and p_entry.direction <> 'transfer'
  on conflict (match_on, match_key, direction)
  do update set category = excluded.category, updated_at = now();
$$;

create function public.money_entry_answer(p_entry public.money_entries)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'entry_id', p_entry.id,
    'status', p_entry.status,
    'reason', p_entry.reason,
    'transaction_id', p_entry.transaction_id,
    'transfer_id', p_entry.transfer_id,
    'category', t.category,
    'pocket_id', (
      select c.pocket_id
      from public.pocket_categories c
      where t.type = 'pengeluaran'
        and c.category_key = lower(btrim(t.category))
        and (c.person_id = t.recorded_by or c.person_id is null)
      order by c.person_id nulls last
      limit 1
    )
  )
  from (select 1) one
  left join public.transactions t on t.id = p_entry.transaction_id;
$$;

create function public.save_entry_transaction(p_entry public.money_entries)
returns public.money_entries
language plpgsql
set search_path = ''
as $$
declare
  v_category text := coalesce(
    p_entry.category,
    public.learned_category(p_entry.merchant, p_entry.note, p_entry.direction)
  );
  v_reason text := case
    when v_category is null then 'category'
    when p_entry.account_id is null then 'account'
  end;
  v_transaction_id uuid;
begin
  insert into public.transactions
    (type, amount, category, description, account_id, recorded_by, transaction_date)
  values (
    case p_entry.direction when 'in' then 'pemasukan' else 'pengeluaran' end,
    p_entry.amount,
    coalesce(v_category, 'Belum dipilih'),
    coalesce(p_entry.merchant, p_entry.note),
    p_entry.account_id,
    p_entry.person_id,
    (p_entry.occurred_at at time zone 'Asia/Jakarta')::date
  )
  returning id into v_transaction_id;

  update public.money_entries
  set transaction_id = v_transaction_id,
      matched_transaction_id = null,
      category = v_category,
      status = case when v_reason is null then 'recorded' else 'needs_review' end,
      reason = v_reason
  where id = p_entry.id
  returning * into p_entry;
  return p_entry;
end;
$$;

create function public.save_entry_transfer(
  p_entry public.money_entries,
  p_other public.money_entries
)
returns public.money_entries
language plpgsql
set search_path = ''
as $$
declare
  v_out public.money_entries := case when p_other.direction = 'out' then p_other else p_entry end;
  v_in public.money_entries := case when p_other.direction = 'in' then p_other else p_entry end;
  v_transfer_id uuid;
begin
  insert into public.account_transfers
    (from_account_id, to_account_id, amount, description, transfer_date, recorded_by)
  values (
    v_out.account_id,
    case when p_other.id is null then p_entry.to_account_id else v_in.account_id end,
    v_in.amount,
    v_out.note,
    (v_out.occurred_at at time zone 'Asia/Jakarta')::date,
    v_out.person_id
  )
  returning id into v_transfer_id;

  delete from public.transactions
  where id in (p_entry.transaction_id, p_other.transaction_id);

  if v_out.amount > v_in.amount then
    insert into public.transactions
      (type, amount, category, description, account_id, recorded_by, transaction_date)
    values (
      'pengeluaran',
      v_out.amount - v_in.amount,
      'Biaya admin',
      null,
      v_out.account_id,
      v_out.person_id,
      (v_out.occurred_at at time zone 'Asia/Jakarta')::date
    );
  end if;

  update public.money_entries
  set status = 'transfer',
      reason = null,
      transaction_id = null,
      matched_transaction_id = null,
      transfer_id = v_transfer_id
  where id in (p_entry.id, p_other.id);

  select * into p_entry from public.money_entries where id = p_entry.id;
  return p_entry;
end;
$$;

create function public.record_money_entry_for(p_person_id uuid, p_entry jsonb)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  v_entry public.money_entries;
  v_other public.money_entries;
  v_match record;
  v_transfer_id uuid;
  v_type text;
  v_day date;
  v_has_time boolean;
begin
  perform pg_advisory_xact_lock(hashtext('dw_money_entries'));

  select * into v_entry
  from public.money_entries
  where source = p_entry ->> 'source' and source_key = p_entry ->> 'source_key';
  if found then
    return public.money_entry_answer(v_entry);
  end if;

  insert into public.money_entries (
    source, source_key, person_id, direction, amount, merchant, note, category,
    account_id, to_account_id, occurred_at, status
  )
  values (
    p_entry ->> 'source',
    p_entry ->> 'source_key',
    p_person_id,
    p_entry ->> 'direction',
    (p_entry ->> 'amount')::bigint,
    nullif(btrim(p_entry ->> 'merchant'), ''),
    nullif(btrim(p_entry ->> 'note'), ''),
    nullif(btrim(p_entry ->> 'category'), ''),
    (p_entry ->> 'account_id')::uuid,
    (p_entry ->> 'to_account_id')::uuid,
    coalesce((p_entry ->> 'occurred_at')::timestamptz, now()),
    'recorded'
  )
  returning * into v_entry;

  if v_entry.direction = 'transfer' then
    if v_entry.account_id is null or v_entry.to_account_id is null then
      raise exception 'transfer_accounts_missing';
    end if;
    return public.money_entry_answer(public.save_entry_transfer(v_entry, null));
  end if;

  v_type := case v_entry.direction when 'in' then 'pemasukan' else 'pengeluaran' end;
  v_day := (v_entry.occurred_at at time zone 'Asia/Jakarta')::date;
  v_has_time := v_entry.source in ('email', 'notification');

  if v_entry.source <> 'note' then
    select tr.id into v_transfer_id
    from public.account_transfers tr
    where tr.amount = v_entry.amount
      and tr.transfer_date = v_day
      and v_entry.account_id =
        case v_entry.direction when 'out' then tr.from_account_id else tr.to_account_id end
      and not exists (
        select 1
        from public.money_entries e
        where e.transfer_id = tr.id
          and e.source = v_entry.source
          and e.account_id = v_entry.account_id
      )
    order by tr.created_at
    limit 1;

    if v_transfer_id is not null then
      update public.money_entries
      set status = 'transfer', transfer_id = v_transfer_id
      where id = v_entry.id
      returning * into v_entry;
      return public.money_entry_answer(v_entry);
    end if;
  end if;

  select t.id, t.account_id = v_entry.account_id as same_account
  into v_match
  from public.transactions t
  left join lateral (
    select max(e.occurred_at) as occurred_at
    from public.money_entries e
    where e.transaction_id = t.id and e.source in ('email', 'notification')
  ) seen on true
  where t.type = v_type
    and t.amount = v_entry.amount
    and case
      when v_has_time and seen.occurred_at is not null
        then abs(extract(epoch from seen.occurred_at - v_entry.occurred_at)) <= 3600
      else t.transaction_date::date = v_day
    end
    and not exists (
      select 1
      from public.money_entries e
      where e.transaction_id = t.id and e.source = v_entry.source
    )
    and (
      t.account_id = v_entry.account_id
      or t.account_id is null
      or v_entry.account_id is null
      or v_entry.category is null
      or lower(btrim(t.category)) = lower(v_entry.category)
    )
  order by (t.account_id = v_entry.account_id) desc nulls last, t.created_at
  limit 1;

  if v_match.id is not null then
    if v_match.same_account then
      update public.transactions
      set category = v_entry.category
      where id = v_match.id and category = 'Belum dipilih' and v_entry.category is not null;
      update public.money_entries
      set status = 'recorded', reason = null
      where transaction_id = v_match.id
        and status = 'needs_review'
        and v_entry.category is not null;
      update public.money_entries
      set status = 'merged', transaction_id = v_match.id
      where id = v_entry.id
      returning * into v_entry;
    else
      update public.money_entries
      set status = 'needs_review',
          reason = 'possible_double',
          matched_transaction_id = v_match.id
      where id = v_entry.id
      returning * into v_entry;
    end if;
    return public.money_entry_answer(v_entry);
  end if;

  if v_entry.source in ('email', 'notification', 'statement') then
    select e.* into v_other
    from public.money_entries e
    where e.source in ('email', 'notification', 'statement')
      and e.status in ('recorded', 'needs_review')
      and e.transaction_id is not null
      and e.direction = case v_entry.direction when 'in' then 'out' else 'in' end
      and e.account_id <> v_entry.account_id
      and abs(extract(epoch from e.occurred_at - v_entry.occurred_at)) <= 86400
      and case v_entry.direction
        when 'in' then e.amount - v_entry.amount
        else v_entry.amount - e.amount
      end between 0 and 10000
    order by
      abs(e.amount - v_entry.amount),
      abs(extract(epoch from e.occurred_at - v_entry.occurred_at))
    limit 1;

    if v_other.id is not null then
      if v_other.amount = v_entry.amount
        and abs(extract(epoch from v_other.occurred_at - v_entry.occurred_at)) <= 900
      then
        return public.money_entry_answer(public.save_entry_transfer(v_entry, v_other));
      end if;
      update public.money_entries
      set status = 'needs_review',
          reason = 'possible_transfer',
          matched_transaction_id = v_other.transaction_id
      where id = v_entry.id
      returning * into v_entry;
      return public.money_entry_answer(v_entry);
    end if;
  end if;

  v_entry := public.save_entry_transaction(v_entry);
  if (p_entry ->> 'remember')::boolean and v_entry.category is not null then
    perform public.learn_category(v_entry, v_entry.category);
  end if;
  return public.money_entry_answer(v_entry);
end;
$$;

create function public.record_money_entry(p_entry jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_household_member() then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  return public.record_money_entry_for(auth.uid(), p_entry);
end;
$$;

create function public.review_money_entry(
  p_entry_id uuid,
  p_action text,
  p_category text default null,
  p_account_id uuid default null,
  p_remember boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_entry public.money_entries;
  v_other public.money_entries;
begin
  if not public.is_household_member() then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  perform pg_advisory_xact_lock(hashtext('dw_money_entries'));

  select * into v_entry
  from public.money_entries
  where id = p_entry_id and status = 'needs_review'
  for update;
  if not found then
    raise exception 'entry_not_open';
  end if;

  if p_action = 'save' and v_entry.reason in ('category', 'account') then
    if nullif(btrim(p_category), '') is null then
      raise exception 'category_missing';
    end if;
    update public.transactions
    set category = btrim(p_category), account_id = coalesce(p_account_id, account_id)
    where id = v_entry.transaction_id;
    if p_remember then
      perform public.learn_category(v_entry, p_category);
    end if;
    update public.money_entries
    set status = 'recorded',
        reason = null,
        category = btrim(p_category),
        account_id = coalesce(p_account_id, account_id)
    where id = v_entry.id
    returning * into v_entry;
  elsif p_action = 'same' and v_entry.matched_transaction_id is null then
    raise exception 'match_missing';
  elsif p_action = 'same' and v_entry.reason = 'possible_double' then
    update public.money_entries
    set status = 'merged',
        reason = null,
        transaction_id = matched_transaction_id,
        matched_transaction_id = null
    where id = v_entry.id
    returning * into v_entry;
  elsif p_action = 'same' and v_entry.reason = 'possible_transfer' then
    select * into v_other
    from public.money_entries
    where transaction_id = v_entry.matched_transaction_id and status in ('recorded', 'needs_review')
    order by created_at
    limit 1;
    v_entry := public.save_entry_transfer(v_entry, v_other);
  elsif p_action = 'separate' and v_entry.reason in ('possible_double', 'possible_transfer') then
    v_entry := public.save_entry_transaction(v_entry);
  else
    raise exception 'action_unknown';
  end if;
  return public.money_entry_answer(v_entry);
end;
$$;

create function public.undo_money_entry(p_entry_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_entry public.money_entries;
begin
  if not public.is_household_member() then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  perform pg_advisory_xact_lock(hashtext('dw_money_entries'));

  select * into v_entry from public.money_entries where id = p_entry_id for update;
  if not found or v_entry.status = 'undone' then
    return;
  end if;

  if v_entry.status <> 'merged' and not exists (
    select 1
    from public.money_entries e
    where e.id <> v_entry.id
      and (e.transaction_id = v_entry.transaction_id or e.transfer_id = v_entry.transfer_id)
  ) then
    delete from public.transactions where id = v_entry.transaction_id;
    delete from public.account_transfers where id = v_entry.transfer_id;
  end if;

  update public.money_entries
  set status = 'undone',
      reason = null,
      transaction_id = null,
      transfer_id = null,
      matched_transaction_id = null
  where id = v_entry.id;
end;
$$;

revoke execute on function
  public.money_match_key(text),
  public.learned_category(text, text, text),
  public.learn_category(public.money_entries, text),
  public.money_entry_answer(public.money_entries),
  public.save_entry_transaction(public.money_entries),
  public.save_entry_transfer(public.money_entries, public.money_entries),
  public.record_money_entry_for(uuid, jsonb),
  public.record_money_entry(jsonb),
  public.review_money_entry(uuid, text, text, uuid, boolean),
  public.undo_money_entry(uuid)
from public, anon, authenticated;

grant execute on function
  public.record_money_entry(jsonb),
  public.review_money_entry(uuid, text, text, uuid, boolean),
  public.undo_money_entry(uuid)
to authenticated;

grant execute on function
  public.money_match_key(text),
  public.learned_category(text, text, text),
  public.learn_category(public.money_entries, text),
  public.money_entry_answer(public.money_entries),
  public.save_entry_transaction(public.money_entries),
  public.save_entry_transfer(public.money_entries, public.money_entries),
  public.record_money_entry_for(uuid, jsonb)
to service_role;

grant select, insert, update, delete on
  public.account_transfers, public.money_entries, public.category_rules
to service_role;

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table
      public.account_transfers,
      public.money_entries,
      public.category_rules;
  end if;
end;
$$;
