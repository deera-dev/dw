create or replace function public.automation_report(p_now timestamptz default now())
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_part record;
  v_answer jsonb;
  v_report jsonb := '{}'::jsonb;
begin
  for v_part in
    select * from (values
      ('menu', 'menu_automation'),
      ('staples', 'staples_overview'),
      ('order', 'order_ideas'),
      ('plan', 'plan_automation')
    ) as t (name, source)
  loop
    begin
      execute format('select public.%I($1)', v_part.source) into v_answer using p_now;
    exception when others then
      raise warning '% left out of the report: %', v_part.name, sqlerrm;
      v_answer := null;
    end;
    v_report := v_report || jsonb_build_object(v_part.name, v_answer);
  end loop;
  return v_report;
end;
$$;
