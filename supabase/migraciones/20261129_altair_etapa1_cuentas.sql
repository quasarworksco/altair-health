-- Altair Health · Etapa 1: cuentas, consultorios, invitaciones, permisos y auditoría.
-- Solo toca objetos con prefijo altair_. No modifica nada de LinkShop.

-- ---------- Enlaces con las cuentas ----------
alter table public.altair_miembros
  add column if not exists nombre text,
  add column if not exists correo text,
  add column if not exists creado timestamptz not null default now();
alter table public.altair_miembros
  add constraint altair_miembros_user_fk foreign key (user_id) references auth.users(id) on delete cascade;
alter table public.altair_pacientes
  add constraint altair_pacientes_user_fk foreign key (user_id) references auth.users(id) on delete set null;
create unique index if not exists altair_pacientes_user_unico on public.altair_pacientes(user_id) where user_id is not null;
alter table public.altair_consultorios add column if not exists nota_verificacion text;
alter table public.altair_consultorios add column if not exists logo text;
create index if not exists altair_miembros_user on public.altair_miembros(user_id);

-- ---------- Administradores de la plataforma ----------
create table if not exists public.altair_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  creado timestamptz not null default now()
);
alter table public.altair_admins enable row level security;
create policy "altair_admins se ve a si mismo" on public.altair_admins for select to authenticated using (user_id = (select auth.uid()));

-- ---------- Invitaciones de un solo uso ----------
create table if not exists public.altair_invitaciones (
  id uuid primary key default gen_random_uuid(),
  consultorio_id uuid not null references public.altair_consultorios(id) on delete cascade,
  tipo text not null check (tipo in ('asistente', 'paciente')),
  token_hash text not null unique,
  correo text,
  nombre text,
  paciente_id uuid references public.altair_pacientes(id) on delete cascade,
  permisos jsonb not null default '{}',
  creada_por uuid references auth.users(id) on delete set null,
  creada timestamptz not null default now(),
  vence timestamptz not null,
  usada timestamptz,
  usada_por uuid references auth.users(id) on delete set null,
  anulada timestamptz
);
create index if not exists altair_invitaciones_cons on public.altair_invitaciones(consultorio_id);
create index if not exists altair_invitaciones_pac on public.altair_invitaciones(paciente_id);
create index if not exists altair_invitaciones_creada_por on public.altair_invitaciones(creada_por);
create index if not exists altair_invitaciones_usada_por on public.altair_invitaciones(usada_por);
alter table public.altair_invitaciones enable row level security;

-- ---------- Ayudantes de sesión ----------
-- La sesión debe seguir viva (cerrar sesiones la borra) y el personal debe haber pasado el segundo paso.
create or replace function public.altair__sesion_viva() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from auth.sessions s
    where s.id = nullif((select auth.jwt()) ->> 'session_id', '')::uuid and s.user_id = (select auth.uid()));
$$;
create or replace function public.altair__aal2() returns boolean
language sql stable set search_path = '' as $$
  select coalesce((select auth.jwt()) ->> 'aal', '') = 'aal2';
$$;
create or replace function public.altair__es_cuenta_altair() returns boolean
language sql stable set search_path = '' as $$
  select coalesce((select auth.jwt()) -> 'app_metadata' ->> 'app', (select auth.jwt()) -> 'user_metadata' ->> 'app', '') = 'altair';
$$;

create or replace function public.altair_es_miembro(c uuid) returns boolean
language sql stable security definer set search_path = 'public' as $$
  select public.altair__aal2() and public.altair__sesion_viva() and exists (
    select 1 from public.altair_miembros m where m.consultorio_id = c and m.user_id = (select auth.uid()) and m.activo);
$$;
create or replace function public.altair_es_medico(c uuid) returns boolean
language sql stable security definer set search_path = 'public' as $$
  select public.altair__aal2() and public.altair__sesion_viva() and exists (
    select 1 from public.altair_miembros m where m.consultorio_id = c and m.user_id = (select auth.uid()) and m.activo and m.rol = 'medico');
$$;
-- Permisos: agenda, pacientes, cargar, preparar (administrativos) y clinico. El médico los tiene todos.
create or replace function public.altair_puede(c uuid, permiso text) returns boolean
language sql stable security definer set search_path = 'public' as $$
  select public.altair__aal2() and public.altair__sesion_viva() and exists (
    select 1 from public.altair_miembros m where m.consultorio_id = c and m.user_id = (select auth.uid()) and m.activo
      and (m.rol = 'medico' or coalesce((m.permisos ->> permiso)::boolean, false)));
$$;
create or replace function public.altair_es_admin() returns boolean
language sql stable security definer set search_path = 'public' as $$
  select public.altair__aal2() and public.altair__sesion_viva() and exists (
    select 1 from public.altair_admins a where a.user_id = (select auth.uid()));
$$;

