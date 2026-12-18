-- Fase 5: página pública de Bio Salud-Oral, equipo sin registro público, invitación de asistentes.

alter table public.consultorios add column if not exists slug text unique;
alter table public.consultorios add column if not exists mapa_query text not null default '';
alter table public.perfiles add column if not exists email text not null default '';
alter table public.perfiles add column if not exists debe_cambiar_clave boolean not null default false;

-- Consultorio real (sin usuarios todavía: el doctor se crea con docs/crear-cuenta-doctor.md).
-- Dirección y WhatsApp quedan vacíos hasta que el doctor los configure en Ajustes.
insert into public.consultorios (nombre, ciudad, direccion, whatsapp, es_demo, slug, mapa_query)
values ('Bio Salud-Oral', 'Juliaca, Puno', '', '', false, 'bio-salud-oral', '')
on conflict (slug) do nothing;

-- Datos públicos para la portada: identidad, horario configurado y próximos horarios libres en vivo.
create or replace function public.consultorio_publico(p_slug text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  c record;
  hoy date := (now() at time zone 'America/Lima')::date;
  libres jsonb := '[]'::jsonb;
  d int := 0;
  t timestamptz;
begin
  select id, nombre, ciudad, direccion, whatsapp, horario, mapa_query into c
  from public.consultorios where slug = p_slug and not es_demo;
  if not found then return null; end if;
  while jsonb_array_length(libres) < 6 and d < 14 loop
    for t in select * from private.horarios_libres(c.id, hoy + d, 30) loop
      exit when jsonb_array_length(libres) >= 6;
      libres := libres || to_jsonb(t);
    end loop;
    d := d + 1;
  end loop;
  return jsonb_build_object('nombre', c.nombre, 'ciudad', c.ciudad, 'direccion', c.direccion, 'whatsapp', c.whatsapp,
    'horario', c.horario, 'mapa_query', c.mapa_query, 'libres', libres);
end $$;
revoke all on function public.consultorio_publico(text) from public;
grant execute on function public.consultorio_publico(text) to anon, authenticated;

-- Sin registro público: se elimina el alta libre de consultorios.
drop function if exists public.registrar_consultorio(text, text, text, text, text, public.rol_usuario);

-- Vincular la cuenta del doctor (solo desde el SQL Editor de Supabase, como administrador).
create or replace function private.vincular_doctor(p_email text, p_nombre text, p_slug text default 'bio-salud-oral') returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid;
  c uuid;
begin
  select id into uid from auth.users where lower(email) = lower(p_email);
  if uid is null then raise exception 'No existe un usuario con el correo %', p_email; end if;
  select id into c from public.consultorios where slug = p_slug;
  if c is null then raise exception 'No existe el consultorio %', p_slug; end if;
  insert into public.perfiles (id, consultorio_id, nombre, rol, email)
  values (uid, c, p_nombre, 'doctor', p_email)
  on conflict (id) do update set consultorio_id = excluded.consultorio_id, nombre = excluded.nombre, rol = 'doctor', email = excluded.email;
  return c;
end $$;
revoke all on function private.vincular_doctor(text, text, text) from public, anon, authenticated;

-- El doctor quita a una asistente de su consultorio (pierde el acceso a los datos).
create or replace function public.quitar_asistente(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare yo record;
begin
  select consultorio_id, rol into yo from public.perfiles where id = auth.uid();
  if yo.rol is distinct from 'doctor' then raise exception 'Solo el doctor puede quitar asistentes'; end if;
  delete from public.perfiles where id = p_id and consultorio_id = yo.consultorio_id and rol = 'asistente';
  if not found then raise exception 'No se encontró a esa asistente en tu consultorio'; end if;
end $$;
revoke all on function public.quitar_asistente(uuid) from public, anon;
grant execute on function public.quitar_asistente(uuid) to authenticated;

-- Tras cambiar la contraseña temporal.
create or replace function public.clave_cambiada() returns void
language sql security definer set search_path = '' as $$
  update public.perfiles set debe_cambiar_clave = false where id = auth.uid()
$$;
revoke all on function public.clave_cambiada() from public, anon;
grant execute on function public.clave_cambiada() to authenticated;

-- Reportes: la demo también siembra datos de los últimos 30 días para que los gráficos tengan historia.
do $$
declare def text;
begin
  select pg_get_functiondef('private.sembrar_demo(uuid)'::regprocedure) into def;
  def := replace(def, 'for d in -7..7 loop', 'for d in -30..7 loop');
  def := replace(def, '(d + 20)', '(d + 40)');
  def := replace(def, '(s + d + 8) % 8', '(s + d + 48) % 8');
  execute def;
end $$;
