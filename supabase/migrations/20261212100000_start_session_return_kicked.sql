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
