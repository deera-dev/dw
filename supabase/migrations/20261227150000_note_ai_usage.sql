create table public.note_ai_usage (
  day date primary key,
  calls integer not null default 0 check (calls >= 0)
);

alter table public.note_ai_usage enable row level security;

revoke all on public.note_ai_usage from anon, authenticated;

create function public.claim_note_ai_call()
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  most_calls constant integer := 100;
  today constant date := (now() at time zone 'Asia/Jakarta')::date;
begin
  if not exists (select 1 from public.profiles where id = auth.uid()) then
    raise insufficient_privilege using message = 'Only the two accounts can file notes';
  end if;

  insert into public.note_ai_usage as usage (day, calls)
  values (today, 1)
  on conflict (day) do update set calls = usage.calls + 1
  where usage.calls < most_calls;

  return found;
end;
$$;

revoke all on function public.claim_note_ai_call() from public, anon;
grant execute on function public.claim_note_ai_call() to authenticated;
