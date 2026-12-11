-- Naikkan batas statement untuk fungsi bulk agar batch hashing tidak timeout.
-- Aplikasi tetap memproses dalam batch kecil, tetapi ini memberi ruang lebih.

alter function public.create_voters_bulk(jsonb) set statement_timeout = '120s';
alter function public.hash_voter_passwords(jsonb) set statement_timeout = '120s';
