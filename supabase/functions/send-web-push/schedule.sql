create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.schedule('send-web-push', '* * * * *', 'select public.push_tick()');
