create extension if not exists pg_cron;

select cron.schedule('fill-in', '30 12,22 * * *', 'select public.fill_in()');
