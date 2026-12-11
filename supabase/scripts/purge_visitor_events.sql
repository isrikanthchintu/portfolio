delete from public.visitor_events
where occurred_at < now() - interval '12 months';
