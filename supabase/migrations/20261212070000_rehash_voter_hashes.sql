-- Hash lama dari bcryptjs memakai prefix $2b$ yang tidak bisa diverifikasi
-- oleh pgcrypto.crypt. Rehash ke format $2a$ memakai password_plain.
-- Idempotent: setelah semua $2a$, query ini tidak mengubah apa pun.

update public.voters
set password_hash = extensions.crypt(
  password_plain,
  extensions.gen_salt('bf', 10)
)
where password_plain is not null
  and password_hash not like '$2a$%';
