delete from public.visitor_logs
where visited_at < now() - interval '12 months';

delete from public.rate_limits
where window_start < now() - interval '1 day';
