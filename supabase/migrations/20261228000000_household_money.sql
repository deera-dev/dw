drop function if exists
  public.party_sign(public.money_entries, uuid),
  public.transfer_verdict(public.money_entries, public.money_entries),
  public.other_side_of(public.money_entries),
  public.transfer_already_known(public.money_entries),
  public.is_vague_party(text);

create table if not exists public.known_parties (
  match_key text primary key check (match_key <> ''),
  is_own boolean not null,
  updated_at timestamptz not null default now()
);

alter table public.known_parties enable row level security;

drop policy if exists household_only on public.known_parties;
create policy household_only on public.known_parties
  for all to authenticated
  using ((select public.is_household_member()))
  with check ((select public.is_household_member()));

revoke all on public.known_parties from anon, authenticated;
grant select, delete on public.known_parties to authenticated;

alter table public.money_entries
  add column is_other_account_guessed boolean not null default false;

alter table public.account_transfers
  add column fee_transaction_id uuid references public.transactions (id) on delete set null;

create index account_transfers_fee_transaction_id_idx
  on public.account_transfers (fee_transaction_id);

create type public.money_party as (
  key text,
  name text,
  place text,
  is_wallet boolean,
  is_bill boolean,
  is_top_up boolean
);

create type public.money_place as (name text, is_wallet boolean);

create function public.party_key(p_text text)
returns text
language sql
immutable
set search_path = ''
as $$
  select nullif(btrim(regexp_replace(
    regexp_replace(
      regexp_replace(lower(coalesce(p_text, '')), '\S*\d\S*', ' ', 'g'),
      '[*]', 'x', 'g'
    ),
    '[^[:alpha:]]+', ' ', 'g'
  )), '');
$$;

create function public.without_plain_words(p_key text)
returns text
language sql
immutable
set search_path = ''
as $$
  select string_agg(word, ' ' order by place)
  from regexp_split_to_table(p_key, ' ') with ordinality said (word, place)
  where word <> '' and word <> all (array[
    'transfer', 'tf', 'trf', 'transaksi', 'transaction', 'masuk', 'keluar', 'incoming',
    'outgoing', 'received', 'uang', 'antar', 'antarbank', 'sesama', 'lain', 'rekening',
    'account', 'bi', 'fast', 'bifast', 'online', 'realtime', 'real', 'time', 'skn', 'rtgs',
    'llg', 'ke', 'dari', 'to', 'from', 'kredit', 'credit', 'debit', 'berhasil', 'virtual',
    'va', 'qris', 'pembayaran', 'payment', 'topup', 'top', 'up', 'isi', 'saldo', 'pt',
    'indonesia', 'struk', 'nota', 'foto', 'bukti', 'dnid', 'pay', 'wallet', 'dompet',
    'digital'
  ]);
$$;

create function public.money_place_in(p_text text)
returns public.money_place
language sql
immutable
set search_path = ''
as $$
  select row(found.name, found.is_wallet)::public.money_place
  from (
  select places.rank, places.name, places.is_wallet
  from (select public.party_key(p_text) as key) said
  cross join (values
    (1, '\m(gopay|go pay|dompet anak bangsa)\M', 'GoPay', true),
    (2, '\m(dnid|espay debit)\M', 'DANA', true),
    (3, '\m(ovo|visionet)\M', 'OVO', true),
    (4, '\m(shopeepay|airpay)\M', 'ShopeePay', true),
    (5, '\m(linkaja|fintek karya nusantara)\M', 'LinkAja', true),
    (6, '\mflazz\M', 'Flazz', true),
    (7, '\me ?money\M', 'e-money', true),
    (8, '\mbrizzi\M', 'Brizzi', true),
    (9, '\mtapcash\M', 'TapCash', true),
    (20, '\m(blu|bca digital)\M', 'blu', false),
    (21, '\m(bca|bank central asia)\M', 'BCA', false),
    (22, '\m(bri|brimo|bank rakyat indonesia)\M', 'BRI', false),
    (23, '\m(bni|wondr|bank negara indonesia)\M', 'BNI', false),
    (24, '\m(mandiri|livin)\M', 'Mandiri', false),
    (25, '\mbtn\M', 'BTN', false),
    (26, '\m(bsi|bank syariah indonesia)\M', 'BSI', false),
    (27, '\mcimb\M', 'CIMB Niaga', false),
    (28, '\m(danamon|d bank)\M', 'Danamon', false),
    (29, '\mpermata\M', 'Permata', false),
    (30, '\mocbc\M', 'OCBC', false),
    (31, '\mmaybank\M', 'Maybank', false),
    (32, '\mbank mega\M', 'Bank Mega', false),
    (33, '\mpanin\M', 'Panin', false),
    (34, '\mjago\M', 'Jago', false),
    (35, '\m(jenius|btpn|smbc)\M', 'Jenius', false),
    (36, '\m(seabank|sea bank)\M', 'SeaBank', false),
    (37, '\m(superbank|super bank)\M', 'Superbank', false),
    (38, '\mkrom\M', 'Krom', false),
    (39, '\mallo bank\M', 'Allo Bank', false),
    (40, '\mline bank\M', 'LINE Bank', false)
  ) places (rank, pattern, name, is_wallet)
  where said.key ~ places.pattern
    or places.name = 'DANA'
      and said.key ~ '\mdana\M'
      and public.without_plain_words(said.key) = 'dana'
      and said.key !~ '\m(transfer|tf|trf|masuk|keluar|uang)\M'
  union all
  select 99, initcap(said.key), false
  from (select public.party_key(p_text) as key) said
  where said.key ~ '^bank \w+' or said.key ~ '^\w+ bank$'
  ) found
  order by found.rank
  limit 1;
