-- Token darurat sekali pakai + hapus fixed token permanen.
-- Aman dijalankan ulang (idempotent).

alter table public.voting_tokens
  add column if not exists expires_at timestamptz not null
  default (now() + interval '15 minutes');

create or replace function public.cast_vote(
  p_nim text,
  p_token text,
  p_candidate_id bigint
)
returns json
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_voter public.voters%rowtype;
  v_token_row public.voting_tokens%rowtype;
  v_candidate_exists boolean;
  v_normalized_token text := upper(trim(p_token));
begin
  select * into v_voter
  from public.voters
  where nim = p_nim
  for update;

  if not found then
    return json_build_object('success', false, 'message', 'NIM tidak terdaftar.');
  end if;

  if v_voter.has_voted then
    return json_build_object('success', false, 'message', 'Anda sudah menggunakan hak suara.');
  end if;

  select exists(
    select 1 from public.candidates where id = p_candidate_id
  ) into v_candidate_exists;

  if not v_candidate_exists then
    return json_build_object('success', false, 'message', 'Kandidat tidak ditemukan.');
  end if;

  select * into v_token_row
  from public.voting_tokens
  where token = v_normalized_token
    and is_used = false
    and generated_for = p_nim
    and (expires_at is null or expires_at > now())
  for update;

  if not found then
    return json_build_object('success', false, 'message', 'Token tidak valid, sudah digunakan, atau kedaluwarsa.');
  end if;

  update public.voting_tokens
  set is_used = true, used_at = now()
  where id = v_token_row.id;

  update public.candidates
  set vote_count = coalesce(vote_count, 0) + 1
  where id = p_candidate_id;

  update public.voters
  set has_voted = true
  where nim = p_nim;

  return json_build_object('success', true, 'message', 'Suara berhasil direkam. Terima kasih!');
end;
$function$;

alter table public.voters drop column if exists fixed_token;
