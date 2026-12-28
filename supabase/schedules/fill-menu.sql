create extension if not exists pg_cron;

select cron.schedule('fill-menu', '30 12,22 * * *', 'select public.fill_menu()');