create or replace function public.altair__actor() returns text
language sql stable security definer set search_path = 'public' as $$
  select coalesce(
    (select m.nombre from public.altair_miembros m where m.user_id = (select auth.uid()) and m.nombre is not null limit 1),
    (select auth.jwt()) -> 'user_metadata' ->> 'full_name',
    (select auth.jwt()) ->> 'email', 'Sistema');
$$;
create or replace function public.altair__auditar(c uuid, accion text, recurso text, actor text default null) returns void
language sql security definer set search_path = 'public' as $$
  insert into public.altair_auditoria (consultorio_id, actor, accion, recurso) values (c, coalesce(actor, public.altair__actor()), accion, recurso);
$$;
create or replace function public.altair__hash(t text) returns text
language sql immutable set search_path = '' as $$ select encode(extensions.digest(t, 'sha256'), 'hex'); $$;
create or replace function public.altair__token() returns text
language sql volatile set search_path = '' as $$ select encode(extensions.gen_random_bytes(24), 'hex'); $$;
-- Correo interno de la cuenta del paciente: el paciente solo escribe su cédula.
create or replace function public.altair_correo_portal(p_slug text, p_tipo text, p_cedula text) returns text
language sql immutable set search_path = '' as $$
  select lower('p.' || upper(p_tipo) || regexp_replace(p_cedula, '\D', '', 'g') || '.' || p_slug || '@portal.altairhealth.dgp-link.com');
$$;

-- ---------- Reglas de escritura protegidas ----------
-- Lo que un usuario no puede cambiar por su cuenta (solo las funciones de abajo, que corren como postgres).
create or replace function public.altair__proteger_consultorio() returns trigger
language plpgsql set search_path = 'public' as $$
begin
  if current_user in ('authenticated', 'anon') and (new.verificacion is distinct from old.verificacion or new.slug is distinct from old.slug
     or new.id is distinct from old.id or new.nota_verificacion is distinct from old.nota_verificacion) then
    raise exception 'La verificación y la dirección del consultorio solo las cambia soporte' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger altair_proteger_consultorio before update on public.altair_consultorios for each row execute function public.altair__proteger_consultorio();

create or replace function public.altair__proteger_pagina() returns trigger
language plpgsql set search_path = 'public' as $$
begin
  if new.publicada and not exists (select 1 from public.altair_consultorios c where c.id = new.consultorio_id and c.verificacion = 'verificado') then
    raise exception 'La página se publica cuando la verificación profesional está aprobada' using errcode = '42501';
  end if;
  if new.consultorio_id is distinct from old.consultorio_id then raise exception 'No permitido' using errcode = '42501'; end if;
  return new;
end $$;
create trigger altair_proteger_pagina before update on public.altair_paginas for each row execute function public.altair__proteger_pagina();

create or replace function public.altair__proteger_paciente() returns trigger
language plpgsql set search_path = 'public' as $$
begin
  if current_user not in ('authenticated', 'anon') then return new; end if;
  if tg_op = 'INSERT' then
    new.user_id := null; new.portal := 'sin acceso';
    if not public.altair_puede(new.consultorio_id, 'clinico') then new.antecedentes := null; new.alergias := null; new.medicamentos := null; end if;
    new.tipo_doc := upper(new.tipo_doc); new.cedula := regexp_replace(new.cedula, '\D', '', 'g');
    return new;
  end if;
  if new.id is distinct from old.id or new.consultorio_id is distinct from old.consultorio_id
     or new.user_id is distinct from old.user_id or new.portal is distinct from old.portal then
    raise exception 'El acceso al portal se gestiona desde Equipo y portal' using errcode = '42501';
  end if;
  if (new.antecedentes is distinct from old.antecedentes or new.alergias is distinct from old.alergias or new.medicamentos is distinct from old.medicamentos)
     and not public.altair_puede(new.consultorio_id, 'clinico') then
    raise exception 'Editar antecedentes requiere el permiso clínico' using errcode = '42501';
  end if;
  new.tipo_doc := upper(new.tipo_doc); new.cedula := regexp_replace(new.cedula, '\D', '', 'g');
  return new;
end $$;
create trigger altair_proteger_paciente before insert or update on public.altair_pacientes for each row execute function public.altair__proteger_paciente();

-- Bitácora de fichas: el disparador corre como quien edita y llama a una función que exige ser miembro.
create or replace function public.altair__auditar_miembro(c uuid, accion text, recurso text) returns void
language plpgsql security definer set search_path = 'public' as $$
begin
  if not public.altair_es_miembro(c) then raise exception 'No permitido' using errcode = '42501'; end if;
  perform public.altair__auditar(c, accion, recurso);
