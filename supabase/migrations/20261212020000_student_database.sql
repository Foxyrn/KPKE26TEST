-- Database mahasiswa sebagai sumber nama pemilih.
-- Aman dijalankan ulang (idempotent).

create table if not exists public.student_database (
  nim text primary key,
  name text not null,
  university text not null default 'UNIVERSITAS JEMBER',
  program_study text not null default 'TEKNIK ELEKTRO',
  source_id text,
  created_at timestamptz not null default now()
);

create index if not exists student_database_name_idx
  on public.student_database (lower(name));

alter table public.student_database enable row level security;

grant select, insert, update, delete on public.student_database to service_role;
