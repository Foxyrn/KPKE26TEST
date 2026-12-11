-- Hapus source_id karena link PDDIKTI sekarang memakai pencarian nama.
-- Aman dijalankan ulang (idempotent).

alter table public.student_database drop column if exists source_id;
