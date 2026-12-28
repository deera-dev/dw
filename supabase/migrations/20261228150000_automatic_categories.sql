create table public.shop_categories (
  match_key text primary key check (match_key <> ''),
  shop_name text not null check (char_length(shop_name) between 1 and 60),
  status text not null default 'waiting'
    check (status in ('waiting', 'sent', 'answered', 'unknown', 'declined')),
  category text,
  tries smallint not null default 0,
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  constraint shop_categories_answered check ((status = 'answered') = (category is not null))
);

alter table public.shop_categories enable row level security;

create policy household_only on public.shop_categories
  for all to authenticated
  using ((select public.is_household_member()))
  with check ((select public.is_household_member()));

revoke all on public.shop_categories from anon, authenticated;
grant select on public.shop_categories to authenticated;

create function public.usual_categories()
returns table (name text, family text, same_as text)
language sql
immutable
set search_path = ''
as $$
  values
    ('Makan', 'food', 'Makan'), ('Makanan', 'food', 'Makan'), ('Jajan', 'food', 'Jajan'),
    ('Belanja', 'home', 'Belanja'), ('Belanja harian', 'home', 'Belanja'),
    ('Rumah', 'home', 'Rumah'),
    ('Transport', 'going', 'Transport'), ('Transportasi', 'going', 'Transport'),
    ('Bensin', 'going', 'Transport'),
    ('Tagihan', 'bills', 'Tagihan'), ('Cicilan', 'bills', 'Cicilan'),
    ('Kesehatan', 'care', 'Kesehatan'), ('Perawatan diri', 'care', 'Perawatan diri'),
    ('Hiburan', 'fun', 'Hiburan'), ('Pakaian', 'fun', 'Pakaian'),
    ('Elektronik', 'fun', 'Elektronik'), ('Hadiah', 'fun', 'Hadiah'),
    ('Liburan', 'trips', 'Liburan'), ('Jalan-Jalan', 'trips', 'Liburan'),
    ('Pendidikan', 'learning', 'Pendidikan'), ('Donasi', 'giving', 'Donasi'),
    ('Peliharaan', 'pets', 'Peliharaan'), ('Kucing', 'pets', 'Peliharaan');
$$;

create function public.join_pocket(p_category text)
returns void
language sql
set search_path = ''
as $$
  insert into public.pocket_categories (pocket_id, category)
  select c.pocket_id, own.name
  from public.usual_categories() own
  join public.usual_categories() close on close.family = own.family and close.name <> own.name
  join public.pocket_categories c
    on c.category_key = lower(close.name) and c.person_id is null
  join public.pockets p on p.id = c.pocket_id and p.kind = 'spending'
  where own.name = p_category
    and not exists (
      select 1 from public.transactions t where lower(btrim(t.category)) = lower(p_category)
    )
    and not exists (
      select 1 from public.pocket_categories k where k.category_key = lower(p_category)
    )
  order by p.created_at, p.id
  limit 1;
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
      (8, 'out', 'salon|barber|barbershop|spa|kosmetik|cosmetics|skincare|sociolla|guardian|watsons', array['Perawatan diri']),
      (9, 'out', 'laundry|ikea|informa|furniture|perabot|bangunan|mitra10|depo', array['Rumah']),
      (10, 'out', 'uniqlo|zara|fashion|clothing|butik|boutique|sepatu|shoes', array['Pakaian']),
      (11, 'out', 'gramedia|kursus|sekolah|universitas|course|academy', array['Pendidikan']),
      (12, 'out', 'cicilan|angsuran|kredivo|akulaku|finance|leasing', array['Cicilan']),
      (13, 'out', 'donasi|zakat|infaq|sedekah|baznas|kitabisa', array['Donasi']),
      (14, 'out', 'hotel|villa|traveloka|agoda|airbnb|airlines|garuda|citilink', array['Liburan', 'Jalan-Jalan']),
      (15, 'out', 'erafone|ibox|elektronik|electronic|electronics', array['Elektronik']),
      (16, 'in', 'gaji|payroll|salary', array['Gaji'])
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
    select s.category, 50, 0, 0
    from public.shop_categories s
    where p_direction = 'out'
      and s.match_key = public.money_match_key(p_text)
      and s.category is not null
    union all
    select 'Lainnya', 99, 0, 0
  ) guesses
  order by place, size desc, rank
  limit 1;
$$;

