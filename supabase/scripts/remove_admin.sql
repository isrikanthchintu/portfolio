delete from public.admin_users
where user_id = (select id from auth.users where email = lower('you@example.com'));
