create table public.open_logs (id integer primary key);
create view public.v_accounts as select * from public.accounts;
grant all on public.open_logs, public.v_accounts to anon, authenticated;

insert into public.open_logs values (1), (2);
insert into public.accounts (name, type, created_by)
select 'Rekening Contoh', 'bank', id from public.profiles where name = 'denny';
