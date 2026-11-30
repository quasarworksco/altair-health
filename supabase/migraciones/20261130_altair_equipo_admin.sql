-- Altair Health · Equipo de administración con permisos, invitaciones y bitácora de soporte.
alter table public.altair_admins
  add column if not exists nombre text,
  add column if not exists correo text,
  add column if not exists permisos jsonb not null default '{"cobros":true,"verificacion":true,"soporte":true,"planes":false,"acceso_clinico":false,"equipo":false}',
  add column if not exists activo boolean not null default true,
  add column if not exists principal boolean not null default false,
  add column if not exists agregado_por uuid;

-- La cuenta que ya existe es la principal: tiene todo y no se puede quitar.
update public.altair_admins a set principal = true, activo = true,
  permisos = '{"cobros":true,"verificacion":true,"soporte":true,"planes":true,"acceso_clinico":true,"equipo":true}',
  correo = coalesce(a.correo, (select u.email from auth.users u where u.id = a.user_id))
where not exists (select 1 from public.altair_admins b where b.principal);

create or replace function public.altair_es_admin() returns boolean language sql stable security definer set search_path = '' as $$
  select public.altair__aal2() and public.altair__sesion_viva() and exists (
    select 1 from public.altair_admins a where a.user_id = (select auth.uid()) and a.activo);
$$;

create or replace function public.altair_admin_puede(p text) returns boolean language sql stable security definer set search_path = '' as $$
  select public.altair_es_admin() and exists (
    select 1 from public.altair_admins a where a.user_id = (select auth.uid()) and a.activo
      and (a.principal or coalesce((a.permisos ->> p)::boolean, false)));
$$;

-- Bitácora de soporte: quién hizo qué desde el panel.
create table if not exists public.altair_admin_bitacora (
  id bigint generated always as identity primary key,
  creado timestamptz not null default now(),
  actor uuid default auth.uid(),
  actor_correo text default (auth.jwt() ->> 'email'),
  accion text not null,
  detalle text
);
alter table public.altair_admin_bitacora enable row level security;
create policy altair_admin_bitacora_ver on public.altair_admin_bitacora for select to authenticated using (public.altair_admin_puede('equipo'));
create index if not exists altair_admin_bitacora_creado on public.altair_admin_bitacora (creado desc);

create or replace function public.altair__log_admin(p_accion text, p_detalle text) returns void language sql security definer set search_path = '' as $$
  insert into public.altair_admin_bitacora (accion, detalle) values (p_accion, p_detalle);
$$;

-- Registra en la bitácora los cambios que hace soporte en las tablas de negocio.
create or replace function public.altair__trg_log_admin() returns trigger language plpgsql security definer set search_path = '' as $$
declare n jsonb := to_jsonb(new); o jsonb := case when tg_op = 'UPDATE' then to_jsonb(old) else '{}'::jsonb end; t text;
begin
  if not public.altair_es_admin() then return new; end if;
  t := case tg_table_name
    when 'altair_eventos_pago' then 'Pago registrado: ' || coalesce(n->>'tipo','') || coalesce(' · ' || (n->>'monto') || ' ' || (n->>'moneda'), '') || coalesce(' · ref. ' || (n->>'referencia'), '')
    when 'altair_pagos_reportados' then case when n->>'estado' is distinct from o->>'estado' then 'Pago reportado ' || (n->>'estado') || ': ' || coalesce(n->>'monto','') || ' ' || coalesce(n->>'moneda','') || ' · ref. ' || coalesce(n->>'referencia','') end
    when 'altair_consultorios' then case when n->>'verificacion' is distinct from o->>'verificacion' then 'Verificación ' || (n->>'verificacion') || ': ' || coalesce(n->>'profesional','') end
    when 'altair_planes' then 'Plan editado: ' || coalesce(n->>'nombre','') || ' · ' || coalesce(n->>'precio_mensual','') || ' ' || coalesce(n->>'moneda','')
    when 'altair_config_cobro' then 'Datos de cobro actualizados'
    when 'altair_solicitudes' then case when n->>'estado' is distinct from o->>'estado' then 'Solicitud ' || (n->>'estado') || ': ' || coalesce(n->>'asunto','') end
  end;
  if t is not null then perform public.altair__log_admin(split_part(t, ':', 1), t); end if;
  return new;