create function public.shop_name_of(p_merchant text)
returns text
language sql
stable
set search_path = ''
as $$
  with text as (
    select
      public.money_match_key(p_merchant) as words,
      public.read_party(p_merchant, 'out') as party
  )
  select left(words, 60)
  from text
  where p_merchant !~ ','
    and (party).place is null
    and not (party).is_top_up
    and coalesce(public.whose_name((party).name), 'strange') = 'strange'
    and words ~ '\m(pt|cv|ud|tbk|inc|ltd|corp|company|group|store|shop|outlet|official|online|com|indonesia|nusantara|studio|gallery|galeri|gym|fitness|hotel|inn|villa|tour|travel|tiket|ticket|optik|optical|motor|bengkel|garage|carwash|wash|florist|print|printing|percetakan|digital|media|tech|teknologi|living|mall|plaza|square|tower|center|centre|station|stasiun|terminal|bandara|airport|ruko|jalan|jl|hour|club|house|works|service|services|jakarta|bogor|depok|tangerang|bekasi|bandung|surabaya|semarang|yogyakarta|jogja|solo|malang|medan|bali|denpasar|bsd|serpong|bintaro|kemang|senopati|senayan|sudirman|thamrin|kuningan|palmerah|tebet|menteng|pondok indah|kelapa gading|kebayoran|cilandak|blok m)\M'
    and words !~ '\m(bpk|bapak|ibu|bu|pak|sdr|sdri|mas|mbak|haji|hj|ny|tn|an|a n)\M'
    and words !~ '\m(abdul|achmad|adi|adit|aditya|agus|agung|ahmad|aisyah|ajeng|aldi|ali|amalia|amelia|andi|andika|andre|andri|anggi|anggraini|ani|anisa|anita|annisa|anton|arief|arif|arya|asep|astuti|ayu|bagas|bagus|bambang|bayu|bella|budi|cahya|cahyo|candra|chandra|cindy|citra|dadang|danang|dani|dedi|denny|deni|desi|devi|dewi|dian|diana|dimas|dina|dinda|dodi|doni|dwi|edi|eka|eko|elisa|endah|erna|fadli|fahmi|fajar|farhan|fauzan|fauzi|febri|ferdi|fikri|firman|fitri|fitria|galih|gita|hadi|hana|handoko|hari|hartono|hasan|hendra|hendri|henny|heri|herman|hidayat|ika|ikhsan|ilham|imam|indah|indra|intan|irfan|irma|iwan|joko|jono|julia|kartika|khairul|kiki|krisna|kurnia|kurniawan|laila|lestari|lia|lina|linda|lukman|maria|maya|mega|muhamad|muhammad|mulyadi|mulyono|nanda|nia|nina|novi|novita|nugroho|nur|nurul|oktavia|pratama|pratiwi|prasetyo|purnomo|putra|putri|rahma|rahman|rahmat|rama|ramadhan|randi|rani|ratih|ratna|rendi|reza|rian|ridwan|rina|rini|riska|rizal|rizki|rizky|robert|rudi|rudy|sandi|santi|santoso|saputra|saputri|sari|septian|setiawan|sinta|siregar|siska|siti|slamet|sri|suharto|sulastri|sundari|supriyadi|surya|susanti|susanto|susi|sutrisno|suwandi|syahrul|taufik|teguh|tia|tina|tono|toni|tri|umar|utami|utomo|vina|wahyu|wati|wawan|widodo|wijaya|wulan|wulandari|yanti|yanto|yoga|yogi|yudi|yulia|yuliana|yuni|yusuf|zainal)\M';
$$;

create function public.can_wait_for_a_guess(p_entry public.money_entries)
returns boolean
language plpgsql
set search_path = ''
as $$
declare
  v_name text;
  v_status text;
begin
  if p_entry.direction = 'in' then
    return true;
  end if;
  v_name := public.shop_name_of(p_entry.merchant);
  if v_name is null then
    return false;
  end if;
  insert into public.shop_categories (match_key, shop_name)
  values (public.money_match_key(p_entry.merchant), v_name)
  on conflict (match_key) do nothing;
  select status into v_status
  from public.shop_categories
  where match_key = public.money_match_key(p_entry.merchant);
  return v_status <> 'unknown';
end;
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
    if v_category = 'Lainnya' and not public.can_wait_for_a_guess(p_entry) then
      v_category := null;
      v_is_guessed := false;
    end if;
    perform public.join_pocket(v_category);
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

