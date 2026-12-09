create table if not exists public.admin_users (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.visitor_logs (
  id bigint generated always as identity primary key,
  visitor_id uuid not null,
  page_url text not null check (char_length(page_url) between 1 and 512),
  referrer text check (referrer is null or char_length(referrer) <= 255),
  device_type text not null check (device_type in ('mobile', 'desktop', 'tablet')),
  visited_at timestamptz not null default now()
);

create index if not exists visitor_logs_visited_at_idx
  on public.visitor_logs (visited_at desc) include (visitor_id);

create index if not exists visitor_logs_visitor_page_idx
  on public.visitor_logs (visitor_id, page_url, visited_at desc);

create table if not exists public.contact_requests (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 100),
  email text not null check (char_length(email) between 3 and 254),
  phone text check (phone is null or char_length(phone) <= 32),
  subject text check (subject is null or char_length(subject) <= 150),
  message text check (message is null or char_length(message) between 1 and 5000),
  status text not null default 'new' check (status in ('new', 'contacted', 'completed')),
  email_status text not null default 'pending' check (email_status in ('pending', 'sent', 'failed')),
  content_hash text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists contact_requests_created_at_idx
  on public.contact_requests (created_at desc);

create index if not exists contact_requests_status_created_at_idx
  on public.contact_requests (status, created_at desc);

create index if not exists contact_requests_content_hash_idx
  on public.contact_requests (content_hash, created_at desc);

create table if not exists public.rate_limits (
  key text not null,
  window_start timestamptz not null,
  hits integer not null default 0,
  primary key (key, window_start)
);

create index if not exists rate_limits_window_start_idx
  on public.rate_limits (window_start);

alter table public.admin_users enable row level security;
alter table public.visitor_logs enable row level security;
alter table public.contact_requests enable row level security;
alter table public.rate_limits enable row level security;

revoke all on table public.admin_users from anon, authenticated;
revoke all on table public.visitor_logs from anon, authenticated;
revoke all on table public.contact_requests from anon, authenticated;
revoke all on table public.rate_limits from anon, authenticated;

grant select, insert, update, delete on table public.visitor_logs to service_role;
grant select, insert, update, delete on table public.contact_requests to service_role;
grant select, insert, update, delete on table public.rate_limits to service_role;
grant select, insert, update, delete on table public.admin_users to service_role;

grant select on table public.admin_users to authenticated;
grant select on table public.visitor_logs to authenticated;
grant select, delete on table public.contact_requests to authenticated;
grant update (status) on table public.contact_requests to authenticated;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.admin_users where user_id = (select auth.uid())
  );
$$;

revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

drop policy if exists "Admins read own membership" on public.admin_users;
create policy "Admins read own membership"
  on public.admin_users for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "Admins read visitor logs" on public.visitor_logs;
create policy "Admins read visitor logs"
  on public.visitor_logs for select to authenticated
  using ((select public.is_admin()));

drop policy if exists "Admins read contact requests" on public.contact_requests;
create policy "Admins read contact requests"
  on public.contact_requests for select to authenticated
  using ((select public.is_admin()));

drop policy if exists "Admins update contact requests" on public.contact_requests;
create policy "Admins update contact requests"
  on public.contact_requests for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists "Admins delete contact requests" on public.contact_requests;
create policy "Admins delete contact requests"
  on public.contact_requests for delete to authenticated
  using ((select public.is_admin()));

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists contact_requests_touch_updated_at on public.contact_requests;
create trigger contact_requests_touch_updated_at
  before update on public.contact_requests
  for each row execute function public.touch_updated_at();

create or replace function public.hit_rate_limit(p_key text, p_window_start timestamptz)
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_hits integer;
begin
  insert into public.rate_limits as r (key, window_start, hits)
  values (p_key, p_window_start, 1)
  on conflict (key, window_start) do update set hits = r.hits + 1
  returning r.hits into v_hits;

  if random() < 0.02 then
    delete from public.rate_limits where window_start < now() - interval '1 day';
  end if;

  return v_hits;
end;
$$;

