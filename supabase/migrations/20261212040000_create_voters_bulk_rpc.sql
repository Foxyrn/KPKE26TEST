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
