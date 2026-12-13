-- KPK 2026: menandai pemilih yang sudah menonton video intro.
-- Null = belum pernah menonton, jadi intro tampil sekali pada login pertama.
alter table public.voters
  add column if not exists intro_seen_at timestamptz;

-- Opsional: jika migrasi ini dijalankan setelah pemilih sudah login dan kamu
-- tidak ingin mereka melihat intro, jalankan baris di bawah sekali saja.
-- update public.voters set intro_seen_at = now() where device_id is not null;
