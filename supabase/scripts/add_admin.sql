insert into public.admin_users (user_id)
select id from auth.users where email = lower('you@example.com')
on conflict (user_id) do nothing;

select u.email, a.created_at
from public.admin_users a
join auth.users u on u.id = a.user_id;