end $$;
create or replace function public.altair__auditar_paciente() returns trigger
language plpgsql set search_path = 'public' as $$
begin
  if current_user not in ('authenticated', 'anon') then return new; end if;
  if tg_op = 'INSERT' then perform public.altair__auditar_miembro(new.consultorio_id, 'Registró paciente', new.nombre || ' ' || new.apellido);
  elsif new.archivado is distinct from old.archivado then perform public.altair__auditar_miembro(new.consultorio_id, case when new.archivado then 'Archivó ficha' else 'Restauró ficha' end, new.nombre || ' ' || new.apellido);
  else perform public.altair__auditar_miembro(new.consultorio_id, 'Corrigió datos de la ficha', new.nombre || ' ' || new.apellido); end if;
  return new;
end $$;
create trigger altair_auditar_paciente after insert or update on public.altair_pacientes for each row execute function public.altair__auditar_paciente();

-- ---------- Políticas por permiso ----------
drop policy if exists "altair_pacientes miembros leen" on public.altair_pacientes;
create policy "altair_pacientes personal lee" on public.altair_pacientes for select to authenticated
  using (public.altair_puede(consultorio_id, 'pacientes') or public.altair_puede(consultorio_id, 'agenda') or public.altair_puede(consultorio_id, 'clinico'));
create policy "altair_pacientes personal registra" on public.altair_pacientes for insert to authenticated
  with check (public.altair_puede(consultorio_id, 'pacientes'));
create policy "altair_pacientes personal corrige" on public.altair_pacientes for update to authenticated
  using (public.altair_puede(consultorio_id, 'pacientes')) with check (public.altair_puede(consultorio_id, 'pacientes'));
-- Los antecedentes no se leen directo: solo con altair_ficha_clinica (permiso clínico).
revoke all on public.altair_pacientes from anon;
revoke select on public.altair_pacientes from authenticated;
grant select (id, consultorio_id, tipo_doc, cedula, nombre, apellido, nacimiento, sexo, telefono, correo, archivado, portal, user_id, creado) on public.altair_pacientes to authenticated;
revoke delete, truncate on public.altair_pacientes from authenticated;

drop policy if exists "altair_citas miembros leen" on public.altair_citas;
create policy "altair_citas agenda lee" on public.altair_citas for select to authenticated using (public.altair_puede(consultorio_id, 'agenda'));
drop policy if exists "altair_consultas miembros leen" on public.altair_consultas;
create policy "altair_consultas clinico lee" on public.altair_consultas for select to authenticated using (public.altair_puede(consultorio_id, 'clinico'));
drop policy if exists "altair_documentos miembros leen" on public.altair_documentos;
create policy "altair_documentos personal lee" on public.altair_documentos for select to authenticated
  using (public.altair_puede(consultorio_id, 'clinico') or (autor = (select auth.uid()) and public.altair_es_miembro(consultorio_id)));

drop policy if exists "altair_auditoria medico lee" on public.altair_auditoria;
create policy "altair_auditoria medico o soporte lee" on public.altair_auditoria for select to authenticated
  using (public.altair_es_medico(consultorio_id) or public.altair_es_admin());
create policy "altair_invitaciones medico lee" on public.altair_invitaciones for select to authenticated using (public.altair_es_medico(consultorio_id));
revoke all on public.altair_invitaciones from anon, authenticated;
revoke all on public.altair_admins from anon;
revoke insert, update, delete, truncate on public.altair_admins from authenticated;

-- ---------- Funciones de cuenta ----------
create or replace function public.altair_mi_cuenta() returns jsonb
language sql stable security definer set search_path = 'public' as $$
  select jsonb_build_object(
    'user_id', (select auth.uid()),
    'correo', (select auth.jwt()) ->> 'email',
    'altair', public.altair__es_cuenta_altair(),
    'aal', (select auth.jwt()) ->> 'aal',
    'admin', exists (select 1 from public.altair_admins a where a.user_id = (select auth.uid())),
    'miembros', coalesce((select jsonb_agg(jsonb_build_object('consultorio_id', m.consultorio_id, 'rol', m.rol, 'permisos', m.permisos, 'activo', m.activo, 'nombre', m.nombre,
        'consultorio', jsonb_build_object('nombre', c.nombre, 'slug', c.slug, 'profesional', c.profesional, 'especialidad', c.especialidad, 'verificacion', c.verificacion, 'nota_verificacion', c.nota_verificacion))
      order by m.creado) from public.altair_miembros m join public.altair_consultorios c on c.id = m.consultorio_id where m.user_id = (select auth.uid())), '[]'),
    'paciente', (select jsonb_build_object('id', p.id, 'consultorio_id', p.consultorio_id, 'portal', p.portal) from public.altair_pacientes p where p.user_id = (select auth.uid()) limit 1)
  );
$$;

