-- Job import pemilih di background agar tetap berjalan saat admin pindah halaman.

create table if not exists public.voter_import_jobs (
  id uuid primary key default gen_random_uuid(),
  status text not null default 'running',
  total integer not null default 0,
  processed integer not null default 0,
  inserted integer not null default 0,
  skipped integer not null default 0,
  existing integer not null default 0,
  missing jsonb not null default '[]'::jsonb,
  message text,
  entries jsonb not null default '[]'::jsonb,
  credentials jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists voter_import_jobs_created_at_idx
  on public.voter_import_jobs (created_at desc);

alter table public.voter_import_jobs enable row level security;

grant select, insert, update, delete on public.voter_import_jobs to service_role;