end $$;
do $$ declare t text; begin
  foreach t in array array['altair_eventos_pago','altair_pagos_reportados','altair_consultorios','altair_planes','altair_config_cobro','altair_solicitudes'] loop
    execute format('drop trigger if exists altair_log_admin on public.%I', t);
    execute format('create trigger altair_log_admin after insert or update on public.%I for each row execute function public.altair__trg_log_admin()', t);
  end loop;
end $$;

-- Cada función de soporte exige su permiso.
do $$ declare r record; def text; begin
  for r in select * from (values ('altair_admin_guardar_cobro','planes'),('altair_admin_guardar_plan','planes'),('altair_registrar_evento_pago','cobros'),
    ('altair_revisar_pago','cobros'),('altair_admin_pagos','cobros'),('altair_verificar','verificacion'),('altair_responder_solicitud','soporte'),
    ('altair_soporte_buscar','acceso_clinico'),('altair_soporte_ficha','acceso_clinico')) v(f, p) loop
    select pg_get_functiondef(oid) into def from pg_proc where proname = r.f and pronamespace = 'public'::regnamespace;
    execute replace(def, 'public.altair_es_admin()', format('public.altair_admin_puede(%L)', r.p));
  end loop;
end $$;

-- Invitaciones al equipo de soporte (enlace de un solo uso, 48 h).
create table if not exists public.altair_admin_invitaciones (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null unique,
  correo text not null,
  nombre text,
  permisos jsonb not null,
  creada_por uuid not null,
  creada timestamptz not null default now(),
  vence timestamptz not null,
  usada timestamptz,
  usada_por uuid,
  anulada timestamptz
);
alter table public.altair_admin_invitaciones enable row level security;

create or replace function public.altair__permisos_admin(p jsonb) returns jsonb language sql immutable set search_path = '' as $$
  select jsonb_build_object(
    'cobros', coalesce((p ->> 'cobros')::boolean, false), 'verificacion', coalesce((p ->> 'verificacion')::boolean, false),
    'soporte', coalesce((p ->> 'soporte')::boolean, false), 'planes', coalesce((p ->> 'planes')::boolean, false),
    'acceso_clinico', coalesce((p ->> 'acceso_clinico')::boolean, false), 'equipo', coalesce((p ->> 'equipo')::boolean, false));
$$;

create or replace function public.altair_admin_equipo() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.altair_admin_puede('equipo') then raise exception 'Solo quien gestiona el equipo' using errcode = '42501'; end if;
  return jsonb_build_object(
    'yo', (select auth.uid()),
    'miembros', coalesce((select jsonb_agg(jsonb_build_object('user_id', a.user_id, 'nombre', a.nombre, 'correo', coalesce(a.correo, u.email), 'permisos', a.permisos,
        'activo', a.activo, 'principal', a.principal, 'creado', a.creado, 'ultimo_acceso', u.last_sign_in_at,
        'dos_pasos', exists (select 1 from auth.mfa_factors f where f.user_id = a.user_id and f.status = 'verified'))
      order by a.principal desc, a.creado) from public.altair_admins a left join auth.users u on u.id = a.user_id), '[]'),
    'invitaciones', coalesce((select jsonb_agg(jsonb_build_object('id', i.id, 'correo', i.correo, 'nombre', i.nombre, 'permisos', i.permisos, 'vence', i.vence) order by i.creada desc)
      from public.altair_admin_invitaciones i where i.usada is null and i.anulada is null and i.vence > now()), '[]'),
    'bitacora', coalesce((select jsonb_agg(x order by x.creado desc) from (select b.creado, b.actor_correo, b.accion, b.detalle from public.altair_admin_bitacora b order by b.creado desc limit 60) x), '[]'));
end $$;