create or replace function public.altair_crear_consultorio(p_profesional text, p_especialidad text, p_credenciales text, p_nombre text, p_telefono text, p_correo text, p_direccion text)
returns jsonb language plpgsql security definer set search_path = 'public' as $$
declare uid uuid := (select auth.uid()); base text; s text; n int := 1; cid uuid;
begin
  if uid is null or not public.altair__es_cuenta_altair() then raise exception 'Necesitas una cuenta de Altair' using errcode = '42501'; end if;
  if exists (select 1 from public.altair_miembros where user_id = uid and rol = 'medico') then raise exception 'Esta cuenta ya tiene un consultorio' using errcode = '23505'; end if;
  if coalesce(trim(p_profesional), '') = '' or coalesce(trim(p_especialidad), '') = '' then raise exception 'Faltan nombre y especialidad' using errcode = '22023'; end if;
  base := trim(both '-' from regexp_replace(lower(translate(p_profesional, 'ÁÉÍÓÚÜÑáéíóúüñ.', 'AEIOUUNaeiouun ')), '[^a-z0-9]+', '-', 'g'));
  base := left(case when length(base) < 3 then 'consultorio-' || base else base end, 50);
  s := base;
  while exists (select 1 from public.altair_consultorios where slug = s) loop n := n + 1; s := base || '-' || n; end loop;
  insert into public.altair_consultorios (slug, nombre, profesional, especialidad, credenciales, telefono, correo, direccion, verificacion)
    values (s, coalesce(nullif(trim(p_nombre), ''), 'Consultorio ' || trim(p_profesional)), trim(p_profesional), trim(p_especialidad), p_credenciales, p_telefono, p_correo, p_direccion, 'pendiente')
    returning id into cid;
  insert into public.altair_paginas (consultorio_id, publicada) values (cid, false);
  insert into public.altair_reglas_agenda (consultorio_id) values (cid);
  insert into public.altair_servicios (consultorio_id, id, nombre, minutos, orden) values
    (cid, 'primera', 'Primera consulta', 40, 1), (cid, 'control', 'Control', 20, 2), (cid, 'resultados', 'Revisión de resultados', 20, 3);
  insert into public.altair_suscripciones (consultorio_id, plan_id, estado, renueva) values (cid, 'piloto', 'activa', current_date + 30);
  insert into public.altair_miembros (consultorio_id, user_id, rol, permisos, activo, nombre, correo)
    values (cid, uid, 'medico', '{}', true, trim(p_profesional), (select auth.jwt()) ->> 'email');
  perform public.altair__auditar(cid, 'Registró el consultorio', s, trim(p_profesional));
  return jsonb_build_object('id', cid, 'slug', s);
end $$;

create or replace function public.altair_editar_consultorio(c uuid, d jsonb) returns void
language plpgsql security definer set search_path = 'public' as $$
begin
  if not public.altair_es_medico(c) then raise exception 'No permitido' using errcode = '42501'; end if;
  update public.altair_consultorios set
    nombre = coalesce(nullif(trim(d ->> 'nombre'), ''), nombre), profesional = coalesce(nullif(trim(d ->> 'profesional'), ''), profesional),
    especialidad = coalesce(nullif(trim(d ->> 'especialidad'), ''), especialidad), credenciales = d ->> 'credenciales',
    direccion = d ->> 'direccion', piso = d ->> 'piso', numero = d ->> 'numero', telefono = d ->> 'telefono', correo = d ->> 'correo',
    descripcion = d ->> 'descripcion', logo = d ->> 'logo'
  where id = c;
  perform public.altair__auditar(c, 'Editó los datos del consultorio', null);
end $$;

-- ---------- Invitaciones ----------
create or replace function public.altair__estado_inv(i public.altair_invitaciones) returns text
language sql stable set search_path = 'public' as $$
  select case when i.id is null then 'no' when i.anulada is not null then 'anulada' when i.usada is not null then 'usada' when i.vence < now() then 'vencida' else 'ok' end;
$$;

create or replace function public.altair_invitar_asistente(c uuid, p_correo text, p_nombre text, p_permisos jsonb) returns jsonb
language plpgsql security definer set search_path = 'public' as $$
declare t text := public.altair__token(); limite int; usados int; perm jsonb;
begin
  if not public.altair_es_medico(c) then raise exception 'Solo el médico invita' using errcode = '42501'; end if;
  if coalesce(p_correo, '') !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Correo no válido' using errcode = '22023'; end if;
  select coalesce(pl.asistentes, 0) into limite from public.altair_suscripciones su join public.altair_planes pl on pl.id = su.plan_id where su.consultorio_id = c;
  select (select count(*) from public.altair_miembros where consultorio_id = c and rol = 'asistente' and activo)
       + (select count(*) from public.altair_invitaciones i where i.consultorio_id = c and i.tipo = 'asistente' and public.altair__estado_inv(i) = 'ok') into usados;
  if usados >= coalesce(limite, 0) then raise exception 'Tu plan ya no admite más asistentes' using errcode = '53400'; end if;
  perm := jsonb_build_object('agenda', coalesce((p_permisos ->> 'agenda')::boolean, true), 'pacientes', coalesce((p_permisos ->> 'pacientes')::boolean, true),
    'cargar', coalesce((p_permisos ->> 'cargar')::boolean, true), 'preparar', coalesce((p_permisos ->> 'preparar')::boolean, true), 'clinico', coalesce((p_permisos ->> 'clinico')::boolean, false));
  insert into public.altair_invitaciones (consultorio_id, tipo, token_hash, correo, nombre, permisos, creada_por, vence)
    values (c, 'asistente', public.altair__hash(t), lower(trim(p_correo)), p_nombre, perm, (select auth.uid()), now() + interval '48 hours');
  perform public.altair__auditar(c, 'Invitó asistente', lower(trim(p_correo)));
  return jsonb_build_object('token', t, 'vence', now() + interval '48 hours');
