-- KPK 2026: akun uji lokal. Tempel SEMUA isi file ini ke Supabase > SQL Editor > Run.
-- Aman dijalankan berulang: setiap run mereset akun uji dan memutar ulang intro.
-- Login: NIM 999999999901 / password test1234

alter table public.voters
  add column if not exists intro_seen_at timestamptz;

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
