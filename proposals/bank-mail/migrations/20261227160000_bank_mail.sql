create table public.mail_origins (
  id uuid primary key default gen_random_uuid(),
  bank text not null check (char_length(bank) between 1 and 30),
  mailbox text not null check (mailbox ~ '^[0-9a-f]{64}$'),
  account_id uuid references public.accounts (id) on delete set null,
  person_id uuid not null references public.profiles (id),
  last_mail_at timestamptz not null default now(),
  unread_count integer not null default 0,
  created_at timestamptz not null default now(),
  unique (bank, mailbox)
);

create table public.transfer_rules (
  id uuid primary key default gen_random_uuid(),
  match_key text not null check (match_key <> ''),
  direction text not null check (direction in ('in', 'out')),
  account_id uuid not null references public.accounts (id) on delete cascade,
  updated_at timestamptz not null default now(),
  unique (match_key, direction)
);

create table public.mail_keys (
  id boolean primary key default true check (id),
  key_hash bytea not null,
  created_at timestamptz not null default now()
);

alter table public.money_entries
  add column origin_id uuid references public.mail_origins (id) on delete set null;

create index money_entries_origin_id_idx on public.money_entries (origin_id);
create index mail_origins_account_id_idx on public.mail_origins (account_id);
create index transfer_rules_account_id_idx on public.transfer_rules (account_id);

alter table public.mail_origins enable row level security;
alter table public.transfer_rules enable row level security;
alter table public.mail_keys enable row level security;

create policy household_only on public.mail_origins
  for all to authenticated
  using ((select public.is_household_member()))
  with check ((select public.is_household_member()));

create policy household_only on public.transfer_rules
  for all to authenticated
  using ((select public.is_household_member()))
  with check ((select public.is_household_member()));

revoke all on public.mail_origins, public.transfer_rules, public.mail_keys
from anon, authenticated;
grant select, delete, update (account_id) on public.mail_origins to authenticated;
grant select, delete, update (account_id) on public.transfer_rules to authenticated;

create function public.renew_mail_key()
returns text
language plpgsql
set search_path = ''
as $$
declare
  v_key text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  insert into public.mail_keys (key_hash)
  values (sha256(convert_to(v_key, 'UTF8')))
  on conflict (id) do update set key_hash = excluded.key_hash, created_at = now();
  return v_key;
end;
$$;

create function public.learn_mail_account()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.mail_origins
  set account_id = new.account_id
  where id = new.origin_id and account_id is null;

  update public.transactions t
  set account_id = new.account_id
  from public.money_entries e
  where e.origin_id = new.origin_id
    and e.account_id is null
    and e.transaction_id = t.id
    and t.account_id is null;

  update public.money_entries
  set account_id = new.account_id,
      status = case when reason = 'account' then 'recorded' else status end,
      reason = case when reason = 'account' then null else reason end
  where origin_id = new.origin_id and account_id is null;
  return null;
end;
$$;

create trigger learn_mail_account
  after update of account_id on public.money_entries
  for each row
  when (
    old.account_id is null and new.account_id is not null and new.origin_id is not null
  )
  execute function public.learn_mail_account();

create function public.turn_into_transfer(
  p_entry public.money_entries,
  p_other_account_id uuid
)
returns public.money_entries
language plpgsql
set search_path = ''
as $$
declare
  v_transfer_id uuid;
begin
  insert into public.account_transfers
    (from_account_id, to_account_id, amount, description, transfer_date, recorded_by)
  values (
    case p_entry.direction when 'out' then p_entry.account_id else p_other_account_id end,
    case p_entry.direction when 'out' then p_other_account_id else p_entry.account_id end,
    p_entry.amount,
    coalesce(p_entry.merchant, p_entry.note),
    (p_entry.occurred_at at time zone 'Asia/Jakarta')::date,
    p_entry.person_id
  )
  returning id into v_transfer_id;

  delete from public.transactions where id = p_entry.transaction_id;

  update public.money_entries
  set status = 'transfer',
      reason = null,
      transaction_id = null,
      transfer_id = v_transfer_id
  where id = p_entry.id
  returning * into p_entry;
  return p_entry;