end $$;

create or replace function public.altair_anular_invitacion(p_id uuid) returns void
language plpgsql security definer set search_path = 'public' as $$
declare i public.altair_invitaciones;
begin
  select * into i from public.altair_invitaciones where id = p_id;
  if i.id is null or not public.altair_es_medico(i.consultorio_id) then raise exception 'No permitido' using errcode = '42501'; end if;
  update public.altair_invitaciones set anulada = now() where id = p_id and usada is null;
  if i.tipo = 'paciente' then update public.altair_pacientes set portal = 'sin acceso' where id = i.paciente_id and portal = 'invitado'; end if;
  perform public.altair__auditar(i.consultorio_id, 'Anuló invitación', coalesce(i.correo, i.nombre));
end $$;

create or replace function public.altair_ver_invitacion(p_token text) returns jsonb
language plpgsql stable security definer set search_path = 'public' as $$
declare i public.altair_invitaciones; c public.altair_consultorios; p public.altair_pacientes;
begin
  select * into i from public.altair_invitaciones where token_hash = public.altair__hash(coalesce(p_token, ''));
  if i.id is null then return jsonb_build_object('estado', 'no'); end if;
  select * into c from public.altair_consultorios where id = i.consultorio_id;
  select * into p from public.altair_pacientes where id = i.paciente_id;
  return jsonb_strip_nulls(jsonb_build_object('estado', public.altair__estado_inv(i), 'tipo', i.tipo, 'vence', i.vence,
    'consultorio', c.nombre, 'slug', c.slug, 'profesional', c.profesional,
    'correo', case when i.tipo = 'asistente' then i.correo end, 'nombre', coalesce(p.nombre, i.nombre), 'tipo_doc', p.tipo_doc));
end $$;

create or replace function public.altair_aceptar_invitacion(p_token text) returns jsonb
language plpgsql security definer set search_path = 'public' as $$
declare i public.altair_invitaciones; uid uuid := (select auth.uid()); est text;
begin
  if uid is null or not public.altair__es_cuenta_altair() then raise exception 'Necesitas una cuenta de Altair' using errcode = '42501'; end if;
  select * into i from public.altair_invitaciones where token_hash = public.altair__hash(coalesce(p_token, '')) for update;
  est := public.altair__estado_inv(i);
  if est <> 'ok' or i.tipo <> 'asistente' then raise exception 'Invitación %', case est when 'ok' then 'no válida' else est end using errcode = '22023'; end if;
  if lower((select auth.jwt()) ->> 'email') <> i.correo then raise exception 'La invitación es para otro correo' using errcode = '42501'; end if;
  insert into public.altair_miembros (consultorio_id, user_id, rol, permisos, activo, nombre, correo)
    values (i.consultorio_id, uid, 'asistente', i.permisos, true, coalesce(nullif((select auth.jwt()) -> 'user_metadata' ->> 'full_name', ''), i.nombre, i.correo), i.correo)
    on conflict (consultorio_id, user_id) do update set activo = true, permisos = excluded.permisos;
  update public.altair_invitaciones set usada = now(), usada_por = uid where id = i.id;
  perform public.altair__auditar(i.consultorio_id, 'Aceptó la invitación de asistente', i.correo);
  return jsonb_build_object('consultorio_id', i.consultorio_id);
end $$;

-- ---------- Equipo ----------
create or replace function public.altair_equipo(c uuid) returns jsonb
language sql stable security definer set search_path = 'public' as $$
  select case when not public.altair_es_medico(c) then null else jsonb_build_object(
    'miembros', coalesce((select jsonb_agg(jsonb_build_object('user_id', m.user_id, 'rol', m.rol, 'permisos', m.permisos, 'activo', m.activo, 'nombre', m.nombre, 'correo', m.correo,
        'dos_pasos', exists (select 1 from auth.mfa_factors f where f.user_id = m.user_id and f.status = 'verified'),
        'sesiones', (select count(*) from auth.sessions s where s.user_id = m.user_id)) order by m.rol desc, m.creado)
      from public.altair_miembros m where m.consultorio_id = c), '[]'),
    'invitaciones', coalesce((select jsonb_agg(jsonb_build_object('id', i.id, 'tipo', i.tipo, 'correo', i.correo, 'nombre', i.nombre, 'vence', i.vence, 'estado', public.altair__estado_inv(i)) order by i.creada desc)
      from public.altair_invitaciones i where i.consultorio_id = c and i.tipo = 'asistente'), '[]'),
    'limite', (select pl.asistentes from public.altair_suscripciones su join public.altair_planes pl on pl.id = su.plan_id where su.consultorio_id = c)
  ) end;
