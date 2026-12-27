create table public.item_prices (
  entry_id uuid not null references public.money_entries (id) on delete cascade,
  position smallint not null check (position > 0),
  title text not null check (char_length(btrim(title)) between 1 and 80),
  unit text not null check (unit in ('piece', 'kg')),
  price bigint not null check (price > 0),
  total bigint not null check (total > 0),
  bought_on date not null,
  created_by uuid not null default auth.uid() references public.profiles (id),
  created_at timestamptz not null default now(),
  primary key (entry_id, position)
);

create index item_prices_title_idx
  on public.item_prices (lower(btrim(title)), bought_on desc);

alter table public.item_prices enable row level security;

create policy household_only on public.item_prices
  for all to authenticated
  using ((select public.is_household_member()))
  with check ((select public.is_household_member()));

revoke all on public.item_prices from anon;
grant select, insert, update, delete on public.item_prices to authenticated;

create function public.record_receipt_items(p_entry_id uuid, p_items jsonb)
returns void
language plpgsql
set search_path = ''
as $$
begin
  insert into public.item_prices (entry_id, position, title, unit, price, total, bought_on)
  select
    e.id,
    i.position,
    left(btrim(coalesce(i.item ->> 'listName', i.item ->> 'name')), 80),
    i.item ->> 'unit',
    greatest(round((i.item ->> 'total')::numeric / (i.item ->> 'quantity')::numeric), 1),
    round((i.item ->> 'total')::numeric),
    (e.occurred_at at time zone 'Asia/Jakarta')::date
  from public.money_entries e
  cross join lateral jsonb_array_elements(p_items) with ordinality i (item, position)
  where e.id = p_entry_id
    and e.status <> 'undone'
    and btrim(coalesce(i.item ->> 'listName', i.item ->> 'name', '')) <> ''
    and (i.item ->> 'total')::numeric >= 1
    and (i.item ->> 'quantity')::numeric > 0
  on conflict (entry_id, position) do nothing;

  update public.shopping_items s
  set is_done = true, cleared_at = now()
  where s.cleared_at is null
    and exists (
      select 1
      from public.money_entries e
      cross join lateral jsonb_array_elements(p_items) i (item)
      where e.id = p_entry_id
        and e.status <> 'undone'
        and lower(btrim(i.item ->> 'listName')) = lower(btrim(s.title))
        and (s.created_at at time zone 'Asia/Jakarta')::date
          <= (e.occurred_at at time zone 'Asia/Jakarta')::date
    );
end;
$$;

create function public.latest_item_prices()
returns table (title text, unit text, price bigint, total bigint, bought_on date)
language sql
stable
set search_path = ''
as $$
  select distinct on (lower(btrim(p.title)))
    p.title, p.unit, p.price, p.total, p.bought_on
  from public.item_prices p
  join public.money_entries e on e.id = p.entry_id
  where e.status <> 'undone'
  order by lower(btrim(p.title)), p.bought_on desc, p.created_at desc, p.position;
$$;

revoke execute on function
  public.record_receipt_items(uuid, jsonb),
  public.latest_item_prices()
from public, anon;

grant execute on function
  public.record_receipt_items(uuid, jsonb),
  public.latest_item_prices()
to authenticated;

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.item_prices;
  end if;
end;
$$;