create or replace function public.altair_admin_invitar(p_correo text, p_nombre text, p_permisos jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare t text := public.altair__token(); c text := lower(trim(coalesce(p_correo, '')));
begin
  if not public.altair_admin_puede('equipo') then raise exception 'Solo quien gestiona el equipo' using errcode = '42501'; end if;
  if c !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Correo no válido' using errcode = '22023'; end if;
  if exists (select 1 from public.altair_admins a join auth.users u on u.id = a.user_id where lower(u.email) = c and a.activo) then raise exception 'Ese correo ya es parte del equipo' using errcode = '23505'; end if;
  update public.altair_admin_invitaciones set anulada = now() where correo = c and usada is null and anulada is null;
  insert into public.altair_admin_invitaciones (token_hash, correo, nombre, permisos, creada_por, vence)
    values (public.altair__hash(t), c, nullif(trim(p_nombre), ''), public.altair__permisos_admin(p_permisos), (select auth.uid()), now() + interval '48 hours');
  perform public.altair__log_admin('Invitación al equipo', c);
  return jsonb_build_object('token', t, 'vence', now() + interval '48 hours');
end $$;

create or replace function public.altair_admin_ver_invitacion(p_token text) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare i public.altair_admin_invitaciones;
begin
  select * into i from public.altair_admin_invitaciones where token_hash = public.altair__hash(coalesce(p_token, ''));
  if i.id is null then return jsonb_build_object('estado', 'no'); end if;
  return jsonb_build_object('estado', case when i.anulada is not null then 'anulada' when i.usada is not null then 'usada' when i.vence < now() then 'vencida' else 'ok' end,
    'correo', i.correo, 'nombre', i.nombre, 'vence', i.vence);
end $$;

create or replace function public.altair_admin_aceptar(p_token text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare i public.altair_admin_invitaciones; uid uuid := (select auth.uid());
begin
  if uid is null or not public.altair__es_cuenta_altair() then raise exception 'Necesitas una cuenta de Altair' using errcode = '42501'; end if;
  select * into i from public.altair_admin_invitaciones where token_hash = public.altair__hash(coalesce(p_token, '')) for update;
  if i.id is null or i.anulada is not null then raise exception 'Invitación anulada' using errcode = '22023'; end if;
  if i.usada is not null then raise exception 'Invitación usada' using errcode = '22023'; end if;
  if i.vence < now() then raise exception 'Invitación vencida' using errcode = '22023'; end if;
  if lower((select auth.jwt()) ->> 'email') <> i.correo then raise exception 'La invitación es para otro correo' using errcode = '42501'; end if;
  insert into public.altair_admins (user_id, nombre, correo, permisos, activo, principal, agregado_por)
    values (uid, coalesce(nullif((select auth.jwt()) -> 'user_metadata' ->> 'full_name', ''), i.nombre), i.correo, i.permisos, true, false, i.creada_por)
    on conflict (user_id) do update set activo = true, permisos = excluded.permisos, nombre = coalesce(excluded.nombre, public.altair_admins.nombre), correo = excluded.correo;
  update public.altair_admin_invitaciones set usada = now(), usada_por = uid where id = i.id;
  perform public.altair__log_admin('Se unió al equipo', i.correo);
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.altair_admin_anular_invitacion(p_id uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.altair_admin_puede('equipo') then raise exception 'Solo quien gestiona el equipo' using errcode = '42501'; end if;
  update public.altair_admin_invitaciones set anulada = now() where id = p_id and usada is null;
  perform public.altair__log_admin('Invitación anulada', (select correo from public.altair_admin_invitaciones where id = p_id));
end $$;

create or replace function public.altair_admin_actualizar(p_user uuid, p_permisos jsonb, p_activo boolean) returns void language plpgsql security definer set search_path = '' as $$
declare a public.altair_admins;
begin
  if not public.altair_admin_puede('equipo') then raise exception 'Solo quien gestiona el equipo' using errcode = '42501'; end if;
  select * into a from public.altair_admins where user_id = p_user for update;
  if a.user_id is null then raise exception 'No es parte del equipo' using errcode = '22023'; end if;
  if a.principal then raise exception 'La cuenta principal no se modifica' using errcode = '42501'; end if;
  if p_user = (select auth.uid()) then raise exception 'No puedes cambiar tus propios permisos' using errcode = '42501'; end if;
  update public.altair_admins set permisos = coalesce(public.altair__permisos_admin(p_permisos), permisos), activo = coalesce(p_activo, activo) where user_id = p_user;
  if p_activo is false then perform public.altair__borrar_sesiones(p_user); end if;
  perform public.altair__log_admin(case when p_activo is false then 'Acceso desactivado' when p_activo is true and not a.activo then 'Acceso reactivado' else 'Permisos cambiados' end, coalesce(a.correo, p_user::text));
end $$;

create or replace function public.altair_admin_quitar(p_user uuid) returns void language plpgsql security definer set search_path = '' as $$
declare a public.altair_admins;
begin
  if not public.altair_admin_puede('equipo') then raise exception 'Solo quien gestiona el equipo' using errcode = '42501'; end if;
  select * into a from public.altair_admins where user_id = p_user;
  if a.user_id is null then return; end if;
  if a.principal then raise exception 'La cuenta principal no se puede quitar' using errcode = '42501'; end if;
  if p_user = (select auth.uid()) then raise exception 'No puedes quitarte a ti mismo' using errcode = '42501'; end if;
  delete from public.altair_admins where user_id = p_user;
  perform public.altair__borrar_sesiones(p_user);
  perform public.altair__log_admin('Quitado del equipo', coalesce(a.correo, p_user::text));
end $$;

-- mi_cuenta: el panel sabe qué permisos tiene quien entra.
do $$ declare def text; begin
  select pg_get_functiondef('public.altair_mi_cuenta()'::regprocedure) into def;
  def := replace(def, '''admin'', exists (select 1 from public.altair_admins a where a.user_id = (select auth.uid())),',
    '''admin'', exists (select 1 from public.altair_admins a where a.user_id = (select auth.uid()) and a.activo),
    ''admin_info'', (select jsonb_build_object(''permisos'', a.permisos, ''principal'', a.principal, ''nombre'', a.nombre) from public.altair_admins a where a.user_id = (select auth.uid()) and a.activo),');
  if position('admin_info' in def) = 0 then raise exception 'mi_cuenta no cambió'; end if;
  execute def;
end $$;

revoke all on function public.altair_admin_puede(text), public.altair__log_admin(text, text), public.altair__trg_log_admin(), public.altair__permisos_admin(jsonb),
  public.altair_admin_equipo(), public.altair_admin_invitar(text, text, jsonb), public.altair_admin_ver_invitacion(text), public.altair_admin_aceptar(text),
  public.altair_admin_anular_invitacion(uuid), public.altair_admin_actualizar(uuid, jsonb, boolean), public.altair_admin_quitar(uuid) from public, anon;
grant execute on function public.altair_admin_puede(text), public.altair_admin_equipo(), public.altair_admin_invitar(text, text, jsonb), public.altair_admin_aceptar(text),
  public.altair_admin_anular_invitacion(uuid), public.altair_admin_actualizar(uuid, jsonb, boolean), public.altair_admin_quitar(uuid) to authenticated;
grant execute on function public.altair_admin_ver_invitacion(text) to anon, authenticated;

-- Los pagos se anotan una sola vez (al registrarse), no al guardar la tasa después.
drop trigger if exists altair_log_admin on public.altair_eventos_pago;
create trigger altair_log_admin after insert on public.altair_eventos_pago for each row execute function public.altair__trg_log_admin();

-- Desactivar o reactivar no toca los permisos.
do $$ declare def text; begin
  select pg_get_functiondef('public.altair_admin_actualizar(uuid, jsonb, boolean)'::regprocedure) into def;
  def := replace(def, 'permisos = coalesce(public.altair__permisos_admin(p_permisos), permisos)', 'permisos = case when p_permisos is null then permisos else public.altair__permisos_admin(p_permisos) end');
  if position('when p_permisos is null' in def) = 0 then raise exception 'no cambió'; end if;
  execute def;
end $$;
