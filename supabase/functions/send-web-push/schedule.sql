create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.schedule(
  'send-web-push',
  '*/5 * * * *',
  $$
  select net.http_post(
    url := 'https://sjksvdfvjzblqfkddrnn.supabase.co/functions/v1/send-web-push',
    headers := jsonb_build_object('x-cron-secret', cron_secret),
    body := '{}'::jsonb
  )
  from public.push_settings;
  $$
);
