alter table public.accounts
  add column is_balance_known boolean not null default true;

alter table public.money_entries
  add column is_category_guessed boolean not null default false;

create function public.set_account_balance(p_account_id uuid, p_balance numeric)
returns void
language plpgsql
set search_path = ''
as $$
begin
  if p_balance is null then
    raise exception 'balance_missing' using errcode = '22023';
  end if;
  update public.accounts a
  set initial_balance = p_balance
        - coalesce((
          select sum(case t.type when 'pemasukan' then t.amount else -t.amount end)
          from public.transactions t
          where t.account_id = a.id
        ), 0)
        - coalesce((
          select sum(case when tr.to_account_id = a.id then tr.amount else -tr.amount end)
          from public.account_transfers tr
          where a.id in (tr.from_account_id, tr.to_account_id)
        ), 0),
      is_balance_known = true
  where a.id = p_account_id;
  if not found then
    raise exception 'account_not_found';
  end if;
end;
$$;

create function public.is_named_after(p_name text, p_bank text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(
    position(' ' || own.bank || ' ' in own.name) > 0
    and not exists (
      select 1
      from unnest(array[
        'bca', 'blu', 'bri', 'brimo', 'bni', 'mandiri', 'livin', 'btn', 'bsi', 'cimb',
        'danamon', 'permata', 'ocbc', 'maybank', 'mega', 'panin', 'jago', 'jenius',
        'seabank', 'superbank', 'krom', 'allo', 'ovo', 'gopay', 'shopeepay', 'linkaja'
      ]) other
      where position(' ' || other || ' ' in own.name) > 0
        and position(' ' || other || ' ' in ' ' || own.bank || ' ') = 0
        and not (own.bank = 'blu' and other = 'bca')
    ),
    false
  )
  from (
    select public.money_match_key(p_bank) as bank,
      ' ' || public.money_match_key(p_name) || ' ' as name
  ) own;
$$;

create function public.mail_account_for(p_origin public.mail_origins)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_found uuid[];
  v_name text := p_origin.bank;
  v_number integer := 1;
  v_account_id uuid;
begin
  select array_agg(a.id) into v_found
  from public.accounts a
  where public.is_named_after(a.name, p_origin.bank)
    and a.type not in ('cash', 'saham')
    and not exists (
      select 1
      from public.mail_origins o
      where o.account_id = a.id and o.id <> p_origin.id
    );
  if cardinality(v_found) = 1 then
    return v_found[1];
  end if;
  if cardinality(v_found) > 1 then
    return null;
  end if;

  while exists (
    select 1 from public.accounts where lower(btrim(name)) = lower(v_name)
  ) loop
    v_number := v_number + 1;
    v_name := p_origin.bank || ' ' || v_number;
  end loop;
  insert into public.accounts (name, type, created_by, is_balance_known)
  values (v_name, 'bank', p_origin.person_id, false)
  returning id into v_account_id;
  return v_account_id;
end;
$$;

create function public.move_mail_account()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(hashtext('dw_money_entries'));

  update public.transactions t
  set account_id = new.account_id
  from public.money_entries e
  where e.origin_id = new.id
    and e.transaction_id = t.id
    and t.account_id is not distinct from old.account_id;

  update public.account_transfers tr
  set from_account_id =
        case e.direction when 'out' then new.account_id else tr.from_account_id end,
      to_account_id =
        case e.direction when 'in' then new.account_id else tr.to_account_id end
  from public.money_entries e
  where e.origin_id = new.id
    and e.transfer_id = tr.id
    and old.account_id =
      case e.direction when 'out' then tr.from_account_id else tr.to_account_id end
    and new.account_id <>
      case e.direction when 'out' then tr.to_account_id else tr.from_account_id end;

  update public.money_entries
  set account_id = new.account_id,
      status = case when reason = 'account' then 'recorded' else status end,
      reason = case when reason = 'account' then null else reason end
  where origin_id = new.id and account_id is not distinct from old.account_id;
  return null;
end;
$$;

create trigger move_mail_account
  after update of account_id on public.mail_origins
  for each row
  when (new.account_id is not null and new.account_id is distinct from old.account_id)
  execute function public.move_mail_account();

create function public.may_be_own_money(p_entry public.money_entries)
returns boolean
language sql
stable
set search_path = ''
as $$
  select found.words is null
    or found.words ~ '\m(isi saldo|top ?up|tarik tunai|penarikan tunai|setor tunai|cardless|cash withdrawal|cash deposit)\M'
    or p_entry.direction = 'out'
      and found.words ~ '\m(ovo|dana|gopay|shopeepay|linkaja|flazz|e ?money|brizzi|tapcash)\M'
    or exists (
      select 1
      from public.profiles p, regexp_split_to_table(public.money_match_key(p.name), ' ') word
      where length(word) > 2 and ' ' || found.words || ' ' like '% ' || word || ' %'
    )
  from (select public.money_match_key(coalesce(p_entry.merchant, p_entry.note)) as words) found;
$$;

create function public.guess_category(p_text text, p_direction text)
returns text
language sql
stable
set search_path = ''
as $$
  with used as (
    select distinct on (lower(btrim(category))) btrim(category) as name
    from (
      select category from public.transactions
      where type = case p_direction when 'in' then 'pemasukan' else 'pengeluaran' end
      union all
      select category from public.category_rules where direction = p_direction
      union all
      select category from public.pocket_categories where p_direction = 'out'
    ) every
    where category <> 'Belum dipilih'
  ),
  hints (place, direction, words, names) as (
    values
      (1, 'out', 'kopi|coffee|cafe|kafe|resto|restaurant|restoran|makan|warung|warteg|bakso|baso|mie|bakmi|nasi|ayam|bebek|sate|soto|seafood|sushi|ramen|pizza|burger|roti|bakery|donat|kue|cake|risol|risoles|otak|gorengan|crispy|snack|jajan|jajanan|martabak|teh|tea|boba|juice|jus|dimsum|dapur|kitchen|catering|geprek|pecel|padang|steak|food|foodcourt|kantin|kuliner', array['Jajan', 'Makan', 'Makanan']),
      (2, 'out', 'apotek|apotik|pharmacy|farma|klinik|clinic|rs|rsia|rsud|hospital|dokter|dental|laboratorium', array['Kesehatan']),
      (3, 'out', 'petshop|pet|vet|kucing', array['Kucing', 'Peliharaan']),
      (4, 'out', 'grab|gojek|maxim|bluebird|taksi|taxi|parkir|parking|tol|mrt|lrt|krl|kai|transjakarta|spbu|pertamina|bensin|bbm', array['Transport', 'Transportasi', 'Bensin']),
      (5, 'out', 'pln|listrik|pdam|telkom|indihome|telkomsel|indosat|smartfren|pulsa|internet|wifi|bpjs|pajak', array['Tagihan']),
      (6, 'out', 'netflix|spotify|youtube|disney|cgv|xxi|bioskop|cinema|steam', array['Hiburan']),
      (7, 'out', 'indomaret|alfamart|alfamidi|superindo|hypermart|transmart|supermarket|minimarket|swalayan|mart|market|pasar|sayur|buah|tokopedia|shopee|lazada|blibli|tiktok|toko', array['Belanja', 'Belanja harian']),
      (8, 'in', 'gaji|payroll|salary', array['Gaji'])
  ),
  found as (select ' ' || public.money_match_key(p_text) || ' ' as words)
  select name
  from (
    select u.name, 0 as place, length(u.name) as size, 0 as rank
    from used u, found f
    where position(' ' || public.money_match_key(u.name) || ' ' in f.words) > 0
    union all
    select coalesce(u.name, n.name), h.place, 0,
      n.rank + case when u.name is null then 100 else 0 end
    from hints h
    cross join found f
    cross join unnest(h.names) with ordinality n (name, rank)
    left join used u on lower(u.name) = lower(n.name)
    where h.direction = p_direction and f.words ~ ('\m(' || h.words || ')\M')
    union all
    select 'Lainnya', 9, 0, 0
  ) guesses
  order by place, size desc, rank
  limit 1;
$$;

create or replace function public.save_entry_transaction(p_entry public.money_entries)
returns public.money_entries
language plpgsql
set search_path = ''
as $$
declare
  v_category text := coalesce(
    p_entry.category,
    public.learned_category(p_entry.merchant, p_entry.note, p_entry.direction)
  );
  v_is_guessed boolean := v_category is null
    and p_entry.source in ('email', 'notification', 'statement')
    and (
      p_entry.reason is not distinct from 'possible_transfer'
      or not public.may_be_own_money(p_entry)
    );
  v_reason text;
  v_transaction_id uuid;
begin
  if v_is_guessed then
    v_category := public.guess_category(
      coalesce(p_entry.merchant, p_entry.note), p_entry.direction
    );
  end if;
  v_reason := case
    when v_category is null then 'category'
    when p_entry.account_id is null then 'account'
  end;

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
      is_category_guessed = v_is_guessed,
      status = case when v_reason is null then 'recorded' else 'needs_review' end,
      reason = v_reason
  where id = p_entry.id
  returning * into p_entry;
  return p_entry;
end;
$$;

create function public.learn_from_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_entry public.money_entries;
begin
  select * into v_entry
  from public.money_entries
  where transaction_id = new.id
    and source in ('email', 'notification', 'statement')
    and status = 'recorded'
  order by created_at
  limit 1;
  if found then
    perform public.learn_category(v_entry, new.category);
    update public.money_entries
    set category = btrim(new.category), is_category_guessed = false
    where id = v_entry.id;
  end if;
  return null;
end;
$$;

create trigger learn_from_change
  after update of category on public.transactions
  for each row
  when (new.category is distinct from old.category and btrim(new.category) <> '')
  execute function public.learn_from_change();

create function public.prefer_told_category()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.transactions
  set category = new.category
  where id = new.transaction_id
    and exists (
      select 1
      from public.money_entries e
      where e.transaction_id = new.transaction_id and e.is_category_guessed
    );
  return null;
end;
$$;

create trigger prefer_told_category
  after update of status on public.money_entries
  for each row
  when (
    new.status = 'merged' and new.category is not null and not new.is_category_guessed
  )
  execute function public.prefer_told_category();

create or replace function public.record_bank_mail(p_key text, p_mail jsonb)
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
  if v_origin.account_id is null then
    update public.mail_origins
    set account_id = public.mail_account_for(v_origin)
    where id = v_origin.id
    returning * into v_origin;
  end if;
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
  public.set_account_balance(uuid, numeric),
  public.is_named_after(text, text),
  public.mail_account_for(public.mail_origins),
  public.move_mail_account(),
  public.may_be_own_money(public.money_entries),
  public.guess_category(text, text),
  public.learn_from_change(),
  public.prefer_told_category()
from public, anon, authenticated, service_role;

grant execute on function public.set_account_balance(uuid, numeric) to authenticated;

do $$
declare
  v_origin public.mail_origins;
  v_entry public.money_entries;
  v_learned text;
  v_category text;
begin
  for v_origin in
    select *
    from public.mail_origins o
    where o.account_id is null
      and exists (select 1 from public.money_entries e where e.origin_id = o.id)
    order by o.created_at, o.id
  loop
    perform set_config('request.jwt.claim.sub', v_origin.person_id::text, true);
    perform set_config(
      'request.jwt.claims', jsonb_build_object('sub', v_origin.person_id)::text, true
    );
    update public.mail_origins
    set account_id = public.mail_account_for(v_origin)
    where id = v_origin.id;
  end loop;

  for v_entry in
    select *
    from public.money_entries
    where source = 'email' and status = 'needs_review' and reason = 'category'
    order by occurred_at
  loop
    v_learned := public.learned_category(
      v_entry.merchant, v_entry.note, v_entry.direction
    );
    continue when v_learned is null and public.may_be_own_money(v_entry);
    v_category := coalesce(
      v_learned, public.guess_category(v_entry.merchant, v_entry.direction)
    );
    update public.transactions set category = v_category where id = v_entry.transaction_id;
    update public.money_entries
    set category = v_category,
        is_category_guessed = v_learned is null,
        status = case when account_id is null then status else 'recorded' end,
        reason = case when account_id is null then 'account' end
    where id = v_entry.id;
  end loop;
end;
$$;