$$;

create or replace function public.altair_cambiar_permisos(c uuid, p_user uuid, p_permisos jsonb) returns void
language plpgsql security definer set search_path = 'public' as $$
declare m public.altair_miembros; k text; nuevo jsonb := '{}';
begin
  if not public.altair_es_medico(c) then raise exception 'Solo el médico cambia permisos' using errcode = '42501'; end if;
  select * into m from public.altair_miembros where consultorio_id = c and user_id = p_user and rol = 'asistente';
  if m.user_id is null then raise exception 'No encontrado' using errcode = 'P0002'; end if;
  foreach k in array array['agenda', 'pacientes', 'cargar', 'preparar', 'clinico'] loop
    nuevo := nuevo || jsonb_build_object(k, coalesce((p_permisos ->> k)::boolean, false));
    if coalesce((m.permisos ->> k)::boolean, false) <> coalesce((p_permisos ->> k)::boolean, false) then
      perform public.altair__auditar(c, case when (p_permisos ->> k)::boolean then 'Otorgó permiso · ' else 'Retiró permiso · ' end || k, m.nombre);
    end if;
  end loop;
  update public.altair_miembros set permisos = nuevo where consultorio_id = c and user_id = p_user;
end $$;

create or replace function public.altair__borrar_sesiones(p_user uuid) returns void
language sql security definer set search_path = '' as $$ delete from auth.sessions where user_id = p_user; $$;

create or replace function public.altair_cerrar_sesiones(c uuid, p_user uuid) returns void
language plpgsql security definer set search_path = 'public' as $$
declare m public.altair_miembros;
begin
  select * into m from public.altair_miembros where consultorio_id = c and user_id = p_user;
  if m.user_id is null or not (public.altair_es_medico(c) or p_user = (select auth.uid())) then raise exception 'No permitido' using errcode = '42501'; end if;
  perform public.altair__borrar_sesiones(p_user);
  perform public.altair__auditar(c, 'Cerró las sesiones abiertas', m.nombre);
end $$;

create or replace function public.altair_acceso_miembro(c uuid, p_user uuid, p_activo boolean) returns void
language plpgsql security definer set search_path = 'public' as $$
declare m public.altair_miembros;
begin
  if not public.altair_es_medico(c) then raise exception 'Solo el médico gestiona el equipo' using errcode = '42501'; end if;
  select * into m from public.altair_miembros where consultorio_id = c and user_id = p_user and rol = 'asistente';
  if m.user_id is null then raise exception 'No encontrado' using errcode = 'P0002'; end if;
  update public.altair_miembros set activo = p_activo where consultorio_id = c and user_id = p_user;
  if not p_activo then perform public.altair__borrar_sesiones(p_user); end if;
  perform public.altair__auditar(c, case when p_activo then 'Restauró acceso' else 'Revocó acceso' end, m.nombre);
end $$;

-- ---------- Pacientes: datos clínicos y portal ----------
create or replace function public.altair_ficha_clinica(p_id uuid) returns jsonb
language plpgsql stable security definer set search_path = 'public' as $$
declare p public.altair_pacientes;
begin
  select * into p from public.altair_pacientes where id = p_id;
  if p.id is null or not public.altair_puede(p.consultorio_id, 'clinico') then return null; end if;
  return jsonb_build_object('antecedentes', p.antecedentes, 'alergias', p.alergias, 'medicamentos', p.medicamentos);
end $$;

create or replace function public.altair_invitar_paciente(p_id uuid) returns jsonb
language plpgsql security definer set search_path = 'public' as $$
declare p public.altair_pacientes; t text := public.altair__token(); viejo uuid;
begin
  select * into p from public.altair_pacientes where id = p_id;
  if p.id is null or not public.altair_es_medico(p.consultorio_id) then raise exception 'Solo el médico invita al portal' using errcode = '42501'; end if;
  if p.archivado then raise exception 'La ficha está archivada' using errcode = '22023'; end if;
  update public.altair_invitaciones set anulada = now() where paciente_id = p_id and usada is null and anulada is null;
  -- Recuperación verificada: el consultorio confirma la identidad en persona y reinicia el acceso.
  viejo := p.user_id;
  if viejo is not null then
    update public.altair_pacientes set user_id = null where id = p_id;
    delete from auth.users u where u.id = viejo and u.email like '%@portal.altairhealth.dgp-link.com'
      and coalesce(u.raw_user_meta_data ->> 'app', u.raw_app_meta_data ->> 'app') = 'altair';
  end if;
  update public.altair_pacientes set portal = 'invitado' where id = p_id;
  insert into public.altair_invitaciones (consultorio_id, tipo, token_hash, paciente_id, nombre, creada_por, vence)
    values (p.consultorio_id, 'paciente', public.altair__hash(t), p_id, p.nombre, (select auth.uid()), now() + interval '48 hours');
  perform public.altair__auditar(p.consultorio_id, case when viejo is null then 'Invitó al portal' else 'Reinició el acceso al portal' end, p.nombre || ' ' || p.apellido);
  return jsonb_build_object('token', t, 'vence', now() + interval '48 hours');
