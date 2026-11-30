-- Altair Health · Perfil de cada persona: nombre, cómo quiere que la saluden y foto (JPEG pequeño, 256 px).
create table if not exists public.altair_perfiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  nombre text check (char_length(nombre) <= 120),
  saludo text check (char_length(saludo) <= 40),
  foto text check (foto is null or (foto like 'data:image/jpeg;base64,%' and char_length(foto) <= 300000)),
  actualizado timestamptz not null default now()
);
alter table public.altair_perfiles enable row level security;
create policy altair_perfiles_propio on public.altair_perfiles for select to authenticated using (user_id = (select auth.uid()));

create or replace function public.altair_guardar_perfil(p_nombre text, p_saludo text, p_foto text, p_quitar_foto boolean default false)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid()); n text := nullif(trim(coalesce(p_nombre, '')), ''); s text := nullif(trim(coalesce(p_saludo, '')), '');
begin
  if uid is null or not public.altair__es_cuenta_altair() then raise exception 'Necesitas una cuenta de Altair' using errcode = '42501'; end if;
  if n is not null and char_length(n) > 120 then raise exception 'El nombre es muy largo' using errcode = '22023'; end if;
  if s is not null and char_length(s) > 40 then raise exception 'El saludo es muy largo (máximo 40 caracteres)' using errcode = '22023'; end if;
  if p_foto is not null and (p_foto not like 'data:image/jpeg;base64,%' or char_length(p_foto) > 300000) then raise exception 'La foto no es válida' using errcode = '22023'; end if;
  insert into public.altair_perfiles (user_id, nombre, saludo, foto, actualizado) values (uid, n, s, p_foto, now())
  on conflict (user_id) do update set nombre = excluded.nombre, saludo = excluded.saludo,
    foto = case when p_quitar_foto then null else coalesce(excluded.foto, public.altair_perfiles.foto) end, actualizado = now();
  if n is not null then
    update public.altair_miembros set nombre = n where user_id = uid;
    update public.altair_admins set nombre = n where user_id = uid;
  end if;
  return (select jsonb_build_object('nombre', nombre, 'saludo', saludo, 'foto', foto) from public.altair_perfiles where user_id = uid);
end $$;
revoke all on function public.altair_guardar_perfil(text, text, text, boolean) from public, anon;
grant execute on function public.altair_guardar_perfil(text, text, text, boolean) to authenticated;

-- mi_cuenta devuelve el perfil
do $$ declare def text; begin
  select pg_get_functiondef('public.altair_mi_cuenta()'::regprocedure) into def;
  def := replace(def, '''sesion'', public.altair__sesion_viva(),', '''sesion'', public.altair__sesion_viva(),
    ''perfil'', (select jsonb_build_object(''nombre'', p.nombre, ''saludo'', p.saludo, ''foto'', p.foto) from public.altair_perfiles p where p.user_id = (select auth.uid())),');
  if position('altair_perfiles' in def) = 0 then raise exception 'mi_cuenta no cambió'; end if;
  execute def;
end $$;

-- El equipo de soporte ve las fotos de sus compañeros
do $$ declare def text; begin
  select pg_get_functiondef('public.altair_admin_equipo()'::regprocedure) into def;
  def := replace(def, '''activo'', a.activo, ''principal'', a.principal,', '''activo'', a.activo, ''principal'', a.principal, ''foto'', (select p.foto from public.altair_perfiles p where p.user_id = a.user_id),');
  if position('altair_perfiles' in def) = 0 then raise exception 'equipo no cambió'; end if;
  execute def;
end $$;
