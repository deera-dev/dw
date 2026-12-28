alter table public.shopping_items add column filled_by_dw_at timestamptz;

create function public.thing_words(p_title text)
returns text[]
language sql
immutable
set search_path = ''
as $$
  select coalesce(array_agg(w.word order by w.word collate "C"), array[]::text[])
  from regexp_split_to_table(lower(btrim(p_title)), '[^[:alpha:]]+') as w (word)
  where w.word <> '' and w.word <> all (string_to_array(
    'satu dua tiga empat lima setengah seperempat kg kilo gram gr g ons liter l ml '
      'papan butir bungkus bks pack pak botol kaleng ikat buah biji ekor lembar siung sachet '
      'kotak dus karung sendok sdm sdt secukupnya', ' '
  ));
$$;

create function public.thing_key(p_title text)
returns text
language sql
immutable
set search_path = ''
as $$
  select coalesce(
    nullif(array_to_string(public.thing_words(p_title), ' '), ''), lower(btrim(p_title))
  );
$$;

create table public.staples (
  thing text primary key check (thing <> ''),
  title text not null check (char_length(btrim(title)) between 1 and 80),
  is_tracked boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.staple_signs (
  thing text not null,
  sign text not null check (sign in ('bought', 'out', 'still')),
  noted_on date not null,
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  primary key (thing, sign, noted_on)
);

alter table public.staples enable row level security;
alter table public.staple_signs enable row level security;

create policy household_only on public.staples
  for all to authenticated
  using ((select public.is_household_member()))
  with check ((select public.is_household_member()));

create policy household_only on public.staple_signs
  for all to authenticated
  using ((select public.is_household_member()))
  with check ((select public.is_household_member()));

revoke all on public.staples, public.staple_signs from anon, authenticated;
grant select, insert, update on public.staples to authenticated;
grant select, insert on public.staple_signs to authenticated;

insert into public.staples (thing, title) values ('galon', 'Galon'), ('susu', 'Susu');

drop trigger if exists push_shopping_insert on public.shopping_items;

create trigger push_shopping_insert
  after insert on public.shopping_items
  for each row when (not new.is_done and new.filled_by_dw_at is null)
  execute function public.note_push_event('shopping');

create function public.staple_states(p_today date)
returns table (
  thing text,
  title text,
  is_tracked boolean,
  last_bought date,
  lasts_days integer,
  runs_out_on date,
  is_out boolean,
  is_on_list boolean,
  last_sign date
)
language sql
stable
set search_path = ''
as $$
  with purchases as (
    select i.title, (i.cleared_at at time zone 'Asia/Jakarta')::date as day
    from public.shopping_items i
    where i.is_done and i.cleared_at > i.created_at + interval '2 minutes'
    union
    select p.title, p.bought_on
    from public.item_prices p
    join public.money_entries e on e.id = p.entry_id and e.status <> 'undone'
  ),
  recent as (
    select public.thing_key(p.title) as thing, p.title, p.day,
      public.thing_words(p.title) as words,
      split_part(lower(btrim(p.title)), ' ', 1) as first_word
    from purchases p
    where p.day between p_today - 365 and p_today
  ),
  known as (
    select s.thing, s.title, s.is_tracked from public.staples s
    union all
    select r.thing, (array_agg(r.title order by r.day desc))[1], true
    from recent r
    where not exists (select 1 from public.staples s where s.thing = r.thing)
    group by r.thing
    having count(distinct r.day) >= 3
  ),
  bought as (
    select distinct k.thing, r.day
    from known k
    join recent r on r.thing = k.thing
      or (r.first_word = any (public.thing_words(k.title))
        and r.words @> public.thing_words(k.title))
    union
    select g.thing, g.noted_on
    from public.staple_signs g
    where g.sign = 'bought' and g.noted_on between p_today - 365 and p_today
  ),
  spans as (
    select b.thing, least(
      lead(b.day) over (partition by b.thing order by b.day),
      (
        select min(g.noted_on)
        from public.staple_signs g
        where g.thing = b.thing and g.sign = 'out' and g.noted_on > b.day
      )
    ) - b.day as days
    from bought b
  ),
  habits as (
    select
      s.thing,
      round(percentile_cont(0.5) within group (order by s.days))::integer as days
    from spans s
    where s.days between 2 and 120
    group by s.thing
    having count(*) >= 2
  ),
  signs as (
    select
      k.thing,
      (select max(b.day) from bought b where b.thing = k.thing) as bought_on,
      (select max(g.noted_on) from public.staple_signs g
        where g.thing = k.thing and g.sign = 'out' and g.noted_on <= p_today) as out_on,
      (select max(g.noted_on) from public.staple_signs g
        where g.thing = k.thing and g.sign = 'still' and g.noted_on <= p_today) as still_on
    from known k
  )
  select
    k.thing,
    k.title,
    k.is_tracked,
    s.bought_on,
    h.days,
    greatest(
      s.bought_on + h.days - case when h.days > 10 then 2 else 1 end,
      s.still_on + greatest(2, h.days / 4)
    ),
    coalesce(s.out_on > coalesce(s.bought_on, '-infinity')
      and s.out_on >= coalesce(s.still_on, '-infinity'), false),
    exists (
      select 1 from public.shopping_items i
      where i.cleared_at is null and public.thing_key(i.title) = k.thing
    ),
    greatest(s.bought_on, s.out_on, s.still_on)
  from known k
  join signs s on s.thing = k.thing
  left join habits h on h.thing = k.thing;
$$;

create function public.fill_shopping(p_now timestamptz default now())
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_today date := (p_now at time zone 'Asia/Jakarta')::date;
  v_filled integer;
begin
  insert into public.shopping_items (title, created_by, filled_by_dw_at)
  select s.title, (select p.id from public.profiles p order by p.created_at, p.id limit 1), p_now
  from public.staple_states(v_today) s
  where s.is_tracked
    and not s.is_on_list
    and s.runs_out_on <= v_today
    and v_today <= greatest(s.last_bought, s.last_sign) + 2 * s.lasts_days;
  get diagnostics v_filled = row_count;
  return v_filled;
end;
$$;

create function public.answer_staple(p_title text, p_sign text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_thing text := public.thing_key(p_title);
  v_today date := (clock_timestamp() at time zone 'Asia/Jakarta')::date;
  v_was_out boolean;
begin
  if not public.is_household_member() then
    raise exception 'not_allowed';
  end if;
  v_was_out := exists (
    select 1 from public.staple_signs
    where thing = v_thing and sign = 'out' and noted_on = v_today
  );
  delete from public.staple_signs
  where thing = v_thing and noted_on = v_today and sign <> p_sign
    and not (sign = 'out' and p_sign = 'bought');
  insert into public.staple_signs (thing, sign, noted_on)
  values (v_thing, p_sign, v_today)
  on conflict do nothing;

  if p_sign = 'out' then
    insert into public.shopping_items (title)
    select btrim(p_title)
    where not exists (
      select 1 from public.shopping_items i
      where i.cleared_at is null and public.thing_key(i.title) = v_thing
    );
  elsif p_sign = 'bought' then
    update public.shopping_items i
    set is_done = true, cleared_at = clock_timestamp()
    where i.cleared_at is null and public.thing_key(i.title) = v_thing;
  else
    delete from public.shopping_items i
    where i.cleared_at is null
      and (i.filled_by_dw_at is not null or v_was_out)
      and public.thing_key(i.title) = v_thing;
  end if;
end;
$$;

create function public.track_staple(p_title text, p_is_tracked boolean)
returns void
language sql
set search_path = ''
as $$
  insert into public.staples (thing, title, is_tracked)
  values (public.thing_key(p_title), btrim(p_title), p_is_tracked)
  on conflict (thing) do update set is_tracked = excluded.is_tracked;
$$;

create function public.staples_overview(p_now timestamptz default now())
returns jsonb
language sql
stable
set search_path = ''
as $$
  with states as (
    select s.*, (p_now at time zone 'Asia/Jakarta')::date as today
    from public.staple_states((p_now at time zone 'Asia/Jakarta')::date) s
    where s.is_tracked
  )
  select jsonb_build_object(
    'staples', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'title', s.title,
          'lastBought', s.last_bought,
          'lastsDays', s.lasts_days,
          'isOnList', s.is_on_list
        )
        order by lower(s.title)
      )
      from states s
    ), '[]'::jsonb),
    'added', coalesce((
      select jsonb_agg(i.title order by i.created_at)
      from public.shopping_items i
      where i.filled_by_dw_at is not null and i.cleared_at is null and not i.is_done
    ), '[]'::jsonb),
    'ask', (
      select s.title
      from states s
      where not s.is_on_list
        and not s.is_out
        and (s.last_sign is null or s.today - s.last_sign >= 4)
        and (s.lasts_days is null or s.today > s.last_sign + 2 * s.lasts_days)
      order by s.last_sign nulls first, s.thing
      limit 1
    )
  );
$$;

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.staples, public.staple_signs;
  end if;
end;
$$;

revoke execute on function public.thing_words(text) from public, anon;
revoke execute on function public.thing_key(text) from public, anon;
revoke execute on function public.staple_states(date) from public, anon;
revoke execute on function public.fill_shopping(timestamptz) from public, anon, authenticated;
revoke execute on function public.answer_staple(text, text) from public, anon;
revoke execute on function public.track_staple(text, boolean) from public, anon;
revoke execute on function public.staples_overview(timestamptz) from public, anon;
grant execute on function
  public.thing_words(text),
  public.thing_key(text),
  public.staple_states(date),
  public.staples_overview(timestamptz)
to authenticated, service_role;
grant execute on function
  public.answer_staple(text, text),
  public.track_staple(text, boolean)
to authenticated;
