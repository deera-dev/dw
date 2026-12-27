create table public.known_parties (
  match_key text primary key check (match_key <> ''),
  is_own boolean not null,
  updated_at timestamptz not null default now()
);

alter table public.known_parties enable row level security;

create policy household_only on public.known_parties
  for all to authenticated
  using ((select public.is_household_member()))
  with check ((select public.is_household_member()));

revoke all on public.known_parties from anon, authenticated;
grant select, delete on public.known_parties to authenticated;

create function public.is_vague_party(p_key text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select p_key <> 'dana' and not exists (
    select 1
    from regexp_split_to_table(p_key, ' ') word
    where word <> all (array[
      'transfer', 'tf', 'trf', 'transaksi', 'transaction', 'masuk', 'keluar', 'incoming',
      'outgoing', 'received', 'dana', 'uang', 'antar', 'antarbank', 'sesama', 'bank',
      'lain', 'rekening', 'account', 'bi', 'fast', 'bifast', 'online', 'realtime', 'real',
      'time', 'skn', 'rtgs', 'llg', 'ke', 'dari', 'to', 'from', 'kredit', 'credit',
      'debit', 'berhasil', 'virtual', 'va', 'qris', 'pembayaran', 'payment'
    ])
  );
$$;

create function public.party_sign(
  p_entry public.money_entries,
  p_other_account_id uuid
)
returns text
language sql
stable
set search_path = ''
as $$
  select case
    when party.key is null or public.is_vague_party(party.key) then 'unnamed'
    when known.is_own then 'own'
    when not known.is_own then 'other'
    when public.may_be_own_money(p_entry) or exists (
      select 1
      from public.transfer_rules r
      where r.match_key = party.key
        and r.direction = p_entry.direction
        and r.account_id = p_other_account_id
    ) then 'own'
    when public.learned_category(p_entry.merchant, p_entry.note, p_entry.direction)
        is not null
      or public.guess_category(party.key, p_entry.direction) <> 'Lainnya' then 'other'
    else 'unknown'
  end
  from (
    select public.money_match_key(coalesce(p_entry.merchant, p_entry.note)) as key
  ) party
  left join public.known_parties known on known.match_key = party.key;
$$;

create function public.learn_party(p_entry public.money_entries, p_is_own boolean)
returns void
language plpgsql
set search_path = ''
as $$
declare
  v_key text := public.money_match_key(coalesce(p_entry.merchant, p_entry.note));
begin
  if v_key is null then
    return;
  end if;
  if not p_is_own then
    delete from public.transfer_rules
    where match_key = v_key and direction = p_entry.direction;
    delete from public.known_parties where match_key = v_key;
    if public.may_be_own_money(p_entry) then
      return;
    end if;
  end if;
  if public.is_vague_party(v_key) then
    return;
  end if;
  insert into public.known_parties (match_key, is_own)
  values (v_key, p_is_own)
  on conflict (match_key) do update set is_own = excluded.is_own, updated_at = now();
end;
$$;

create function public.transfer_verdict(
  p_entry public.money_entries,
  p_other public.money_entries
)
returns text
language sql
stable
set search_path = ''
as $$
  select case
    when 'other' = any (signs) then null
    when 'own' = any (signs) and not 'unknown' = any (signs)
      and is_close and p_entry.amount = p_other.amount then 'transfer'
    when 'own' = any (signs) or not 'unknown' = any (signs) or is_close then 'ask'
  end
  from (
    select
      array[
        public.party_sign(p_entry, p_other.account_id),
        public.party_sign(p_other, p_entry.account_id)
      ] as signs,
      abs(extract(epoch from p_other.occurred_at - p_entry.occurred_at)) <= 900
        as is_close
  ) pair;
$$;

create function public.other_side_of(p_entry public.money_entries)
returns public.money_entries
language sql
stable
set search_path = ''
as $$
  select e
  from public.money_entries e
  cross join lateral (select public.transfer_verdict(p_entry, e) as verdict) pair
  where e.source in ('email', 'notification', 'statement')
    and e.status in ('recorded', 'needs_review')
    and e.transaction_id is not null
    and e.direction = case p_entry.direction when 'in' then 'out' else 'in' end
    and e.account_id <> p_entry.account_id
    and abs(extract(epoch from e.occurred_at - p_entry.occurred_at)) <= 86400
    and case p_entry.direction
      when 'in' then e.amount - p_entry.amount
      else p_entry.amount - e.amount
    end between 0 and 10000
    and pair.verdict is not null
  order by
    pair.verdict = 'transfer' desc,
    abs(e.amount - p_entry.amount),
    abs(extract(epoch from e.occurred_at - p_entry.occurred_at))
  limit 1;
$$;

create function public.transfer_already_known(p_entry public.money_entries)
returns uuid
language sql
stable
set search_path = ''
as $$
  select tr.id
  from public.account_transfers tr
  cross join lateral (
    select public.party_sign(
      p_entry,
      case p_entry.direction when 'out' then tr.to_account_id else tr.from_account_id end
    ) as sign
  ) party
  cross join lateral (
    select
      count(*) as mails,
      min(abs(extract(epoch from e.occurred_at - p_entry.occurred_at))) as seconds_apart
    from public.money_entries e
    where e.transfer_id = tr.id and e.direction <> 'transfer'
  ) seen
  where tr.amount = p_entry.amount
    and tr.transfer_date = (p_entry.occurred_at at time zone 'Asia/Jakarta')::date
    and p_entry.account_id =
      case p_entry.direction when 'out' then tr.from_account_id else tr.to_account_id end
    and not exists (
      select 1
      from public.money_entries e
      where e.transfer_id = tr.id
        and e.source = p_entry.source
        and e.account_id = p_entry.account_id
    )
    and party.sign <> 'other'
    and (party.sign <> 'unknown' or seen.mails = 0 or seen.seconds_apart <= 900)
  order by tr.created_at
  limit 1;
$$;

create or replace function public.record_money_entry_for(p_person_id uuid, p_entry jsonb)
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
    v_transfer_id := public.transfer_already_known(v_entry);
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
    v_other := public.other_side_of(v_entry);
    if v_other.id is not null then
      if public.transfer_verdict(v_entry, v_other) = 'transfer' then
        return public.money_entry_answer(public.save_entry_transfer(v_entry, v_other));
      end if;
      v_entry.reason := 'possible_transfer';
      v_entry := public.save_entry_transaction(v_entry);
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

create or replace function public.review_money_entry(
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
  elsif v_entry.reason = 'possible_transfer' and p_action in ('same', 'separate') then
    select * into v_other
    from public.money_entries
    where transaction_id = v_entry.matched_transaction_id
      and status in ('recorded', 'needs_review')
    order by created_at
    limit 1;
    perform public.learn_party(v_entry, p_action = 'same');
    perform public.learn_party(v_other, p_action = 'same');
    if p_action = 'same' then
      v_entry := public.save_entry_transfer(v_entry, v_other);
    elsif v_entry.transaction_id is null then
      v_entry := public.save_entry_transaction(v_entry);
    else
      update public.money_entries
      set status = 'recorded', reason = null, matched_transaction_id = null
      where id = v_entry.id
      returning * into v_entry;
    end if;
  elsif p_action = 'separate' and v_entry.reason = 'possible_double' then
    v_entry := public.save_entry_transaction(v_entry);
  else
    raise exception 'action_unknown';
  end if;
  return public.money_entry_answer(v_entry);
end;
$$;

create or replace function public.review_as_transfer(
  p_entry_id uuid,
  p_account_id uuid,
  p_other_account_id uuid,
  p_remember boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_entry public.money_entries;
  v_key text;
begin
  if not public.is_household_member() then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  perform pg_advisory_xact_lock(hashtext('dw_money_entries'));

  update public.money_entries
  set account_id = coalesce(account_id, p_account_id)
  where id = p_entry_id
    and status = 'needs_review'
    and reason in ('category', 'account')
  returning * into v_entry;
  if not found then
    raise exception 'entry_not_open';
  end if;
  if v_entry.account_id is null or p_other_account_id is null then
    raise exception 'transfer_accounts_missing';
  end if;
  if v_entry.account_id = p_other_account_id then
    raise exception 'transfer_same_account';
  end if;

  v_key := public.money_match_key(coalesce(v_entry.merchant, v_entry.note));
  delete from public.known_parties where match_key = v_key and not is_own;
  if p_remember and v_key is not null and not public.is_vague_party(v_key) then
    insert into public.transfer_rules (match_key, direction, account_id)
    values (v_key, v_entry.direction, p_other_account_id)
    on conflict (match_key, direction)
    do update set account_id = excluded.account_id, updated_at = now();
  end if;
  return public.money_entry_answer(
    public.turn_into_transfer(v_entry, p_other_account_id)
  );
end;
$$;

create or replace function public.other_account_of(p_entry public.money_entries, p_is_cash boolean)
returns uuid
language sql
stable
set search_path = ''
as $$
  select account_id
  from (
    select r.account_id, 1 as place
    from public.transfer_rules r
    where r.direction = p_entry.direction
      and r.match_key = public.money_match_key(p_entry.merchant)
      and not public.is_vague_party(r.match_key)
    union all
    select min(a.id::text)::uuid, 2
    from public.accounts a
    where p_is_cash and a.type = 'cash'
    having count(*) = 1
  ) found
  where p_entry.account_id is not null and account_id <> p_entry.account_id
  order by place
  limit 1;
$$;

create function public.correct_transfer(
  p_transfer_id uuid,
  p_direction text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_transfer public.account_transfers;
  v_entry public.money_entries;
  v_fee bigint;
  v_found boolean := false;
  v_category text;
  v_transaction_id uuid;
begin
  if not public.is_household_member() then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  perform pg_advisory_xact_lock(hashtext('dw_money_entries'));

  select * into v_transfer
  from public.account_transfers
  where id = p_transfer_id
  for update;
  if not found then
    raise exception 'transfer_not_found';
  end if;

  select max(amount) filter (where direction = 'out')
    - max(amount) filter (where direction = 'in')
  into v_fee
  from public.money_entries
  where transfer_id = p_transfer_id;
  if v_fee > 0 then
    delete from public.transactions
    where id = (
      select t.id
      from public.transactions t
      where t.type = 'pengeluaran'
        and t.category = 'Biaya admin'
        and t.amount = v_fee
        and t.account_id = v_transfer.from_account_id
        and t.transaction_date = v_transfer.transfer_date
        and not exists (
          select 1 from public.money_entries e where e.transaction_id = t.id
        )
      order by t.created_at
      limit 1
    );
  end if;

  for v_entry in
    select *
    from public.money_entries
    where transfer_id = p_transfer_id and direction in ('in', 'out')
    order by occurred_at, id
  loop
    v_found := true;
    perform public.learn_party(v_entry, false);
    if v_entry.is_category_guessed then
      v_entry.category := null;
    end if;
    v_entry.reason := 'possible_transfer';
    perform public.save_entry_transaction(v_entry);
  end loop;

  if v_found then
    update public.money_entries
    set status = 'undone'
    where transfer_id = p_transfer_id and direction = 'transfer';
  elsif p_direction in ('in', 'out') then
    v_category := coalesce(
      public.learned_category(null, v_transfer.description, p_direction),
      public.guess_category(v_transfer.description, p_direction)
    );
    insert into public.transactions
      (type, amount, category, description, account_id, recorded_by, transaction_date)
    values (
      case p_direction when 'in' then 'pemasukan' else 'pengeluaran' end,
      v_transfer.amount,
      v_category,
      v_transfer.description,
      case p_direction
        when 'in' then v_transfer.to_account_id
        else v_transfer.from_account_id
      end,
      v_transfer.recorded_by,
      v_transfer.transfer_date
    )
    returning id, account_id into v_transaction_id, v_entry.account_id;
    update public.money_entries
    set status = 'recorded',
        direction = p_direction,
        category = v_category,
        account_id = v_entry.account_id,
        to_account_id = null,
        transaction_id = v_transaction_id
    where transfer_id = p_transfer_id;
  else
    raise exception 'direction_missing';
  end if;

  delete from public.account_transfers where id = p_transfer_id;
end;
$$;

revoke execute on function
  public.is_vague_party(text),
  public.party_sign(public.money_entries, uuid),
  public.learn_party(public.money_entries, boolean),
  public.transfer_verdict(public.money_entries, public.money_entries),
  public.other_side_of(public.money_entries),
  public.transfer_already_known(public.money_entries),
  public.correct_transfer(uuid, text)
from public, anon, authenticated, service_role;

grant execute on function public.correct_transfer(uuid, text) to authenticated;

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.known_parties;
  end if;
end;
$$;