$$;

create function public.read_party(p_text text, p_direction text)
returns public.money_party
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_first text := btrim(split_part(coalesce(p_text, ''), ',', 1));
  v_second text := nullif(btrim(split_part(coalesce(p_text, ''), ',', 2)), '');
  v_place_first public.money_place := public.money_place_in(v_first);
  v_place_second public.money_place := public.money_place_in(v_second);
  v_party public.money_party;
  v_left text;
begin
  v_party.key := public.party_key(p_text);
  v_party.is_top_up := coalesce(v_party.key ~ '\m(isi saldo|top ?up)\M', false);
  v_left := public.without_plain_words(public.party_key(v_first));

  if v_place_first.is_wallet then
    v_party.place := v_place_first.name;
    v_party.is_wallet := true;
    v_left := public.without_plain_words(regexp_replace(
      public.party_key(v_first),
      '\m(gopay|go pay|dompet anak bangsa|dana|ovo|visionet|shopeepay|airpay|linkaja|fintek karya nusantara|flazz|brizzi|tapcash|e ?money|espay debit|internasional|bca|mandiri|bri|bni)\M',
      ' ', 'g'
    ));
    v_party.name := case
      when v_place_second.name is null and v_second is not null and p_direction = 'out'
        or v_place_second.is_wallet
        then coalesce(public.without_plain_words(public.party_key(v_second)), v_left)
      else v_left
    end;
  elsif v_place_second.name is not null then
    v_party.place := v_place_second.name;
    v_party.is_wallet := v_place_second.is_wallet;
    v_party.name := v_left;
  elsif v_place_first.name is not null
    and public.without_plain_words(public.party_key(v_first)) !~ ' ' then
    v_party.place := v_place_first.name;
    v_party.name := public.without_plain_words(public.party_key(v_second));
  else
    v_party.is_bill := v_second is not null and p_direction = 'out';
    v_party.name := v_left;
  end if;
  v_party.is_wallet := coalesce(v_party.is_wallet, false);
  v_party.is_bill := coalesce(v_party.is_bill, false);
  v_party.name := nullif(nullif(btrim(v_party.name), ''), 'dana');
  return v_party;
end;
$$;

