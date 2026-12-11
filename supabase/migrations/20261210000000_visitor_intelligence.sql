create table if not exists public.visitor_events (
  id bigint generated always as identity primary key,
  session_id uuid not null,
  visitor_id uuid,
  event_name text not null check (event_name ~ '^[a-z_]{1,40}$'),
  path text not null check (char_length(path) between 1 and 512),
  referrer text check (referrer is null or char_length(referrer) <= 255),
  utm_source text check (utm_source is null or char_length(utm_source) <= 100),
  utm_medium text check (utm_medium is null or char_length(utm_medium) <= 100),
  utm_campaign text check (utm_campaign is null or char_length(utm_campaign) <= 100),
  ref text check (ref is null or char_length(ref) <= 100),
  landing_referrer text check (landing_referrer is null or char_length(landing_referrer) <= 255),
  landing_path text check (landing_path is null or char_length(landing_path) <= 512),
  screen text check (screen is null or char_length(screen) <= 11),
  language text check (language is null or char_length(language) <= 35),
  metadata jsonb not null default '{}'::jsonb
    check (jsonb_typeof(metadata) = 'object' and pg_column_size(metadata) <= 4096),
  country text check (country is null or char_length(country) = 2),
  region text check (region is null or char_length(region) <= 10),
  city text check (city is null or char_length(city) <= 100),
  asn text check (asn is null or char_length(asn) <= 20),
  device_type text not null check (device_type in ('mobile', 'desktop', 'tablet')),
  os text check (os is null or char_length(os) <= 40),
  browser text check (browser is null or char_length(browser) <= 40),
  occurred_at timestamptz not null default now()
);

create index if not exists visitor_events_occurred_at_idx
  on public.visitor_events (occurred_at desc);

create index if not exists visitor_events_session_idx
  on public.visitor_events (session_id, occurred_at desc);

create index if not exists visitor_events_name_idx
  on public.visitor_events (event_name, occurred_at desc);

create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  contact_type text not null check (contact_type in ('email', 'linkedin')),
  contact text not null check (char_length(contact) between 3 and 254),
  note text check (note is null or char_length(note) between 1 and 500),
  intent text not null check (intent in ('project_followup', 'architecture_notes', 'intro_call', 'quick_connect')),
  source text not null check (source in ('projects_prompt', 'contact_quick_action')),
  session_id uuid,
  visitor_id uuid,
  viewed_projects text[] not null default '{}' check (cardinality(viewed_projects) <= 10),
  utm_source text check (utm_source is null or char_length(utm_source) <= 100),
  utm_medium text check (utm_medium is null or char_length(utm_medium) <= 100),
  utm_campaign text check (utm_campaign is null or char_length(utm_campaign) <= 100),
  ref text check (ref is null or char_length(ref) <= 100),
  landing_referrer text check (landing_referrer is null or char_length(landing_referrer) <= 255),
  landing_path text check (landing_path is null or char_length(landing_path) <= 512),
  page_path text check (page_path is null or char_length(page_path) <= 512),
  country text check (country is null or char_length(country) = 2),
  region text check (region is null or char_length(region) <= 10),
  city text check (city is null or char_length(city) <= 100),
  asn text check (asn is null or char_length(asn) <= 20),
  device_type text check (device_type is null or device_type in ('mobile', 'desktop', 'tablet')),
  os text check (os is null or char_length(os) <= 40),
  browser text check (browser is null or char_length(browser) <= 40),
  timeline jsonb not null default '[]'::jsonb check (jsonb_typeof(timeline) = 'array'),
  status text not null default 'new' check (status in ('new', 'contacted', 'completed')),
  notification_status text not null default 'pending'
    check (notification_status in ('pending', 'sent', 'failed', 'skipped')),
  content_hash text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists leads_created_at_idx
  on public.leads (created_at desc);

create index if not exists leads_content_hash_idx
  on public.leads (content_hash, created_at desc);

alter table public.visitor_events enable row level security;
alter table public.leads enable row level security;

revoke all on table public.visitor_events from anon, authenticated;
revoke all on table public.leads from anon, authenticated;

grant select, insert, update, delete on table public.visitor_events to service_role;
grant select, insert, update, delete on table public.leads to service_role;

grant select on table public.visitor_events to authenticated;
grant select on table public.leads to authenticated;

drop policy if exists "Admins read visitor events" on public.visitor_events;
create policy "Admins read visitor events"
  on public.visitor_events for select
  to authenticated
  using (public.is_admin());

drop policy if exists "Admins read leads" on public.leads;
create policy "Admins read leads"
  on public.leads for select
  to authenticated
  using (public.is_admin());

drop trigger if exists leads_touch_updated_at on public.leads;
create trigger leads_touch_updated_at
  before update on public.leads
  for each row execute function public.touch_updated_at();

create or replace function public.submit_lead(
  p_lead jsonb,
  p_content_hash text,
  p_dedupe_minutes integer
)
returns table (lead_id uuid, is_duplicate boolean)
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_id uuid;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_content_hash, 0));

  select l.id into v_id
  from public.leads l
  where l.content_hash = p_content_hash
    and l.created_at > now() - make_interval(mins => p_dedupe_minutes)
  order by l.created_at desc
  limit 1;

  if v_id is not null then
    return query select v_id, true;
    return;
  end if;

  insert into public.leads (
    contact_type, contact, note, intent, source, session_id, visitor_id, viewed_projects,
    utm_source, utm_medium, utm_campaign, ref, landing_referrer, landing_path, page_path,
    country, region, city, asn, device_type, os, browser, timeline, content_hash
  )
  values (
    p_lead->>'contact_type',
    p_lead->>'contact',
    p_lead->>'note',
    p_lead->>'intent',
    p_lead->>'source',
    (p_lead->>'session_id')::uuid,
    (p_lead->>'visitor_id')::uuid,
    coalesce(array(select jsonb_array_elements_text(coalesce(p_lead->'viewed_projects', '[]'::jsonb))), '{}'),
    p_lead->>'utm_source',
    p_lead->>'utm_medium',
    p_lead->>'utm_campaign',
    p_lead->>'ref',
    p_lead->>'landing_referrer',
    p_lead->>'landing_path',
    p_lead->>'page_path',
    p_lead->>'country',
    p_lead->>'region',
    p_lead->>'city',
    p_lead->>'asn',
    p_lead->>'device_type',
    p_lead->>'os',
    p_lead->>'browser',
    coalesce(p_lead->'timeline', '[]'::jsonb),
    p_content_hash
  )
  returning id into v_id;

  return query select v_id, false;
end;
$$;

revoke execute on function public.submit_lead(jsonb, text, integer) from public, anon, authenticated;
grant execute on function public.submit_lead(jsonb, text, integer) to service_role;