create or replace function public.record_page_view(
  p_visitor_id uuid,
  p_page_url text,
  p_referrer text,
  p_device_type text,
  p_dedupe_minutes integer
)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if exists (
    select 1
    from public.visitor_logs
    where visitor_id = p_visitor_id
      and page_url = p_page_url
      and visited_at > now() - make_interval(mins => p_dedupe_minutes)
  ) then
    return false;
  end if;

  insert into public.visitor_logs (visitor_id, page_url, referrer, device_type)
  values (p_visitor_id, p_page_url, p_referrer, p_device_type);

  return true;
end;
$$;

create or replace function public.submit_contact_request(
  p_name text,
  p_email text,
  p_phone text,
  p_subject text,
  p_message text,
  p_content_hash text,
  p_dedupe_minutes integer
)
returns table (request_id uuid, is_duplicate boolean)
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_id uuid;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_content_hash, 0));

  select c.id into v_id
  from public.contact_requests c
  where c.content_hash = p_content_hash
    and c.created_at > now() - make_interval(mins => p_dedupe_minutes)
  order by c.created_at desc
  limit 1;

  if v_id is not null then
    return query select v_id, true;
    return;
  end if;

  insert into public.contact_requests (name, email, phone, subject, message, content_hash)
  values (p_name, p_email, p_phone, p_subject, p_message, p_content_hash)
  returning id into v_id;

  return query select v_id, false;
end;
$$;

create or replace function public.admin_analytics(p_time_zone text, p_days integer)
returns jsonb
language plpgsql
stable
security invoker
set search_path = ''
as $$
declare
  v_today date;
  v_range_start date;
  v_range_start_at timestamptz;
  v_result jsonb;
begin
  if not public.is_admin() then
    raise exception 'not authorized' using errcode = '42501';
  end if;

  if p_days is null or p_days < 1 or p_days > 366 then
    raise exception 'p_days must be between 1 and 366' using errcode = '22023';
  end if;

  v_today := (now() at time zone p_time_zone)::date;
  v_range_start := v_today - (p_days - 1);
  v_range_start_at := v_range_start::timestamp at time zone p_time_zone;

  select jsonb_build_object(
    'range', jsonb_build_object(
      'days', p_days,
      'from', v_range_start,
      'to', v_today,
      'timeZone', p_time_zone
    ),
    'totals', (
      select jsonb_build_object(
        'pageViews', count(*),
        'uniqueVisitors', count(distinct visitor_id)
      )
      from public.visitor_logs
    ),
    'visitors', jsonb_build_object(
      'today', (
        select count(distinct visitor_id) from public.visitor_logs
        where visited_at >= (v_today::timestamp at time zone p_time_zone)
      ),
      'last7Days', (
        select count(distinct visitor_id) from public.visitor_logs
        where visited_at >= ((v_today - 6)::timestamp at time zone p_time_zone)
      ),
      'last30Days', (
        select count(distinct visitor_id) from public.visitor_logs
        where visited_at >= ((v_today - 29)::timestamp at time zone p_time_zone)
      )
    ),
    'rangeTotals', (
      select jsonb_build_object(
        'pageViews', count(*),
        'uniqueVisitors', count(distinct visitor_id)
      )
      from public.visitor_logs
      where visited_at >= v_range_start_at
    ),
    'daily', (
      select coalesce(
        jsonb_agg(
          jsonb_build_object(
            'date', d.day::date,
            'pageViews', coalesce(s.page_views, 0),
            'visitors', coalesce(s.visitors, 0)
          )
          order by d.day
        ),
        '[]'::jsonb
      )
      from generate_series(v_range_start::timestamp, v_today::timestamp, interval '1 day') as d (day)
      left join (
        select
          (visited_at at time zone p_time_zone)::date as day,
          count(*) as page_views,
          count(distinct visitor_id) as visitors
        from public.visitor_logs
        where visited_at >= v_range_start_at
        group by 1
      ) s on s.day = d.day::date
    ),
    'devices', (
      select coalesce(
        jsonb_agg(
          jsonb_build_object('label', x.device_type, 'pageViews', x.page_views, 'visitors', x.visitors)
          order by x.visitors desc, x.device_type
        ),
        '[]'::jsonb
      )
      from (
        select device_type, count(*) as page_views, count(distinct visitor_id) as visitors
        from public.visitor_logs
        where visited_at >= v_range_start_at
        group by device_type
      ) x
    ),
    'topPages', (
      select coalesce(
        jsonb_agg(
          jsonb_build_object('label', x.page_url, 'pageViews', x.page_views, 'visitors', x.visitors)
          order by x.page_views desc, x.page_url
        ),
        '[]'::jsonb
      )
      from (
        select page_url, count(*) as page_views, count(distinct visitor_id) as visitors
        from public.visitor_logs
        where visited_at >= v_range_start_at
        group by page_url
        order by count(*) desc, page_url
        limit 10
      ) x
    ),
    'referrers', (
      select coalesce(
        jsonb_agg(
          jsonb_build_object('label', x.referrer, 'pageViews', x.page_views, 'visitors', x.visitors)
          order by x.visitors desc, x.referrer
        ),
        '[]'::jsonb
      )
      from (
        select
          coalesce(referrer, 'Direct') as referrer,
          count(*) as page_views,
          count(distinct visitor_id) as visitors
        from public.visitor_logs
        where visited_at >= v_range_start_at
        group by 1
        order by count(distinct visitor_id) desc, 1
        limit 10
      ) x
    )
  ) into v_result;

  return v_result;