create or replace function public.place_money_entry(p_entry public.money_entries)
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

  if v_match.same_account
    and v_sign in ('own', 'ask', 'unnamed')
    and not exists (
      select 1 from public.money_entries e where e.transaction_id = v_match.id
    )
    and (public.other_half_of(p_entry, v_sign)).id is not null
  then
    delete from public.transactions where id = v_match.id;
    v_match.id := null;
    v_match.same_account := false;
  end if;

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

create or replace function public.learn_from_change()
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
  if found and not (
    v_entry.is_category_guessed and v_entry.category is not distinct from new.category
  ) then
    perform public.learn_category(v_entry, new.category);
    update public.money_entries
    set category = btrim(new.category), is_category_guessed = false
    where id = v_entry.id;
  end if;
  return null;
end;
$$;

create function public.ask_the_category(p_match_key text)
returns void
language sql
set search_path = ''
as $$
  with asked as (
    update public.money_entries e
    set status = 'needs_review',
        reason = 'category',
        category = null,
        is_category_guessed = false
    from public.transactions t
    where t.id = e.transaction_id
      and t.category = 'Lainnya'
      and e.status = 'recorded'
      and e.is_category_guessed
      and e.category = 'Lainnya'
      and e.direction = 'out'
      and public.money_match_key(e.merchant) is not distinct from p_match_key
    returning e.transaction_id
  )
  update public.transactions
  set category = 'Belum dipilih'
  where id in (select transaction_id from asked);
$$;

create function public.put_guess(p_match_key text, p_from text, p_to text)
returns void
language sql
set search_path = ''
as $$
  with changed as (
    update public.money_entries e
    set category = p_to
    from public.transactions t
    where t.id = e.transaction_id
      and t.category = p_from
      and e.status = 'recorded'
      and e.is_category_guessed
      and e.category = p_from
      and e.direction = 'out'
      and public.money_match_key(e.merchant) = p_match_key
    returning e.transaction_id
  )
  update public.transactions
  set category = p_to
  where id in (select transaction_id from changed);
$$;

create function public.claim_shops()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_shops jsonb;
begin
  perform pg_advisory_xact_lock(hashtext('dw_money_entries'));
  perform public.ask_the_category(s.match_key)
  from public.shop_categories s
  where s.status = 'sent' and s.tries >= 3 and s.sent_at < now() - interval '10 minutes';
  update public.shop_categories
  set status = 'unknown'
  where status = 'sent' and tries >= 3 and sent_at < now() - interval '10 minutes';

  with next as (
    select match_key
    from public.shop_categories
    where status = 'waiting'
      or status = 'sent' and sent_at < now() - interval '10 minutes'
    order by created_at, match_key
    limit 20
  ),
  claimed as (
    update public.shop_categories s
    set status = 'sent', tries = s.tries + 1, sent_at = now()
    from next
    where s.match_key = next.match_key
    returning s.shop_name, s.match_key
  )
  select jsonb_agg(jsonb_build_object('key', match_key, 'name', shop_name) order by match_key)
  into v_shops
  from claimed;

  return jsonb_build_object(
    'shops', coalesce(v_shops, '[]'),
    'categories', (select jsonb_agg(name order by name) from public.categories_to_choose())
  );
end;
$$;

create function public.categories_to_choose()
returns table (name text)
language sql
stable
set search_path = ''
as $$
  with used as (
    select distinct on (lower(btrim(category))) btrim(category) as name
    from (
      select category from public.transactions where type = 'pengeluaran'
      union all
      select category from public.pocket_categories
    ) every
    where lower(btrim(category)) not in ('belum dipilih', 'lainnya', 'transfer', 'biaya admin')
      and char_length(btrim(category)) between 1 and 40
    order by lower(btrim(category)), btrim(category)
  )
  select u.name from used u
  union all
  select c.name
  from public.usual_categories() c
  where c.name = c.same_as
    and not exists (
      select 1
      from public.usual_categories() alike
      join used u on lower(u.name) = lower(alike.name)
      where alike.same_as = c.name and alike.name <> 'Bensin'
    );
$$;

create function public.save_shop_categories(p_answers jsonb)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_answer record;
  v_category text;
  v_saved integer := 0;
