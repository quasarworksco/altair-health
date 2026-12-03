-- Altair Health · Medicamentos controlados, representante de menores, restablecer segundo paso y espacio por consultorio.

-- 1) Lista de medicamentos controlados (referencia inicial: confirmarla con el abogado o el Ministerio)
create table if not exists public.altair_controlados (
  termino text primary key check (termino = lower(termino) and char_length(termino) between 3 and 60),
  grupo text not null default 'psicotrópico' check (grupo in ('psicotrópico', 'estupefaciente')),
  creado timestamptz not null default now()
);
alter table public.altair_controlados enable row level security;
create policy altair_controlados_ver on public.altair_controlados for select to authenticated using (true);
insert into public.altair_controlados (termino, grupo) values
  ('alprazolam','psicotrópico'),('bromazepam','psicotrópico'),('clonazepam','psicotrópico'),('clobazam','psicotrópico'),('diazepam','psicotrópico'),
  ('lorazepam','psicotrópico'),('midazolam','psicotrópico'),('flunitrazepam','psicotrópico'),('clorazepato','psicotrópico'),('triazolam','psicotrópico'),
  ('zolpidem','psicotrópico'),('zopiclona','psicotrópico'),('fenobarbital','psicotrópico'),('metilfenidato','psicotrópico'),('anfetamina','psicotrópico'),
  ('lisdexanfetamina','psicotrópico'),('modafinilo','psicotrópico'),('ketamina','psicotrópico'),
  ('morfina','estupefaciente'),('codeína','estupefaciente'),('tramadol','estupefaciente'),('fentanilo','estupefaciente'),('oxicodona','estupefaciente'),
  ('metadona','estupefaciente'),('buprenorfina','estupefaciente'),('meperidina','estupefaciente'),('petidina','estupefaciente'),('hidromorfona','estupefaciente'),
  ('tapentadol','estupefaciente'),('remifentanilo','estupefaciente'),('nalbufina','estupefaciente')
on conflict do nothing;

create or replace function public.altair__sin_acentos(t text) returns text language sql immutable set search_path = '' as $$
  select translate(lower(coalesce(t, '')), 'áéíóúüñ', 'aeiouun');
$$;
create or replace function public.altair__controlado(p_dci text) returns text language sql stable security definer set search_path = '' as $$
  select c.termino from public.altair_controlados c where public.altair__sin_acentos(p_dci) like '%' || public.altair__sin_acentos(c.termino) || '%' limit 1;
$$;

-- El récipe no se emite si lleva un controlado
do $$ declare def text; begin
  select pg_get_functiondef('public.altair_aprobar_documento(uuid, boolean)'::regprocedure) into def;
  def := replace(def, '  if p_con_firma then',
'  if d.tipo = ''recipe'' and exists (select 1 from jsonb_array_elements(d.contenido -> ''items'') it where public.altair__controlado(it ->> ''dci'') is not null) then
    raise exception ''% es un medicamento controlado: requiere el récipe especial oficial y no se emite en un récipe común'',
      (select it ->> ''dci'' from jsonb_array_elements(d.contenido -> ''items'') it where public.altair__controlado(it ->> ''dci'') is not null limit 1) using errcode = ''22023'';
  end if;
  if p_con_firma then');
  if position('altair__controlado' in def) = 0 then raise exception 'aprobar no cambió'; end if;
  execute def;
end $$;

create or replace function public.altair_admin_guardar_controlados(p_terminos jsonb) returns int language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  if not public.altair_admin_puede('verificacion') then raise exception 'Solo soporte con permiso de verificación' using errcode = '42501'; end if;
  delete from public.altair_controlados;
  insert into public.altair_controlados (termino, grupo)
    select distinct on (lower(trim(x ->> 'termino'))) lower(trim(x ->> 'termino')), case when x ->> 'grupo' = 'estupefaciente' then 'estupefaciente' else 'psicotrópico' end
    from jsonb_array_elements(p_terminos) x where char_length(trim(x ->> 'termino')) between 3 and 60;
  get diagnostics n = row_count;
  perform public.altair__log_admin('Lista de controlados actualizada', n || ' principios activos');
  return n;
end $$;

-- 2) Menores: tipo «M» (menor sin cédula) y datos del representante
alter table public.altair_pacientes drop constraint if exists altair_pacientes_tipo_doc_check;
alter table public.altair_pacientes add constraint altair_pacientes_tipo_doc_check check (tipo_doc = any (array['V', 'E', 'P', 'M']));
alter table public.altair_pacientes add column if not exists representante jsonb;