end $$;

create or replace function public.altair_activar_portal(p_token text, p_tipo text, p_cedula text) returns jsonb
language plpgsql security definer set search_path = 'public' as $$
declare i public.altair_invitaciones; p public.altair_pacientes; c public.altair_consultorios; uid uuid := (select auth.uid()); est text;
begin
  if uid is null or not public.altair__es_cuenta_altair() then raise exception 'Necesitas una cuenta de Altair' using errcode = '42501'; end if;
  select * into i from public.altair_invitaciones where token_hash = public.altair__hash(coalesce(p_token, '')) for update;
  est := public.altair__estado_inv(i);
  if est <> 'ok' or i.tipo <> 'paciente' then raise exception 'Invitación %', case est when 'ok' then 'no válida' else est end using errcode = '22023'; end if;
  select * into p from public.altair_pacientes where id = i.paciente_id for update;
  select * into c from public.altair_consultorios where id = p.consultorio_id;
  if p.tipo_doc <> upper(p_tipo) or p.cedula <> regexp_replace(p_cedula, '\D', '', 'g') then raise exception 'La cédula no coincide con la invitación' using errcode = '42501'; end if;
  if lower((select auth.jwt()) ->> 'email') <> public.altair_correo_portal(c.slug, p.tipo_doc, p.cedula) then raise exception 'Cuenta no válida para este portal' using errcode = '42501'; end if;
  if exists (select 1 from public.altair_pacientes where user_id = uid and id <> p.id) then raise exception 'Esta cuenta ya está enlazada' using errcode = '23505'; end if;
  update public.altair_pacientes set user_id = uid, portal = 'activo' where id = p.id;
  update public.altair_invitaciones set usada = now(), usada_por = uid where id = i.id;
  perform public.altair__auditar(p.consultorio_id, 'Activó su acceso al portal', p.nombre || ' ' || p.apellido, p.nombre || ' ' || p.apellido || ' (paciente)');
  return jsonb_build_object('paciente_id', p.id);
end $$;

create or replace function public.altair_revocar_portal(p_id uuid) returns void
language plpgsql security definer set search_path = 'public' as $$
declare p public.altair_pacientes;
begin
  select * into p from public.altair_pacientes where id = p_id;
  if p.id is null or not public.altair_es_medico(p.consultorio_id) then raise exception 'Solo el médico revoca el portal' using errcode = '42501'; end if;
  update public.altair_invitaciones set anulada = now() where paciente_id = p_id and usada is null and anulada is null;
  update public.altair_pacientes set portal = 'revocado' where id = p_id;
  if p.user_id is not null then perform public.altair__borrar_sesiones(p.user_id); end if;
  perform public.altair__auditar(p.consultorio_id, 'Revocó el acceso al portal', p.nombre || ' ' || p.apellido);
end $$;

create or replace function public.altair_mi_portal() returns jsonb
language sql stable security definer set search_path = 'public' as $$
  select case when not public.altair__sesion_viva() then null else (
    select jsonb_build_object(
      'paciente', jsonb_build_object('id', p.id, 'nombre', p.nombre, 'apellido', p.apellido, 'tipo_doc', p.tipo_doc, 'cedula', p.cedula, 'telefono', p.telefono, 'correo', p.correo),
      'consultorio', jsonb_build_object('nombre', c.nombre, 'profesional', c.profesional, 'especialidad', c.especialidad, 'slug', c.slug, 'telefono', c.telefono),
      'citas', coalesce((select jsonb_agg(jsonb_build_object('inicio', ci.inicio, 'estado', ci.estado, 'servicio', s.nombre) order by ci.inicio desc)
        from public.altair_citas ci left join public.altair_servicios s on s.consultorio_id = ci.consultorio_id and s.id = ci.servicio_id where ci.paciente_id = p.id), '[]'),
      'documentos', coalesce((select jsonb_agg(jsonb_build_object('id', d.id, 'titulo', d.titulo, 'tipo', d.tipo, 'publicado', d.publicado) order by d.publicado desc)
        from public.altair_documentos d where d.paciente_id = p.id and d.estado = 'publicado'), '[]'))
    from public.altair_pacientes p join public.altair_consultorios c on c.id = p.consultorio_id
    where p.user_id = (select auth.uid()) and p.portal = 'activo' and not p.archivado) end;
$$;

