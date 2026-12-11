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