end;
$$;

create or replace function public.admin_list_contacts(
  p_search text,
  p_status text,
  p_limit integer,
  p_offset integer
)
returns jsonb
language plpgsql
stable
security invoker
set search_path = ''
as $$
declare
  v_pattern text;
  v_total bigint;
  v_rows jsonb;
begin
  if not public.is_admin() then
    raise exception 'not authorized' using errcode = '42501';
  end if;

  if p_limit is null or p_limit < 1 or p_limit > 1000 then
    raise exception 'p_limit must be between 1 and 1000' using errcode = '22023';
  end if;

  if p_offset is null or p_offset < 0 then
    raise exception 'p_offset must not be negative' using errcode = '22023';
  end if;

  if p_search is not null and btrim(p_search) <> '' then
    v_pattern := '%' || replace(replace(replace(btrim(p_search), '\', '\\'), '%', '\%'), '_', '\_') || '%';
  end if;

  select count(*) into v_total
  from public.contact_requests c
  where (p_status is null or c.status = p_status)
    and (
      v_pattern is null
      or c.name ilike v_pattern
      or c.email ilike v_pattern
      or c.subject ilike v_pattern
      or c.message ilike v_pattern
      or c.phone ilike v_pattern
    );

  select coalesce(jsonb_agg(to_jsonb(r) order by r.created_at desc), '[]'::jsonb) into v_rows
  from (
    select c.id, c.name, c.email, c.phone, c.subject, c.message, c.status, c.email_status,
           c.created_at, c.updated_at
    from public.contact_requests c
    where (p_status is null or c.status = p_status)
      and (
        v_pattern is null
        or c.name ilike v_pattern
        or c.email ilike v_pattern
        or c.subject ilike v_pattern
        or c.message ilike v_pattern
        or c.phone ilike v_pattern
      )
    order by c.created_at desc, c.id
    limit p_limit
    offset p_offset
  ) r;

  return jsonb_build_object('total', v_total, 'rows', v_rows);
end;
$$;

revoke execute on function public.hit_rate_limit(text, timestamptz) from public, anon, authenticated;
revoke execute on function public.record_page_view(uuid, text, text, text, integer) from public, anon, authenticated;
revoke execute on function public.submit_contact_request(text, text, text, text, text, text, integer) from public, anon, authenticated;
revoke execute on function public.admin_analytics(text, integer) from public, anon;
revoke execute on function public.admin_list_contacts(text, text, integer, integer) from public, anon;
revoke execute on function public.touch_updated_at() from public, anon, authenticated;

grant execute on function public.hit_rate_limit(text, timestamptz) to service_role;
grant execute on function public.record_page_view(uuid, text, text, text, integer) to service_role;
grant execute on function public.submit_contact_request(text, text, text, text, text, text, integer) to service_role;
grant execute on function public.admin_analytics(text, integer) to authenticated;
grant execute on function public.admin_list_contacts(text, text, integer, integer) to authenticated;