-- ---------- Verificación profesional (soporte) ----------
create or replace function public.altair_admin_consultorios() returns jsonb
language sql stable security definer set search_path = 'public' as $$
  select case when not public.altair_es_admin() then null else coalesce((select jsonb_agg(jsonb_build_object(
    'id', c.id, 'slug', c.slug, 'nombre', c.nombre, 'profesional', c.profesional, 'especialidad', c.especialidad, 'credenciales', c.credenciales,
    'correo', (select m.correo from public.altair_miembros m where m.consultorio_id = c.id and m.rol = 'medico' limit 1),
    'verificacion', c.verificacion, 'nota', c.nota_verificacion, 'creado', c.creado) order by (c.verificacion = 'pendiente') desc, c.creado desc)
  from public.altair_consultorios c), '[]') end;
$$;
create or replace function public.altair_verificar(c uuid, p_estado text, p_nota text) returns void
language plpgsql security definer set search_path = 'public' as $$
begin
  if not public.altair_es_admin() then raise exception 'Solo soporte verifica' using errcode = '42501'; end if;
  if p_estado not in ('verificado', 'rechazado', 'pendiente') then raise exception 'Estado no válido' using errcode = '22023'; end if;
  if p_estado = 'rechazado' and coalesce(trim(p_nota), '') = '' then raise exception 'Escribe el motivo del rechazo' using errcode = '22023'; end if;
  update public.altair_consultorios set verificacion = p_estado, nota_verificacion = nullif(trim(p_nota), '') where id = c;
  if p_estado <> 'verificado' then update public.altair_paginas set publicada = false where consultorio_id = c; end if;
  perform public.altair__auditar(c, case p_estado when 'verificado' then 'Verificó credenciales' when 'rechazado' then 'Rechazó la verificación' else 'Devolvió a revisión' end, p_nota, 'Soporte Altair');
end $$;

-- ---------- Permisos de ejecución ----------
do $$
declare f record;
begin
  for f in select p.oid::regprocedure as sig, p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname like 'altair%' and p.prokind = 'f'
      and p.proname in ('altair__sesion_viva', 'altair__aal2', 'altair__es_cuenta_altair', 'altair__actor', 'altair__auditar', 'altair__hash', 'altair__token',
        'altair__proteger_consultorio', 'altair__proteger_pagina', 'altair__proteger_paciente', 'altair__auditar_paciente', 'altair__auditar_miembro', 'altair__estado_inv', 'altair__borrar_sesiones',
        'altair_mi_cuenta', 'altair_crear_consultorio', 'altair_editar_consultorio', 'altair_invitar_asistente', 'altair_anular_invitacion', 'altair_aceptar_invitacion',
        'altair_equipo', 'altair_cambiar_permisos', 'altair_cerrar_sesiones', 'altair_acceso_miembro', 'altair_ficha_clinica', 'altair_invitar_paciente',
        'altair_activar_portal', 'altair_revocar_portal', 'altair_mi_portal', 'altair_admin_consultorios', 'altair_verificar', 'altair_puede', 'altair_es_admin', 'altair_correo_portal', 'altair_ver_invitacion')
  loop
    execute format('revoke all on function %s from public, anon, authenticated', f.sig);
  end loop;
end $$;
grant execute on function public.altair__sesion_viva(), public.altair__aal2(), public.altair__es_cuenta_altair(), public.altair_puede(uuid, text), public.altair_es_admin(), public.altair__auditar_miembro(uuid, text, text) to authenticated;
grant execute on function public.altair_mi_cuenta(), public.altair_crear_consultorio(text, text, text, text, text, text, text), public.altair_editar_consultorio(uuid, jsonb),
  public.altair_invitar_asistente(uuid, text, text, jsonb), public.altair_anular_invitacion(uuid), public.altair_aceptar_invitacion(text), public.altair_equipo(uuid),
  public.altair_cambiar_permisos(uuid, uuid, jsonb), public.altair_cerrar_sesiones(uuid, uuid), public.altair_acceso_miembro(uuid, uuid, boolean),
  public.altair_ficha_clinica(uuid), public.altair_invitar_paciente(uuid), public.altair_activar_portal(text, text, text), public.altair_revocar_portal(uuid),
  public.altair_mi_portal(), public.altair_admin_consultorios(), public.altair_verificar(uuid, text, text) to authenticated;
grant execute on function public.altair_ver_invitacion(text), public.altair_correo_portal(text, text, text) to anon, authenticated;

-- ---------- Ajustes posteriores (aplicados como migraciones aparte) ----------
-- altair_mi_cuenta_sesion: altair_mi_cuenta devuelve 'sesion' (si la sesión sigue viva en el servidor).
-- altair_comprobar_activacion(token, tipo, cedula): la app comprueba la cédula antes de crear la cuenta del paciente.
-- Etapa 2 (migración altair_etapa2_historia): consultas con borrador protegido por disparador,
-- altair_cerrar_consulta, altair_nota_consulta y altair_linea_tiempo. Ver supabase/README.md.