create function public.word_fits(p_said text, p_known text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select case
    when p_said ~ 'xx$' and p_known !~ 'xx$'
      then length(p_said) = length(p_known)
        and starts_with(p_known, regexp_replace(p_said, 'x+$', ''))
    when length(p_said) = 1 then starts_with(p_known, p_said)
    else p_said = p_known
  end;
$$;

create function public.name_fits(p_said text, p_known text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select p_said = p_known
    or cardinality(said) > 1 and cardinality(said) <= cardinality(known) and not exists (
      select 1
      from generate_subscripts(said, 1) place
      where not public.word_fits(said[place], known[place])
        and not (
          place = cardinality(said)
          and length(said[place]) > 2
          and starts_with(known[place], said[place])
        )
    )
  from (
    select string_to_array(p_said, ' ') as said, string_to_array(p_known, ' ') as known
  ) names;
$$;

create function public.has_their_first_name(p_name text)
returns boolean
language sql
stable
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p, regexp_split_to_table(p_name, ' ') word
    where length(word) > 2
      and public.word_fits(word, split_part(public.party_key(p.name), ' ', 1))
  );
$$;

create function public.whose_name(p_name text)
returns text
language sql
stable
set search_path = ''
as $$
  select case
    when exists (
      select 1 from public.known_parties k where k.match_key = p_name and not k.is_own
    ) then 'other'
    when exists (
      select 1
      from public.known_parties k
      where k.is_own and public.name_fits(p_name, k.match_key)
    ) then 'own'
    when not public.has_their_first_name(p_name) then 'strange'
    when exists (
      select 1
      from public.known_parties k,
        public.profiles p,
        regexp_split_to_table(p_name, ' ') word,
        regexp_split_to_table(k.match_key, ' ') known_word
      where k.is_own
        and known_word = split_part(public.party_key(p.name), ' ', 1)
        and public.word_fits(word, known_word)
    ) then 'namesake'
    else 'likely'
  end;
$$;

create function public.is_cash_move(p_entry public.money_entries)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(
    public.party_key(p_entry.merchant)
      ~ '\m((tarik|penarikan|setor|setoran) tunai|cash (withdrawal|deposit))\M',
    false
  );
$$;

create function public.own_money_sign(p_entry public.money_entries)
returns text
language plpgsql
stable
set search_path = ''
as $$
declare
  v_party public.money_party := public.read_party(
    coalesce(p_entry.merchant, p_entry.note), p_entry.direction
  );
  v_whose text;
begin
  if p_entry.source = 'note' then
    return case
      when v_party.key ~ '^(transfer|tf|trf|kirim|uang)( uang)? (ke|dari|buat) \w+$'
        and exists (
          select 1
          from public.profiles p
          where split_part(public.party_key(p.name), ' ', 1)
            = regexp_replace(v_party.key, '^.* ', '')
        )
        then 'own'
      else 'other'
    end;
  end if;
  if public.is_cash_move(p_entry) then
    return 'own';
  end if;
  if v_party.key is null or v_party.name is null and v_party.place is null then
    if not v_party.is_top_up then
      return 'unnamed';
    end if;
  end if;
  if exists (
    select 1
    from public.known_parties k
    where k.match_key in (v_party.key, v_party.name) and not k.is_own
  ) then
    return 'other';
  end if;
  if exists (
    select 1
    from public.known_parties k
    where k.match_key in (v_party.key, v_party.name) and k.is_own
  ) then
    return 'own';
  end if;
  v_whose := public.whose_name(v_party.name);
  if v_party.is_bill
    or (v_party.name is not null or v_party.place is null)
      and coalesce(v_whose, '-') not in ('own', 'likely')
      and public.learned_category(
        p_entry.merchant, p_entry.note, p_entry.direction
      ) is not null
  then
    return 'other';
  end if;
  if v_party.is_wallet then
    return case
      when v_party.name is null then
        case p_entry.direction when 'out' then 'own' else 'ask' end
      when v_whose in ('own', 'likely') then 'own'
      when v_whose = 'namesake' then 'ask'
      else 'other'
    end;
  end if;
  if v_party.name is null and v_party.place is not null then
    return case p_entry.direction when 'out' then 'own' else 'unnamed' end;
  end if;
  if v_whose = 'own' then
    return 'own';
  end if;
  if public.guess_category(v_party.key, p_entry.direction) <> 'Lainnya' then
    return 'other';
  end if;
  return case
    when v_whose in ('likely', 'namesake') or v_party.is_top_up then 'ask'
    else 'strange'
  end;
end;
$$;

create function public.is_plausible_fee(p_fee bigint)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select p_fee between 0 and 2500
    or p_fee in (2900, 3000, 3500, 4000, 4500, 5000, 6500, 7500);
$$;

create function public.bank_of(p_entry public.money_entries)
returns text
language sql
stable
set search_path = ''
as $$
  select coalesce(
    (public.money_place_in(o.bank)).name, (public.money_place_in(a.name)).name, a.name
  )
  from (select 1) one
  left join public.accounts a on a.id = p_entry.account_id
  left join public.mail_origins o on o.id = p_entry.origin_id;
$$;

create function public.pair_distance(
  p_one public.money_entries,
  p_two public.money_entries
)
returns numeric
language plpgsql
stable
set search_path = ''
as $$
declare
  v_out public.money_entries := case p_one.direction when 'out' then p_one else p_two end;
  v_in public.money_entries := case p_one.direction when 'out' then p_two else p_one end;
  v_seconds numeric := extract(epoch from v_in.occurred_at - v_out.occurred_at);
  v_fee bigint := v_out.amount - v_in.amount;
  v_to public.money_party;
  v_from public.money_party;
  v_goes_elsewhere boolean;
  v_comes_from_elsewhere boolean;
  v_window numeric;
begin
  if v_out.direction <> 'out' or v_in.direction <> 'in'
    or v_out.account_id is null or v_in.account_id is null
    or v_out.account_id = v_in.account_id
    or abs(v_seconds) > 86400
    or not public.is_plausible_fee(v_fee)
  then
    return null;
  end if;
  v_to := public.read_party(coalesce(v_out.merchant, v_out.note), 'out');
  v_from := public.read_party(coalesce(v_in.merchant, v_in.note), 'in');
  v_goes_elsewhere := coalesce(v_to.place <> public.bank_of(v_in), false);
  v_comes_from_elsewhere := coalesce(v_from.place <> public.bank_of(v_out), false);

  v_window := case
    when not v_goes_elsewhere and not v_comes_from_elsewhere
      then case v_fee when 0 then 86400 else 7200 end
    when v_goes_elsewhere and not v_to.is_wallet
      or v_comes_from_elsewhere and not v_from.is_wallet then 0
    when v_to.place = v_from.place then 7200
    when v_to.place is null or v_from.place is null then 3600
    else 0
  end;
  if abs(v_seconds) > v_window
    or (v_goes_elsewhere or v_comes_from_elsewhere) and v_seconds < -300 then
    return null;
  end if;
  return case when abs(v_seconds) <= 900 then 0 else 1000000 end
    + case when abs(v_seconds) <= 900 then v_fee else 0 end
    + abs(v_seconds) / 60;
end;
$$;

create or replace function public.guess_category(p_text text, p_direction text)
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
      (1, 'out', 'kopi|coffee|starbucks|arabica|kenangan|chatime|mixue|kfc|mcd|mcdonald|mcdonalds|hokben|solaria|cafe|kafe|resto|restaurant|restoran|makan|warung|warteg|bakso|baso|mie|bakmi|nasi|ayam|bebek|sate|soto|seafood|sushi|ramen|pizza|burger|roti|bakery|donat|kue|cake|risol|risoles|otak|gorengan|crispy|snack|jajan|jajanan|martabak|teh|tea|boba|juice|jus|dimsum|dapur|kitchen|catering|geprek|pecel|padang|steak|food|foodcourt|kantin|kuliner', array['Jajan', 'Makan', 'Makanan']),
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

create function public.new_guessed_account(p_name text, p_type text, p_person_id uuid)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_name text := p_name;
  v_number integer := 1;
  v_account_id uuid;
begin
  while exists (
    select 1 from public.accounts where lower(btrim(name)) = lower(v_name)
  ) loop
    v_number := v_number + 1;
    v_name := p_name || ' ' || v_number;
  end loop;
  insert into public.accounts (name, type, created_by, is_balance_known)
  values (v_name, p_type, p_person_id, false)
  returning id into v_account_id;
  return v_account_id;
end;
$$;

create function public.own_account_for(p_entry public.money_entries)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_party public.money_party := public.read_party(
    coalesce(p_entry.merchant, p_entry.note), p_entry.direction
  );
  v_person text;
  v_account_id uuid;
begin
  select r.account_id into v_account_id
  from public.transfer_rules r
  where r.direction = p_entry.direction
    and r.match_key = public.money_match_key(coalesce(p_entry.merchant, p_entry.note))
    and r.account_id <> p_entry.account_id;
  if found then
    return v_account_id;
  end if;

  if public.is_cash_move(p_entry) then
    select id into v_account_id
    from public.accounts
    where type = 'cash' and id <> p_entry.account_id
    order by created_at, id
    limit 1;
    return coalesce(
      v_account_id, public.new_guessed_account('Tunai', 'cash', p_entry.person_id)
    );
  end if;

  select p.name into v_person
  from public.profiles p, regexp_split_to_table(v_party.name, ' ') word
  where length(word) > 2
    and public.word_fits(word, split_part(public.party_key(p.name), ' ', 1))
  order by p.created_at, p.id
  limit 1;

  if v_party.place is not null then
    select a.id into v_account_id
    from public.accounts a
    where public.is_named_after(a.name, v_party.place)
      and a.type not in ('cash', 'saham')
      and a.id <> p_entry.account_id
    order by
      position(lower(v_person) in lower(a.name)) > 0 desc nulls last, a.created_at, a.id
    limit 1;
  else
    select o.account_id into v_account_id
    from public.mail_origins o
    join public.mail_origins own on own.id = p_entry.origin_id
    where o.bank = own.bank
      and o.mailbox <> own.mailbox
      and o.account_id <> p_entry.account_id
    limit 1;
    if v_account_id is null and v_person is not null then
      select a.id into v_account_id
      from public.accounts a
      where position(lower(v_person) in lower(a.name)) > 0
        and a.type not in ('cash', 'saham')
        and a.id <> p_entry.account_id
      order by a.created_at, a.id
      limit 1;
    end if;
  end if;
  return coalesce(v_account_id, public.new_guessed_account(
    concat_ws(
      ' ',
      coalesce(v_party.place, 'Rekening'),
      initcap(coalesce(v_person, case when v_party.place is null
        then coalesce(v_party.name, 'lain') end))
    ),
    'bank',
    p_entry.person_id
  ));
end;
$$;

create function public.tidy_after_transfer()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    delete from public.transactions where id = old.fee_transaction_id;
  end if;
  delete from public.accounts a
  where a.id in (old.from_account_id, old.to_account_id)
    and not a.is_balance_known
    and not exists (select 1 from public.transactions t where t.account_id = a.id)
    and not exists (select 1 from public.mail_origins o where o.account_id = a.id)
    and not exists (select 1 from public.transfer_rules r where r.account_id = a.id)
    and not exists (
      select 1
      from public.account_transfers tr
      where a.id in (tr.from_account_id, tr.to_account_id)
    );
  return null;
end;
$$;

create trigger tidy_after_transfer
  after delete or update of from_account_id, to_account_id on public.account_transfers
  for each row execute function public.tidy_after_transfer();

create function public.learn_from_transfer_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_entry public.money_entries;
  v_key text;
begin
  select * into v_entry
  from public.money_entries
  where transfer_id = new.id and direction in ('in', 'out')
  order by created_at
  limit 1;
  if not found or (
    select count(distinct direction)
    from public.money_entries
    where transfer_id = new.id and direction in ('in', 'out')
  ) > 1 then
    return null;
  end if;
  update public.money_entries
  set is_other_account_guessed = false
  where transfer_id = new.id;
  v_key := public.money_match_key(coalesce(v_entry.merchant, v_entry.note));
  if v_key is null then
    return null;
  end if;
  insert into public.transfer_rules (match_key, direction, account_id)
  values (
    v_key,
    v_entry.direction,
    case v_entry.direction when 'out' then new.to_account_id else new.from_account_id end
  )
  on conflict (match_key, direction)
  do update set account_id = excluded.account_id, updated_at = now();
  return null;
end;
$$;

create trigger learn_from_transfer_change
  after update of from_account_id, to_account_id on public.account_transfers
  for each row
  when (
    current_user = 'authenticated'
    and (new.from_account_id, new.to_account_id)
      is distinct from (old.from_account_id, old.to_account_id)
  )
  execute function public.learn_from_transfer_change();

create or replace function public.learn_party(p_entry public.money_entries, p_is_own boolean)
returns void
language plpgsql
set search_path = ''
as $$
declare
  v_party public.money_party := public.read_party(
    coalesce(p_entry.merchant, p_entry.note), p_entry.direction
  );
  v_key text := coalesce(v_party.name, v_party.key);
begin
  if v_key is null
    or v_party.name is null and (v_party.place is null or p_entry.direction = 'in')
  then
    return;
  end if;
  if not p_is_own then
    delete from public.transfer_rules
    where match_key = public.money_match_key(coalesce(p_entry.merchant, p_entry.note))
      and direction = p_entry.direction;
  end if;
  insert into public.known_parties (match_key, is_own)
  values (v_key, p_is_own)
  on conflict (match_key) do update set is_own = excluded.is_own, updated_at = now();
end;
$$;

create function public.save_fee(p_out public.money_entries, p_fee bigint)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if p_fee > 0 then
    insert into public.transactions
      (type, amount, category, description, account_id, recorded_by, transaction_date)
    values (
      'pengeluaran',
      p_fee,
      'Biaya admin',
      null,
      p_out.account_id,
      p_out.person_id,
      (p_out.occurred_at at time zone 'Asia/Jakarta')::date
    )
    returning id into v_id;
  end if;
  return v_id;
end;
$$;

create or replace function public.save_entry_transfer(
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
  insert into public.account_transfers (
    from_account_id, to_account_id, amount, description, transfer_date, recorded_by,
    fee_transaction_id
  )
  values (
    v_out.account_id,
    case when p_other.id is null then p_entry.to_account_id else v_in.account_id end,
    v_in.amount,
    coalesce(v_out.merchant, v_out.note),
    (v_out.occurred_at at time zone 'Asia/Jakarta')::date,
    v_out.person_id,
    public.save_fee(v_out, v_out.amount - v_in.amount)
  )
  returning id into v_transfer_id;

  delete from public.transactions
  where id in (p_entry.transaction_id, p_other.transaction_id);

  update public.money_entries
  set status = 'transfer',
      reason = null,
      transaction_id = null,
      matched_transaction_id = null,
      transfer_id = v_transfer_id,
      is_other_account_guessed = false
  where id in (p_entry.id, p_other.id);

  select * into p_entry from public.money_entries where id = p_entry.id;
  return p_entry;
end;
$$;

create or replace function public.turn_into_transfer(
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
      matched_transaction_id = null,
      transfer_id = v_transfer_id
  where id = p_entry.id
  returning * into p_entry;
  return p_entry;
end;
$$;

create function public.same_side_transfer(p_entry public.money_entries, p_sign text)
returns uuid
language sql
stable
set search_path = ''
as $$
  select tr.id
  from public.account_transfers tr
  cross join lateral (
    select
      count(*) filter (where e.direction <> 'transfer') as mails,
      bool_or(e.direction = p_entry.direction and e.amount = p_entry.amount) as is_same,
      bool_or(e.source = p_entry.source and e.direction = p_entry.direction) as is_there
    from public.money_entries e
    where e.transfer_id = tr.id
  ) seen
  where tr.transfer_date = (p_entry.occurred_at at time zone 'Asia/Jakarta')::date
    and p_entry.account_id =
      case p_entry.direction when 'out' then tr.from_account_id else tr.to_account_id end
    and not coalesce(seen.is_there, false)
    and case
      when seen.mails > 0 then coalesce(seen.is_same, false)
      else tr.amount = p_entry.amount and p_sign <> 'other'
    end
    and (p_entry.source <> 'note' or p_sign = 'own')
  order by tr.created_at
  limit 1;
$$;

create function public.join_transfer(
  p_entry public.money_entries,
  p_other public.money_entries
)
returns public.money_entries
language plpgsql
set search_path = ''
as $$
declare
  v_out public.money_entries := case p_entry.direction when 'out' then p_entry else p_other end;
  v_in public.money_entries := case p_entry.direction when 'out' then p_other else p_entry end;
begin
  update public.account_transfers
  set from_account_id = v_out.account_id,
      to_account_id = v_in.account_id,
      amount = v_in.amount,
      fee_transaction_id = public.save_fee(v_out, v_out.amount - v_in.amount),
      transfer_date = (v_out.occurred_at at time zone 'Asia/Jakarta')::date
  where id = p_other.transfer_id;

  delete from public.transactions where id = p_entry.transaction_id;
  update public.money_entries
  set status = 'transfer',
      reason = null,
      transaction_id = null,
      matched_transaction_id = null,
      transfer_id = p_other.transfer_id
  where id = p_entry.id;
  update public.money_entries
  set is_other_account_guessed = false
  where transfer_id = p_other.transfer_id;

  select * into p_entry from public.money_entries where id = p_entry.id;
  return p_entry;
end;
$$;

create function public.other_half_of(p_entry public.money_entries, p_sign text)
returns public.money_entries
language sql
stable
set search_path = ''
as $$
  select half
  from (
    select e as half, public.pair_distance(p_entry, e) as distance
    from public.money_entries e
    join public.account_transfers tr on tr.id = e.transfer_id
    where e.id <> p_entry.id
      and e.status = 'transfer'
      and e.direction <> p_entry.direction
      and e.direction in ('in', 'out')
      and tr.amount = e.amount
      and (
        e.is_other_account_guessed
        or p_entry.account_id =
          case p_entry.direction when 'out' then tr.from_account_id else tr.to_account_id end
      )
      and not exists (
        select 1
        from public.money_entries own
        where own.transfer_id = tr.id
          and own.direction in ('transfer', p_entry.direction)
      )
      and p_sign in ('own', 'ask', 'unnamed')
      and e.occurred_at between p_entry.occurred_at - interval '1 day'
        and p_entry.occurred_at + interval '1 day'
    union all
    select e, public.pair_distance(p_entry, e)
    from public.money_entries e
    where e.id <> p_entry.id
      and e.source in ('email', 'notification', 'statement')
      and e.status in ('recorded', 'needs_review')
      and e.reason is distinct from 'possible_double'
      and (e.transaction_id is not null or e.reason = 'possible_transfer')
      and e.direction <> p_entry.direction
      and e.occurred_at between p_entry.occurred_at - interval '1 day'
        and p_entry.occurred_at + interval '1 day'
      and p_sign in ('own', 'ask', 'unnamed')
      and case public.own_money_sign(e)
        when 'own' then true
        when 'ask' then p_sign in ('own', 'ask')
        when 'unnamed' then p_sign = 'own'
        else false
      end
  ) halves
  where distance is not null
  order by distance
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
      or public.own_money_sign(p_entry) <> 'unnamed'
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

create function public.settle_as_own(p_entry public.money_entries)
returns public.money_entries
language plpgsql
set search_path = ''
as $$
declare
  v_half public.money_entries := public.other_half_of(p_entry, 'own');
begin
  if v_half.status = 'transfer' then
    return public.join_transfer(p_entry, v_half);
  end if;
  if v_half.id is not null then
    return public.save_entry_transfer(p_entry, v_half);
  end if;
  p_entry := public.turn_into_transfer(p_entry, public.own_account_for(p_entry));
  update public.money_entries
  set is_other_account_guessed = true
  where id = p_entry.id
  returning * into p_entry;
  return p_entry;
end;
$$;

create function public.hold_entry(p_entry public.money_entries, p_matched_id uuid)
returns public.money_entries
language sql
set search_path = ''
as $$
  update public.money_entries
  set status = 'needs_review',
      reason = 'possible_transfer',
      matched_transaction_id = p_matched_id
  where id = p_entry.id
  returning *;
$$;

create function public.place_told_transfer(p_entry public.money_entries)
returns public.money_entries
language plpgsql
set search_path = ''
as $$
declare
  v_half public.money_entries;
begin
  if p_entry.account_id is null or p_entry.to_account_id is null then
    raise exception 'transfer_accounts_missing';
  end if;
  select e.* into v_half
  from public.money_entries e
  join public.account_transfers tr on tr.id = e.transfer_id
  where e.source <> p_entry.source
    and tr.transfer_date = (p_entry.occurred_at at time zone 'Asia/Jakarta')::date
    and p_entry.amount in (tr.amount, e.amount)
    and (
      e.direction = 'out'
        and e.account_id = p_entry.account_id
        and (tr.to_account_id = p_entry.to_account_id or e.is_other_account_guessed)
      or e.direction = 'in'
        and e.account_id = p_entry.to_account_id
        and (tr.from_account_id = p_entry.account_id or e.is_other_account_guessed)
    )
    and not exists (
      select 1
      from public.money_entries told
      where told.transfer_id = tr.id and told.source = p_entry.source
    )
  order by abs(extract(epoch from e.occurred_at - p_entry.occurred_at))
  limit 1;
  if v_half.id is null then
    return public.save_entry_transfer(p_entry, null);
  end if;

  update public.account_transfers
  set from_account_id = p_entry.account_id, to_account_id = p_entry.to_account_id
  where id = v_half.transfer_id;
  update public.money_entries
  set is_other_account_guessed = false
  where transfer_id = v_half.transfer_id;
  update public.money_entries
  set status = 'transfer', transfer_id = v_half.transfer_id
  where id = p_entry.id
  returning * into p_entry;
  return p_entry;
end;
$$;

create function public.same_mail_as(p_entry public.money_entries)
returns public.money_entries
language sql
stable
set search_path = ''
as $$
  select e
  from public.money_entries e
  join public.mail_origins theirs on theirs.id = e.origin_id
  join public.mail_origins own on own.id = p_entry.origin_id and own.bank = theirs.bank
  cross join lateral (
    select
      public.party_key(e.merchant) as theirs,
      public.party_key(p_entry.merchant) as own
  ) party
  where p_entry.source = 'email'
    and e.source = 'email'
    and e.id <> p_entry.id
    and e.status not in ('undone', 'merged')
    and e.direction = p_entry.direction
    and e.amount = p_entry.amount
    and e.occurred_at = p_entry.occurred_at
    and extract(second from e.occurred_at) <> 0
    and (
      party.own = party.theirs
      or theirs.id = own.id and (party.own is null or party.theirs is null)
    )
  order by e.created_at
  limit 1;
$$;

create function public.place_money_entry(p_entry public.money_entries)
returns public.money_entries
language plpgsql
set search_path = ''
as $$
declare
  v_other public.money_entries;
  v_match record;
  v_transfer_id uuid;
  v_type text := case p_entry.direction when 'in' then 'pemasukan' else 'pengeluaran' end;
  v_day date := (p_entry.occurred_at at time zone 'Asia/Jakarta')::date;
  v_has_time boolean := p_entry.source in ('email', 'notification');
  v_sign text;
begin
  if p_entry.direction = 'transfer' then
    return public.place_told_transfer(p_entry);
  end if;

  v_other := public.same_mail_as(p_entry);
  if v_other.id is not null then
    update public.money_entries
    set status = case when v_other.transfer_id is null then 'merged' else 'transfer' end,
        transaction_id = v_other.transaction_id,
        transfer_id = v_other.transfer_id
    where id = p_entry.id
    returning * into p_entry;
    return p_entry;
  end if;

  v_sign := public.own_money_sign(p_entry);
  v_transfer_id := public.same_side_transfer(p_entry, v_sign);
  if v_transfer_id is not null then
    update public.money_entries
    set status = 'transfer', transfer_id = v_transfer_id
    where id = p_entry.id
    returning * into p_entry;
    return p_entry;
  end if;

  select t.id, t.account_id = p_entry.account_id as same_account
  into v_match
  from public.transactions t
  left join lateral (
    select max(e.occurred_at) as occurred_at
    from public.money_entries e
    where e.transaction_id = t.id and e.source in ('email', 'notification')
  ) seen on true
  where t.type = v_type
    and t.amount = p_entry.amount
    and case
      when v_has_time and seen.occurred_at is not null
        then abs(extract(epoch from seen.occurred_at - p_entry.occurred_at)) <= 3600
      else t.transaction_date::date = v_day
    end
    and not exists (
      select 1
      from public.money_entries e
      where e.transaction_id = t.id and e.source = p_entry.source
    )
    and (
      t.account_id = p_entry.account_id
      or t.account_id is null
      or p_entry.account_id is null
      or p_entry.category is null
      or lower(btrim(t.category)) = lower(p_entry.category)
    )
  order by (t.account_id = p_entry.account_id) desc nulls last, t.created_at
  limit 1;

  if v_match.same_account then
    update public.transactions
    set category = p_entry.category
    where id = v_match.id and category = 'Belum dipilih' and p_entry.category is not null;
    update public.money_entries
    set status = 'recorded', reason = null
    where transaction_id = v_match.id
      and status = 'needs_review'
      and p_entry.category is not null;
    update public.money_entries
    set status = 'merged', transaction_id = v_match.id
    where id = p_entry.id
    returning * into p_entry;
    return p_entry;
  end if;

  if p_entry.account_id is not null and v_sign in ('own', 'ask', 'unnamed') then
    v_other := public.other_half_of(p_entry, v_sign);
    if v_other.id is not null then
      if v_sign = 'ask' then
        perform public.learn_party(p_entry, true);
      end if;
      if v_other.status = 'needs_review' and public.own_money_sign(v_other) = 'ask' then
        perform public.learn_party(v_other, true);
      end if;
      return case v_other.status
        when 'transfer' then public.join_transfer(p_entry, v_other)
        else public.save_entry_transfer(p_entry, v_other)
      end;
    end if;
  end if;
  if p_entry.account_id is not null and v_sign = 'own' then
    return public.settle_as_own(p_entry);
  end if;
  if v_match.id is not null then
    update public.money_entries
    set status = 'needs_review',
        reason = 'possible_double',
        matched_transaction_id = v_match.id
    where id = p_entry.id
    returning * into p_entry;
    return p_entry;
  end if;
  if p_entry.account_id is not null and v_sign = 'ask' then
    return public.hold_entry(p_entry, null);
  end if;

  if v_sign in ('strange', 'unnamed') and p_entry.source <> 'note' then
    select e.* into v_other
    from public.money_entries e
    where e.source in ('email', 'notification', 'statement')
      and e.status in ('recorded', 'needs_review')
      and e.transaction_id is not null
      and e.direction = case p_entry.direction when 'in' then 'out' else 'in' end
      and e.amount = p_entry.amount
      and e.account_id <> p_entry.account_id
      and abs(extract(epoch from e.occurred_at - p_entry.occurred_at)) <= 900
      and public.own_money_sign(e) in ('strange', 'unnamed')
    order by abs(extract(epoch from e.occurred_at - p_entry.occurred_at))
    limit 1;
    if v_other.id is not null then
      return public.hold_entry(p_entry, v_other.transaction_id);
    end if;
  end if;
  return public.save_entry_transaction(p_entry);
end;
$$;

create function public.settle_waiting()
returns void
language plpgsql
set search_path = ''
as $$
declare
  v_entry public.money_entries;
begin
  for v_entry in
    select *
    from public.money_entries
    where status = 'needs_review'
      and reason = 'possible_transfer'
      and matched_transaction_id is null
      and transaction_id is null
    order by occurred_at, id
  loop
    select * into v_entry from public.money_entries where id = v_entry.id;
    continue when v_entry.status <> 'needs_review';
    case public.own_money_sign(v_entry)
      when 'own' then perform public.settle_as_own(v_entry);
      when 'other' then perform public.save_entry_transaction(v_entry);
      else null;
    end case;
  end loop;
end;
$$;

create or replace function public.record_money_entry_for(p_person_id uuid, p_entry jsonb)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  v_entry public.money_entries;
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
    account_id, to_account_id, occurred_at, origin_id, status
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
    (p_entry ->> 'origin_id')::uuid,
    'recorded'
  )
  returning * into v_entry;

  v_entry := public.place_money_entry(v_entry);
  if (p_entry ->> 'remember')::boolean
    and v_entry.category is not null
    and v_entry.transaction_id is not null
    and v_entry.status in ('recorded', 'needs_review') then
    perform public.learn_category(v_entry, v_entry.category);
  end if;
  return public.money_entry_answer(v_entry);
end;
$$;

create or replace function public.record_bank_mail(p_key text, p_mail jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_origin public.mail_origins;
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
  perform public.record_money_entry_for(v_origin.person_id, jsonb_build_object(
    'source', 'email',
    'source_key', p_mail ->> 'message',
    'origin_id', v_origin.id,
    'direction', p_mail ->> 'direction',
    'amount', p_mail -> 'amount',
    'merchant', left(coalesce(
      p_mail ->> 'merchant',
      case when (p_mail ->> 'is_cash')::boolean
        then case p_mail ->> 'direction' when 'in' then 'Setor tunai' else 'Tarik tunai' end
      end
    ), 80),
    'account_id', v_origin.account_id,
    'occurred_at', case
      when v_occurred_at between now() - interval '60 days' and now() + interval '1 day'
        then v_occurred_at
      else now()
    end
  ));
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
  elsif p_action = 'same'
    and v_entry.matched_transaction_id is null
    and v_entry.reason <> 'possible_transfer' then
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
    if v_other.id is not null then
      perform public.learn_party(v_other, p_action = 'same');
    end if;
    if p_action = 'separate' then
      v_entry := public.save_entry_transaction(v_entry);
    elsif v_other.id is null then
      v_entry := public.settle_as_own(v_entry);
    else
      v_entry := public.save_entry_transfer(v_entry, v_other);
    end if;
    perform public.settle_waiting();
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
  delete from public.known_parties
  where not is_own and match_key in (
    public.party_key(v_entry.merchant),
    (public.read_party(v_entry.merchant, v_entry.direction)).name
  );
  if p_remember and v_key is not null and public.without_plain_words(v_key) is not null then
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

create or replace function public.correct_transfer(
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
  v_name text;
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
  if v_fee > 0 and v_transfer.fee_transaction_id is null then
    delete from public.transactions
    where id = (
      select t.id
      from public.transactions t
      where t.type = 'pengeluaran'
        and t.category = 'Biaya admin'
        and t.amount = v_fee
        and t.account_id = v_transfer.from_account_id
        and t.transaction_date::date = v_transfer.transfer_date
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
    v_name := (
      public.read_party(coalesce(v_entry.merchant, v_entry.note), v_entry.direction)
    ).name;
    if public.whose_name(v_name) is distinct from 'own'
      or not public.has_their_first_name(v_name) then
      perform public.learn_party(v_entry, false);
    end if;
    delete from public.transfer_rules
    where match_key = public.money_match_key(coalesce(v_entry.merchant, v_entry.note))
      and direction = v_entry.direction;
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

  update public.money_entries
  set is_other_account_guessed = false
  where transfer_id = p_transfer_id;
  delete from public.account_transfers where id = p_transfer_id;
  perform public.settle_waiting();
end;
$$;

create function public.mark_own_money(p_transaction_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_entry public.money_entries;
  v_transfer_id uuid;
begin
  if not public.is_household_member() then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  perform pg_advisory_xact_lock(hashtext('dw_money_entries'));

  select * into v_entry
  from public.money_entries
  where transaction_id = p_transaction_id
    and source in ('email', 'notification', 'statement')
    and direction in ('in', 'out')
    and account_id is not null
  order by (status <> 'merged') desc, created_at
  limit 1
  for update;
  if not found then
    raise exception 'entry_not_open';
  end if;

  delete from public.category_rules
  where match_on = 'merchant'
    and match_key = public.money_match_key(v_entry.merchant)
    and direction = v_entry.direction;
  perform public.learn_party(v_entry, true);
  update public.money_entries
  set status = 'transfer'
  where transaction_id = p_transaction_id and id <> v_entry.id;
  v_transfer_id := (public.settle_as_own(v_entry)).transfer_id;
  update public.money_entries
  set transfer_id = v_transfer_id
  where status = 'transfer'
    and transfer_id is null
    and transaction_id is null
    and id <> v_entry.id
    and direction = v_entry.direction
    and amount = v_entry.amount
    and account_id = v_entry.account_id
    and occurred_at::date = v_entry.occurred_at::date;
  perform public.settle_waiting();
end;
$$;

drop function if exists public.other_account_of(public.money_entries, boolean);
drop function if exists public.may_be_own_money(public.money_entries);

revoke execute on function
  public.party_key(text),
  public.without_plain_words(text),
  public.money_place_in(text),
  public.read_party(text, text),
  public.word_fits(text, text),
  public.name_fits(text, text),
  public.has_their_first_name(text),
  public.whose_name(text),
  public.is_cash_move(public.money_entries),
  public.own_money_sign(public.money_entries),
  public.is_plausible_fee(bigint),
  public.bank_of(public.money_entries),
  public.pair_distance(public.money_entries, public.money_entries),
  public.new_guessed_account(text, text, uuid),
  public.own_account_for(public.money_entries),
  public.tidy_after_transfer(),
  public.learn_from_transfer_change(),
  public.learn_party(public.money_entries, boolean),
  public.save_fee(public.money_entries, bigint),
  public.same_side_transfer(public.money_entries, text),
  public.join_transfer(public.money_entries, public.money_entries),
  public.other_half_of(public.money_entries, text),
  public.settle_as_own(public.money_entries),
  public.hold_entry(public.money_entries, uuid),
  public.place_told_transfer(public.money_entries),
  public.same_mail_as(public.money_entries),
  public.place_money_entry(public.money_entries),
  public.settle_waiting(),
  public.correct_transfer(uuid, text),
  public.mark_own_money(uuid)
from public, anon, authenticated, service_role;

grant execute on function
  public.correct_transfer(uuid, text),
  public.mark_own_money(uuid)
to authenticated;

insert into public.known_parties (match_key, is_own)
select distinct party.name, true
from public.money_entries e
cross join lateral public.read_party(e.merchant, e.direction) party
where e.status = 'transfer'
  and e.direction in ('in', 'out')
  and not party.is_bill
  and party.name ~ ' '
  and party.name !~ 'xx'
  and exists (
    select 1
    from public.profiles p, regexp_split_to_table(party.name, ' ') word
    where word = split_part(public.party_key(p.name), ' ', 1)
  )
on conflict (match_key) do nothing;

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
    and not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'known_parties'
    )
  then
    alter publication supabase_realtime add table public.known_parties;
  end if;
end;
$$;
