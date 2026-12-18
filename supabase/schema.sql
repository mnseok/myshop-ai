create table if not exists public.shared_reports (
  id text primary key,
  entity_id text not null,
  category_key text not null,
  week_start text not null,
  payload jsonb not null,
  created_at timestamptz not null default now()
);
create index if not exists idx_shared_reports_created_at on public.shared_reports (created_at desc);
