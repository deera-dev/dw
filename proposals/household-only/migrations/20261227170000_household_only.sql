do $$
declare
  v_table record;
  v_view record;
begin
  for v_table in
    select c.oid::regclass as name, c.relrowsecurity as has_row_rules
    from pg_class c
    where c.relnamespace = 'public'::regnamespace
      and c.relkind in ('r', 'p')
      and c.relowner = (select oid from pg_roles where rolname = current_user)
      and not (c.relrowsecurity and exists (
        select 1 from pg_policy p
        where p.polrelid = c.oid and p.polname in ('household_only', 'household_members')
      ))
  loop
    if not v_table.has_row_rules then
      execute format(
        'create policy household_access on %s for all to authenticated using (true) with check (true)',
        v_table.name
      );
      execute format('alter table %s enable row level security', v_table.name);
    end if;
    execute format(
      'create policy household_members on %s as restrictive for all to public
       using ((select public.is_household_member()))
       with check ((select public.is_household_member()))',
      v_table.name
    );
  end loop;

  for v_view in
    select c.oid::regclass as name
    from pg_class c
    where c.relnamespace = 'public'::regnamespace
      and c.relkind = 'v'
      and c.relowner = (select oid from pg_roles where rolname = current_user)
  loop
    execute format('alter view %s set (security_invoker = true)', v_view.name);
  end loop;
end;
$$;

grant execute on function public.is_household_member() to anon, authenticated;

alter default privileges in schema public revoke all on tables from anon;
alter default privileges in schema public revoke all on sequences from anon;
alter default privileges in schema public revoke execute on functions from anon;
alter default privileges revoke execute on functions from public;