begin
  perform pg_advisory_xact_lock(hashtext('dw_money_entries'));
  for v_answer in
    select s.match_key, a.value ->> 'category' as category
    from jsonb_array_elements(p_answers) a
    join public.shop_categories s on s.match_key = a.value ->> 'key'
    where s.status = 'sent'
  loop
    select name into v_category
    from public.categories_to_choose()
    where name = v_answer.category;
    if v_category is null then
      update public.shop_categories set status = 'unknown' where match_key = v_answer.match_key;
      perform public.ask_the_category(v_answer.match_key);
      continue;
    end if;
    perform public.join_pocket(v_category);
    update public.shop_categories
    set status = 'answered', category = v_category
    where match_key = v_answer.match_key;
    perform public.put_guess(v_answer.match_key, 'Lainnya', v_category);
    v_saved := v_saved + 1;
  end loop;
  return v_saved;
end;
$$;

create function public.undo_shop_category(p_match_key text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_category text;
begin
  if not public.is_household_member() then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  perform pg_advisory_xact_lock(hashtext('dw_money_entries'));
  select category into v_category
  from public.shop_categories
  where match_key = p_match_key and status = 'answered'
  for update;
  if not found then
    return;
  end if;
  update public.shop_categories
  set status = 'declined', category = null
  where match_key = p_match_key;
  perform public.put_guess(p_match_key, v_category, 'Lainnya');
end;
$$;

create function public.settle_same_shop()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.match_on <> 'merchant' then
    return null;
  end if;
  with settled as (
    update public.money_entries e
    set status = 'recorded', reason = null, category = new.category
    where e.status = 'needs_review'
      and e.reason = 'category'
      and e.account_id is not null
      and e.direction = new.direction
      and public.money_match_key(e.merchant) = new.match_key
    returning e.transaction_id
  )
  update public.transactions
  set category = new.category
  where id in (select transaction_id from settled) and category = 'Belum dipilih';
  return null;
end;
$$;

create trigger settle_same_shop
  after insert or update of category on public.category_rules
  for each row execute function public.settle_same_shop();

create function public.wake_shop_sorter()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.shop_categories where status in ('waiting', 'sent')) then
    return;
  end if;
  perform net.http_post(
    url := 'https://sjksvdfvjzblqfkddrnn.supabase.co/functions/v1/sort-shops',
    headers := jsonb_build_object(
      'content-type', 'application/json',
      'x-cron-secret', s.cron_secret
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000
  )
  from public.push_settings s;
end;
$$;

create function public.note_new_shop()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.wake_shop_sorter();
  return null;
exception when others then
  raise warning 'shop sorter not woken: %', sqlstate;
  return null;
end;
$$;

create trigger note_new_shop
  after insert on public.shop_categories
  for each statement execute function public.note_new_shop();

revoke all on function
  public.usual_categories(),
  public.join_pocket(text),
  public.shop_name_of(text),
  public.can_wait_for_a_guess(public.money_entries),
  public.ask_the_category(text),
  public.put_guess(text, text, text),
  public.claim_shops(),
  public.categories_to_choose(),
  public.save_shop_categories(jsonb),
  public.undo_shop_category(text),
  public.settle_same_shop(),
  public.wake_shop_sorter(),
  public.note_new_shop()
from public, anon, authenticated;
grant execute on function public.undo_shop_category(text) to authenticated;
grant execute on function public.claim_shops(), public.save_shop_categories(jsonb) to service_role;

do $$
declare
  v_entry public.money_entries;
  v_category text;
begin
  for v_entry in
    select e.*
    from public.money_entries e
    join public.transactions t on t.id = e.transaction_id
    where e.status = 'recorded'
      and e.is_category_guessed
      and e.category = 'Lainnya'
      and t.category = 'Lainnya'
      and e.direction = 'out'
    order by e.occurred_at, e.id
  loop
    v_category := public.guess_category(v_entry.merchant, 'out');
    if v_category <> 'Lainnya' then
      perform public.join_pocket(v_category);
      perform public.put_guess(
        public.money_match_key(v_entry.merchant), 'Lainnya', v_category
      );
    elsif not public.can_wait_for_a_guess(v_entry) then
      perform public.ask_the_category(public.money_match_key(v_entry.merchant));
    end if;
  end loop;
end;
$$;

do $$
begin
  if to_regprocedure('cron.schedule(text,text,text)') is not null then
    perform cron.schedule('sort-shops', '23 * * * *', 'select public.wake_shop_sorter()');
  end if;
end;
$$;
