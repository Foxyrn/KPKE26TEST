-- KPK 2026: SETUP + AKUN UJI untuk project Supabase KOSONG.
-- Tempel SEMUA isi file ini ke Supabase > SQL Editor > Run (sekali).
-- Aman dijalankan ulang: setiap run mereset akun uji dan memutar ulang intro.
-- Login: NIM 999999999901 / password test1234
--
-- CATATAN: tabel dasar voters dan settings TIDAK ada di repo. Definisi di bawah
-- direkonstruksi dari kolom yang dipakai kode (login, sesi, halaman utama),
-- bukan skema asli. Cukup untuk menguji login dan intro, belum untuk panel admin penuh.

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.voters (
  nim text primary key,
  name text not null,
  password_hash text,
  password_plain text,
  has_voted boolean not null default false,
  is_active boolean not null default true,
  device_id text,
  created_at timestamptz not null default now()
);

create table if not exists public.settings (
  key text primary key,
  value text
);

alter table public.voters enable row level security;
alter table public.settings enable row level security;
grant select, insert, update, delete on public.voters to service_role;
grant select, insert, update, delete on public.settings to service_role;

-- ===== dari migrasi repo: create_voters_bulk =====
-- Bulk insert voters dengan hashing bcrypt di Postgres (pgcrypto).
-- Jauh lebih cepat daripada hashing satu per satu di JS.

create or replace function public.create_voters_bulk(p_rows jsonb)
returns integer
language plpgsql
security definer
set search_path = public, extensions
as $function$
declare
  v_inserted integer;
begin
  insert into public.voters (
    nim,
    name,
    password_hash,
    password_plain,
    has_voted
  )
  select
    x.nim,
    x.name,
    extensions.crypt(x.password, extensions.gen_salt('bf', 10)),
    x.password,
    false
  from jsonb_to_recordset(p_rows) as x(nim text, name text, password text)
  on conflict (nim) do nothing;

  get diagnostics v_inserted = row_count;
  return v_inserted;
end;
$function$;

revoke all on function public.create_voters_bulk(jsonb) from public;
grant execute on function public.create_voters_bulk(jsonb) to service_role;

-- ===== dari migrasi repo: sesi voter + pgcrypto =====
-- Sesi voter yang bisa dicabut (restart sesi) + auth password via pgcrypto.

alter table public.voters
  add column if not exists session_version integer not null default 0;

create or replace function public.verify_voter_password(p_nim text, p_password text)
returns boolean
language sql
security definer
set search_path = public, extensions
as $function$
  select exists (
    select 1
    from public.voters
    where nim = p_nim
      and password_hash is not null
      and password_hash = extensions.crypt(p_password, password_hash)
  );
$function$;

create or replace function public.set_voter_password(p_nim text, p_password text)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $function$
begin
  update public.voters
  set password_hash = extensions.crypt(p_password, extensions.gen_salt('bf', 10)),
      password_plain = p_password
  where nim = p_nim;
  return found;
end;
$function$;

create or replace function public.start_voter_session(p_nim text, p_device_id text)
returns json
language plpgsql
security definer
set search_path = public
as $function$
declare
  v_voter public.voters%rowtype;
begin
  update public.voters
  set device_id = p_device_id,
      session_version = session_version + 1
  where nim = p_nim
    and is_active = true
  returning * into v_voter;

  if not found then
    return json_build_object(
      'success', false,
      'message', 'NIM tidak terdaftar atau akun nonaktif.'
    );
  end if;

  return json_build_object(
    'success', true,
    'name', v_voter.name,
    'session_version', v_voter.session_version
  );
end;
$function$;

create or replace function public.restart_voter_session(p_nim text)
returns boolean
language plpgsql
security definer
set search_path = public
as $function$
begin
  update public.voters
  set session_version = session_version + 1
  where nim = p_nim;
  return found;
end;
$function$;

revoke all on function public.verify_voter_password(text, text) from public;
revoke all on function public.set_voter_password(text, text) from public;
revoke all on function public.start_voter_session(text, text) from public;
revoke all on function public.restart_voter_session(text) from public;

grant execute on function public.verify_voter_password(text, text) to service_role;
grant execute on function public.set_voter_password(text, text) to service_role;
grant execute on function public.start_voter_session(text, text) to service_role;
grant execute on function public.restart_voter_session(text) to service_role;

-- ===== dari migrasi repo: start_voter_session (kicked) =====
-- start_voter_session mengembalikan info apakah sesi perangkat lain ditendang.

create or replace function public.start_voter_session(p_nim text, p_device_id text)
returns json
language plpgsql
security definer
set search_path = public
as $function$
declare
  v_voter public.voters%rowtype;
  v_previous_device_id text;
  v_previous_version integer;
begin
  select device_id, session_version
  into v_previous_device_id, v_previous_version
  from public.voters
  where nim = p_nim
    and is_active = true
  for update;

  if not found then
    return json_build_object(
      'success', false,
      'message', 'NIM tidak terdaftar atau akun nonaktif.'
    );
  end if;

  update public.voters
  set device_id = p_device_id,
      session_version = v_previous_version + 1
  where nim = p_nim
  returning * into v_voter;

  return json_build_object(
    'success', true,
    'name', v_voter.name,
    'session_version', v_voter.session_version,
    'kicked', v_previous_version > 0
      and coalesce(v_previous_device_id, '') <> p_device_id
  );
end;
$function$;

-- ===== kolom intro =====
-- KPK 2026: menandai pemilih yang sudah menonton video intro.
-- Null = belum pernah menonton, jadi intro tampil sekali pada login pertama.
alter table public.voters
  add column if not exists intro_seen_at timestamptz;


-- ===== akun uji =====

select public.create_voters_bulk(
  '[{"nim":"999999999901","name":"Tester Lokal","password":"test1234"}]'::jsonb
);

select public.set_voter_password('999999999901', 'test1234');

update public.voters
set is_active = true,
    has_voted = false,
    intro_seen_at = null
where nim = '999999999901';

select nim, name, is_active, has_voted, intro_seen_at
from public.voters
where nim = '999999999901';
