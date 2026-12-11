-- Hash password voter yang belum punya hash (mis. hasil restore backup)
-- menggunakan pgcrypto.

create or replace function public.hash_voter_passwords(p_nims jsonb)
returns integer
language plpgsql
security definer
set search_path = public, extensions
as $function$
declare
  v_count integer;
begin
  update public.voters
  set password_hash = extensions.crypt(
    password_plain,
    extensions.gen_salt('bf', 10)
  )
  where nim in (select jsonb_array_elements_text(p_nims))
    and (password_hash is null or password_hash = '')
    and password_plain is not null;

  get diagnostics v_count = row_count;
  return v_count;
end;
$function$;

revoke all on function public.hash_voter_passwords(jsonb) from public;
grant execute on function public.hash_voter_passwords(jsonb) to service_role;