-- 3) Soporte restablece el segundo paso de una persona que perdió su teléfono
create or replace function public.altair_admin_restablecer_2p(p_correo text, p_motivo text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid; c text := lower(trim(coalesce(p_correo, ''))); es_admin boolean; n int; cons uuid;
begin
  if not public.altair_admin_puede('soporte') then raise exception 'Solo soporte con permiso de solicitudes' using errcode = '42501'; end if;
  if coalesce(trim(p_motivo), '') = '' then raise exception 'Escribe cómo confirmaste la identidad' using errcode = '22023'; end if;
  select id into u from auth.users where lower(email) = c and coalesce(raw_user_meta_data ->> 'app', '') = 'altair';
  if u is null then raise exception 'No hay una cuenta de Altair con ese correo' using errcode = 'P0002'; end if;
  if u = (select auth.uid()) then raise exception 'No puedes restablecer tu propio segundo paso' using errcode = '42501'; end if;
  select exists (select 1 from public.altair_admins where user_id = u) into es_admin;
  if es_admin and not public.altair_admin_puede('equipo') then raise exception 'Para alguien del equipo de soporte necesitas el permiso de equipo' using errcode = '42501'; end if;
  if exists (select 1 from public.altair_admins where user_id = u and principal) and not exists (select 1 from public.altair_admins where user_id = (select auth.uid()) and principal) then
    raise exception 'La cuenta principal solo se restablece desde Supabase' using errcode = '42501'; end if;
  delete from auth.mfa_factors where user_id = u; get diagnostics n = row_count;
  perform public.altair__borrar_sesiones(u);
  perform public.altair__log_admin('Segundo paso restablecido', c || ' · ' || trim(p_motivo));
  for cons in select consultorio_id from public.altair_miembros where user_id = u loop
    perform public.altair__auditar(cons, 'Soporte restableció el segundo paso', c || ' · ' || trim(p_motivo), 'Soporte Altair');
  end loop;
  return jsonb_build_object('factores', n);
end $$;

-- 4) Espacio usado por consultorio (archivos clínicos)
create or replace function public.altair_admin_espacio() returns jsonb language sql stable security definer set search_path = '' as $$
  select case when not public.altair_es_admin() then null else coalesce((select jsonb_object_agg(carpeta, bytes) from (
    select (storage.foldername(o.name))[1] carpeta, sum(coalesce((o.metadata ->> 'size')::bigint, 0)) bytes
    from storage.objects o where o.bucket_id = 'altair-archivos' group by 1) x), '{}') end;
$$;

revoke all on function public.altair__controlado(text), public.altair__sin_acentos(text), public.altair_admin_guardar_controlados(jsonb), public.altair_admin_restablecer_2p(text, text), public.altair_admin_espacio() from public, anon;
grant execute on function public.altair_admin_guardar_controlados(jsonb), public.altair_admin_restablecer_2p(text, text), public.altair_admin_espacio() to authenticated;
grant execute on function public.altair__controlado(text), public.altair__sin_acentos(text) to authenticated;

-- El documento emitido congela también al representante
do $$ declare def text; begin
  select pg_get_functiondef('public.altair_aprobar_documento(uuid, boolean)'::regprocedure) into def;
  def := replace(def, '''nacimiento'', p.nacimiento))))', '''nacimiento'', p.nacimiento, ''representante'', p.representante))))');
  execute def;
end $$;

-- El personal lee el representante (la tabla da lectura por columnas)
grant select (representante) on public.altair_pacientes to authenticated;

-- Guardar la lista: el servidor exige condición al borrar
do $$ declare def text; begin
  select pg_get_functiondef('public.altair_admin_guardar_controlados(jsonb)'::regprocedure) into def;
  execute replace(def, 'delete from public.altair_controlados;', 'delete from public.altair_controlados where true;');
end $$;