end;
$$;

create function public.review_as_transfer(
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
  if p_remember and v_key is not null then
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

create function public.other_account_of(p_entry public.money_entries, p_is_cash boolean)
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
    union all
    select min(a.id::text)::uuid, 2
    from public.accounts a
    where p_is_cash and p_entry.direction = 'out' and a.type = 'cash'
    having count(*) = 1
  ) found
  where p_entry.account_id is not null and account_id <> p_entry.account_id
  order by place
  limit 1;
$$;

create function public.record_bank_mail(p_key text, p_mail jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_origin public.mail_origins;
  v_entry public.money_entries;
  v_answer jsonb;
  v_other_account_id uuid;
  v_unread boolean := coalesce((p_mail ->> 'unread')::boolean, false);
  v_occurred_at timestamptz := (p_mail ->> 'occurred_at')::timestamptz;
begin
  if not exists (
    select 1 from public.mail_keys where key_hash = sha256(convert_to(p_key, 'UTF8'))
  ) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if coalesce(p_mail ->> 'message', '') !~ '^[0-9a-f]{64}$'
    or not v_unread and p_mail ->> 'direction' not in ('in', 'out') then
    raise exception 'mail_wrong' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtext('dw_money_entries'));

  if exists (
    select 1
    from public.money_entries
    where source = 'email' and source_key = p_mail ->> 'message'
  ) then
    return;
  end if;

  insert into public.mail_origins (bank, mailbox, person_id, unread_count)
  values (
    p_mail ->> 'bank',
    p_mail ->> 'mailbox',
    (select id from public.profiles order by created_at, id limit 1),
    v_unread::integer
  )
  on conflict (bank, mailbox) do update
  set last_mail_at = now(),
      unread_count = public.mail_origins.unread_count + excluded.unread_count
  returning * into v_origin;
  if v_unread then
    return;
  end if;

  perform set_config('request.jwt.claim.sub', v_origin.person_id::text, true);
  perform set_config(
    'request.jwt.claims', jsonb_build_object('sub', v_origin.person_id)::text, true
  );
  v_answer := public.record_money_entry_for(v_origin.person_id, jsonb_build_object(
    'source', 'email',
    'source_key', p_mail ->> 'message',
    'direction', p_mail ->> 'direction',
    'amount', p_mail -> 'amount',
    'merchant', left(p_mail ->> 'merchant', 80),
    'account_id', v_origin.account_id,
    'occurred_at', case
      when v_occurred_at between now() - interval '60 days' and now() + interval '1 day'
        then v_occurred_at
      else now()
    end
  ));

  update public.money_entries
  set origin_id = v_origin.id
  where id = (v_answer ->> 'entry_id')::uuid
  returning * into v_entry;

  if v_entry.status = 'recorded' or v_entry.reason in ('category', 'account') then
    v_other_account_id := public.other_account_of(
      v_entry, coalesce((p_mail ->> 'is_cash')::boolean, false)
    );
    if v_other_account_id is not null then
      perform public.turn_into_transfer(v_entry, v_other_account_id);
    end if;
  end if;
end;
$$;

revoke execute on function
  public.renew_mail_key(),
  public.learn_mail_account(),
  public.turn_into_transfer(public.money_entries, uuid),
  public.other_account_of(public.money_entries, boolean),
  public.review_as_transfer(uuid, uuid, uuid, boolean),
  public.record_bank_mail(text, jsonb)
from public, anon, authenticated, service_role;

grant execute on function
  public.review_as_transfer(uuid, uuid, uuid, boolean)
to authenticated;

grant execute on function public.record_bank_mail(text, jsonb) to anon;

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table
      public.mail_origins,
      public.transfer_rules;
  end if;
end;
$$;
