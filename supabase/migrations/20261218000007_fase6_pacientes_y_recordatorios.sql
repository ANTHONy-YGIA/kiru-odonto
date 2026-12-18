-- Fase 6: flujo real paciente ↔ consultorio.
-- Cuentas de paciente separadas del personal, anti-abuso, recordatorios automáticos con token de un solo uso.

-- 1. Datos reales del consultorio ------------------------------------------------
update public.consultorios
   set whatsapp = '51948873381', direccion = 'Jr. Santa Rosa esq. Jr. Paso Alegre', ciudad = 'Juliaca, Puno',
       mapa_query = '-15.481975,-70.116665'
 where slug = 'bio-salud-oral';

-- 2. Roles: nadie puede darse rol de personal ------------------------------------
-- El personal solo puede cambiar su nombre; rol y consultorio los fijan funciones de administración.
revoke insert, update, delete on public.perfiles from anon, authenticated;
grant update (nombre) on public.perfiles to authenticated;

create or replace function private.proteger_perfil() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user in ('authenticated', 'anon') and (new.rol is distinct from old.rol or new.consultorio_id is distinct from old.consultorio_id) then
    raise exception 'No se puede cambiar el rol ni el consultorio desde la aplicación';
  end if;
  return new;
end $$;
create trigger perfiles_proteger before update on public.perfiles for each row execute function private.proteger_perfil();

-- 3. Pacientes con cuenta ---------------------------------------------------------
alter table public.pacientes add column if not exists email text not null default '';
alter table public.pacientes add column if not exists bloqueado boolean not null default false;
alter table public.pacientes add column if not exists bloqueado_motivo text not null default '';
alter table public.pacientes add column if not exists bloqueado_at timestamptz;

create table public.cuentas_paciente (
  user_id uuid primary key references auth.users (id) on delete cascade,
  paciente_id uuid not null unique references public.pacientes (id) on delete cascade,
  consultorio_id uuid not null references public.consultorios (id) on delete cascade,
  created_at timestamptz not null default now()
);
create index on public.cuentas_paciente (consultorio_id);
alter table public.cuentas_paciente enable row level security;
-- El personal ve qué pacientes tienen cuenta. Nadie inserta ni borra directo: solo la función de registro.
create policy "personal ve cuentas de su consultorio" on public.cuentas_paciente
  for select to authenticated using (consultorio_id = (select private.mi_consultorio()));

create or replace function private.mi_paciente() returns uuid
language sql stable security definer set search_path = '' as $$
  select cp.paciente_id from public.cuentas_paciente cp
  join auth.users u on u.id = cp.user_id
  where cp.user_id = (select auth.uid()) and u.email_confirmed_at is not null
$$;

-- 4. Citas: origen, cancelación y respuesta del paciente ---------------------------
alter table public.citas add column if not exists origen text not null default 'consultorio' check (origen in ('consultorio', 'paciente'));
alter table public.citas add column if not exists cancelada_por text check (cancelada_por in ('consultorio', 'paciente'));
alter table public.citas add column if not exists cancelada_at timestamptz;
alter table public.citas add column if not exists respuesta text check (respuesta in ('asistire', 'no_ire'));
alter table public.citas add column if not exists respuesta_at timestamptz;
alter table public.citas add column if not exists respuesta_via text not null default '';

-- 5. Recordatorios y tokens de respuesta -------------------------------------------
create table public.recordatorios (
  id uuid primary key default gen_random_uuid(),
  consultorio_id uuid not null references public.consultorios (id) on delete cascade,
  cita_id uuid not null references public.citas (id) on delete cascade,
  tipo text not null check (tipo in ('24h', 'manana', 'manual')),
  canal text not null check (canal in ('correo', 'push', 'whatsapp')),
  estado text not null check (estado in ('enviado', 'error', 'omitido')),
  detalle text not null default '',
  created_at timestamptz not null default now(),
  unique (cita_id, tipo, canal)
);
create index on public.recordatorios (consultorio_id);
alter table public.recordatorios enable row level security;
create policy "personal ve recordatorios" on public.recordatorios
  for select to authenticated using (consultorio_id = (select private.mi_consultorio()));
alter publication supabase_realtime add table public.recordatorios;

create table public.respuesta_tokens (
  token uuid primary key default gen_random_uuid(),
  cita_id uuid not null references public.citas (id) on delete cascade,
  expira_at timestamptz not null,
  usado_at timestamptz,
  accion text,
  created_at timestamptz not null default now()
);
create index on public.respuesta_tokens (cita_id);
alter table public.respuesta_tokens enable row level security; -- sin políticas: solo funciones security definer

create table public.push_suscripciones (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  paciente_id uuid references public.pacientes (id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);
create index on public.push_suscripciones (paciente_id);
alter table public.push_suscripciones enable row level security;
create policy "cada quien ve sus suscripciones" on public.push_suscripciones for select to authenticated using (user_id = (select auth.uid()));
create policy "cada quien crea sus suscripciones" on public.push_suscripciones for insert to authenticated
  with check (user_id = (select auth.uid()) and paciente_id = (select private.mi_paciente()));
create policy "cada quien borra sus suscripciones" on public.push_suscripciones for delete to authenticated using (user_id = (select auth.uid()));

-- 6. Se elimina el acceso por DNI + código y el portal por token de cita ----------
drop function if exists public.portal_acceso(text, text);
drop function if exists public.portal_cita(uuid);
drop function if exists public.portal_confirmar(uuid);
drop function if exists public.portal_horarios_libres(uuid, date);
drop function if exists public.portal_reprogramar(uuid, timestamptz);

-- 7. Funciones del paciente ---------------------------------------------------------
create or replace function private.mi_paciente() returns uuid
language sql stable security definer set search_path = '' as $$
  select cp.paciente_id from public.cuentas_paciente cp
  join auth.users u on u.id = cp.user_id
  where cp.user_id = (select auth.uid()) and u.email_confirmed_at is not null
$$;

/** Vincula la cuenta (correo verificado) con su ficha: la crea o la une a la que ya registró el consultorio. */
create or replace function public.paciente_vincular() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  u record;
  m jsonb;
  c uuid;
  p record;
  pid uuid;
  es_nuevo boolean := false;
  v_dni text; v_cel text; v_nombres text; v_apellidos text;
begin
  if uid is null then raise exception 'Necesitas iniciar sesión'; end if;
  if exists (select 1 from public.perfiles where id = uid) then raise exception 'Esta es una cuenta del personal. Entra por "Acceso del personal".'; end if;
  select paciente_id into pid from public.cuentas_paciente where user_id = uid;
  if pid is not null then return jsonb_build_object('paciente_id', pid, 'nuevo', false); end if;

  select email, email_confirmed_at, raw_user_meta_data, is_anonymous into u from auth.users where id = uid;
  if u.is_anonymous then raise exception 'Necesitas una cuenta con correo'; end if;
  if u.email_confirmed_at is null then raise exception 'Primero verifica tu correo con el enlace que te enviamos.'; end if;
  m := coalesce(u.raw_user_meta_data, '{}'::jsonb);
  v_dni := coalesce(m->>'dni', ''); v_cel := regexp_replace(coalesce(m->>'celular', ''), '\D', '', 'g');
  v_nombres := trim(coalesce(m->>'nombres', '')); v_apellidos := trim(coalesce(m->>'apellidos', ''));
  if v_dni !~ '^[0-9]{8}$' or v_nombres = '' or v_apellidos = '' then raise exception 'Faltan datos de tu registro. Vuelve a crear tu cuenta.'; end if;
  if coalesce((m->>'consentimiento')::boolean, false) is not true then raise exception 'Falta tu consentimiento para tratar tus datos (Ley 29733).'; end if;

  select id into c from public.consultorios where slug = coalesce(m->>'consultorio', 'bio-salud-oral') and not es_demo;
  if c is null then raise exception 'No encontramos el consultorio'; end if;

  select * into p from public.pacientes pa where pa.consultorio_id = c and pa.dni = v_dni limit 1;
  if found then
    if exists (select 1 from public.cuentas_paciente where paciente_id = p.id) then
      raise exception 'Ese DNI ya tiene una cuenta. Si es tuyo, comunícate con el consultorio.';
    end if;
    -- Seguridad: el DNI no es secreto. Si la ficha ya tiene celular, debe coincidir para unirla.
    if p.celular <> '' and p.celular <> v_cel then
      raise exception 'Tus datos no coinciden con tu ficha del consultorio. Comunícate con el consultorio para vincularla.';
    end if;
    update public.pacientes set email = u.email, celular = case when celular = '' then v_cel else celular end,
      consentimiento_datos = true, consentimiento_at = coalesce(consentimiento_at, now())
    where id = p.id;
    pid := p.id;
  else
    insert into public.pacientes (consultorio_id, nombres, apellidos, dni, celular, email, consentimiento_datos, consentimiento_at)
    values (c, v_nombres, v_apellidos, v_dni, v_cel, u.email, true, now()) returning id into pid;
    es_nuevo := true;
  end if;
  insert into public.cuentas_paciente (user_id, paciente_id, consultorio_id) values (uid, pid, c);
  return jsonb_build_object('paciente_id', pid, 'nuevo', es_nuevo);
end $$;

create or replace function public.paciente_resumen() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  pid uuid := private.mi_paciente();
  p record;
  co record;
  hoy_lima date := (now() at time zone 'America/Lima')::date;
begin
  if pid is null then return null; end if;
  select * into p from public.pacientes where id = pid;
  select nombre, direccion, ciudad, whatsapp, horario into co from public.consultorios where id = p.consultorio_id;
  return jsonb_build_object(
    'paciente', jsonb_build_object('nombres', p.nombres, 'apellidos', p.apellidos, 'dni', p.dni, 'celular', p.celular, 'email', p.email,
      'bloqueado', p.bloqueado, 'alergias', p.alergias, 'antecedentes', p.antecedentes),
    'consultorio', jsonb_build_object('nombre', co.nombre, 'direccion', co.direccion, 'ciudad', co.ciudad, 'whatsapp', co.whatsapp, 'horario', co.horario),
    'citas', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'inicio', inicio, 'duracion_min', duracion_min, 'motivo', motivo,
        'estado', estado, 'respuesta', respuesta, 'origen', origen) order by inicio desc) from public.citas where paciente_id = pid), '[]'::jsonb),
    'hallazgos', coalesce((select jsonb_agg(jsonb_build_object('pieza', pieza, 'cara', cara, 'tipo', tipo, 'estado', estado))
        from public.odontograma_hallazgos where paciente_id = pid), '[]'::jsonb),
    'pasos', coalesce((select jsonb_agg(jsonb_build_object('plan', pt.titulo, 'procedimiento', ps.procedimiento, 'piezas', ps.piezas, 'estado', ps.estado)
        order by pt.created_at, ps.orden) from public.planes_tratamiento pt join public.plan_pasos ps on ps.plan_id = pt.id where pt.paciente_id = pid), '[]'::jsonb),
    'cancelaciones_mes', (select count(*) from public.citas where paciente_id = pid and cancelada_por = 'paciente'
        and date_trunc('month', cancelada_at at time zone 'America/Lima') = date_trunc('month', hoy_lima::timestamp)));
end $$;

create or replace function public.paciente_horarios_libres(p_fecha date, p_excluir uuid default null) returns setof timestamptz
language plpgsql stable security definer set search_path = '' as $$
declare pid uuid := private.mi_paciente(); c uuid;
begin
  if pid is null then return; end if;
  select consultorio_id into c from public.pacientes where id = pid;
  return query select * from private.horarios_libres(c, p_fecha, 30, p_excluir);
end $$;

/** Devuelve el paciente de la sesión si puede pedir o cambiar citas (cuenta verificada y no bloqueada). */
create or replace function private.validar_paciente_activo() returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare v_id uuid; v_bloq boolean;
begin
  select p.id, p.bloqueado into v_id, v_bloq from public.pacientes p where p.id = private.mi_paciente();
  if v_id is null then raise exception 'Inicia sesión con una cuenta verificada para continuar.'; end if;
  if v_bloq then raise exception 'Tu cuenta no puede pedir ni cambiar citas por la web. Comunícate con el consultorio.'; end if;
  return v_id;
end $$;

create or replace function public.paciente_pedir_cita(p_inicio timestamptz, p_motivo text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_pid uuid; v_cons uuid; nueva uuid;
begin
  v_pid := private.validar_paciente_activo();
  select consultorio_id into v_cons from public.pacientes where id = v_pid;
  if p_motivo not in ('Evaluación', 'Limpieza', 'Curación/resina', 'Endodoncia', 'Extracción', 'Control', 'Ortodoncia', 'Urgencia') then
    raise exception 'Elige un motivo de la lista.';
  end if;
  -- Anti-abuso: una sola cita futura pendiente por paciente.
  if exists (select 1 from public.citas where paciente_id = v_pid and inicio > now() and estado in ('por_confirmar', 'confirmada')) then
    raise exception 'Ya tienes una cita pendiente. Puedes cambiarla o cancelarla en "Mis citas".';
  end if;
  if not exists (select 1 from private.horarios_libres(v_cons, (p_inicio at time zone 'America/Lima')::date, 30, null) t where t = p_inicio) then
    raise exception 'Ese horario ya no está disponible. Elige otro.';
  end if;
  insert into public.citas (consultorio_id, paciente_id, inicio, duracion_min, motivo, estado, origen)
  values (v_cons, v_pid, p_inicio, 30, p_motivo, 'por_confirmar', 'paciente') returning id into nueva;
  return nueva;
end $$;

create or replace function public.paciente_confirmar(p_cita uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.citas set estado = 'confirmada', respuesta = 'asistire', respuesta_at = now(), respuesta_via = 'portal'
  where id = p_cita and paciente_id = private.mi_paciente() and inicio > now() and estado in ('por_confirmar', 'confirmada');
  if not found then raise exception 'Esta cita ya no se puede confirmar.'; end if;
end $$;

create or replace function public.paciente_cancelar(p_cita uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare pid uuid := private.mi_paciente(); n int;
begin
  if pid is null then raise exception 'Inicia sesión para continuar.'; end if;
  -- Anti-abuso: máximo 2 cancelaciones por mes.
  select count(*) into n from public.citas where paciente_id = pid and cancelada_por = 'paciente'
    and date_trunc('month', cancelada_at at time zone 'America/Lima') = date_trunc('month', now() at time zone 'America/Lima');
  if n >= 2 then raise exception 'Ya cancelaste 2 citas este mes. Para cancelar otra, comunícate con el consultorio.'; end if;
  update public.citas set estado = 'cancelada', cancelada_por = 'paciente', cancelada_at = now(), respuesta = 'no_ire', respuesta_at = now(), respuesta_via = 'portal'
  where id = p_cita and paciente_id = pid and inicio > now() and estado in ('por_confirmar', 'confirmada');
  if not found then raise exception 'Esta cita ya no se puede cancelar.'; end if;
end $$;

create or replace function public.paciente_reprogramar(p_cita uuid, p_inicio timestamptz) returns void
language plpgsql security definer set search_path = '' as $$
declare v_pid uuid; v_cons uuid;
begin
  v_pid := private.validar_paciente_activo();
  select consultorio_id into v_cons from public.pacientes where id = v_pid;
  if not exists (select 1 from public.citas where id = p_cita and paciente_id = v_pid and inicio > now() and estado in ('por_confirmar', 'confirmada')) then
    raise exception 'Esta cita ya no se puede cambiar.';
  end if;
  if not exists (select 1 from private.horarios_libres(v_cons, (p_inicio at time zone 'America/Lima')::date, 30, p_cita) t where t = p_inicio) then
    raise exception 'Ese horario ya no está disponible. Elige otro.';
  end if;
  update public.citas set inicio = p_inicio, estado = 'por_confirmar', respuesta = null, respuesta_at = null
  where id = p_cita;
  delete from public.recordatorios where cita_id = p_cita and tipo in ('24h', 'manana'); -- se recordará el nuevo horario
end $$;

-- 8. Respuesta desde el correo o la notificación (token de un solo uso, sin sesión) --
create or replace function private.crear_token(p_cita uuid) returns uuid
language sql security definer set search_path = '' as $$
  insert into public.respuesta_tokens (cita_id, expira_at)
  select id, inicio from public.citas where id = p_cita
  returning token
$$;

create or replace function public.respuesta_cita(p_token uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare r record;
begin
  select t.usado_at, t.accion, t.expira_at, c.inicio, c.motivo, c.estado, pa.nombres, co.nombre as consultorio, co.direccion, co.ciudad
    into r
  from public.respuesta_tokens t join public.citas c on c.id = t.cita_id
  join public.pacientes pa on pa.id = c.paciente_id join public.consultorios co on co.id = c.consultorio_id
  where t.token = p_token;
  if not found then return null; end if;
  return jsonb_build_object('nombre', split_part(r.nombres, ' ', 1), 'inicio', r.inicio, 'motivo', r.motivo, 'estado', r.estado,
    'consultorio', r.consultorio, 'direccion', r.direccion, 'ciudad', r.ciudad,
    'usado', r.usado_at is not null, 'accion', r.accion, 'vencido', r.expira_at < now());
end $$;

create or replace function public.responder_cita(p_token uuid, p_accion text) returns void
language plpgsql security definer set search_path = '' as $$
declare t record;
begin
  if p_accion not in ('asistire', 'no_ire') then raise exception 'Respuesta no válida'; end if;
  select * into t from public.respuesta_tokens where token = p_token for update;
  if not found then raise exception 'Este enlace no es válido.'; end if;
  if t.usado_at is not null then raise exception 'Este enlace ya se usó. Si necesitas cambiar tu respuesta, comunícate con el consultorio.'; end if;
  if t.expira_at < now() then raise exception 'La cita ya pasó.'; end if;
  if p_accion = 'asistire' then
    update public.citas set estado = 'confirmada', respuesta = 'asistire', respuesta_at = now(), respuesta_via = 'recordatorio'
    where id = t.cita_id and estado in ('por_confirmar', 'confirmada');
  else
    update public.citas set estado = 'cancelada', cancelada_por = 'paciente', cancelada_at = now(), respuesta = 'no_ire', respuesta_at = now(), respuesta_via = 'recordatorio'
    where id = t.cita_id and estado in ('por_confirmar', 'confirmada');
  end if;
  if not found then raise exception 'Esta cita ya no admite cambios. Comunícate con el consultorio.'; end if;
  -- Un solo uso: se invalidan todos los enlaces de esa cita.
  update public.respuesta_tokens set usado_at = now(), accion = case when token = p_token then p_accion else accion end
  where cita_id = t.cita_id and usado_at is null;
end $$;

/** El personal genera un enlace de respuesta para enviarlo por WhatsApp (opción secundaria). */
create or replace function public.token_respuesta_manual(p_cita uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare c record; tok uuid;
begin
  select id, consultorio_id into c from public.citas where id = p_cita and consultorio_id = private.mi_consultorio();
  if not found then raise exception 'Cita no encontrada'; end if;
  tok := private.crear_token(p_cita);
  insert into public.recordatorios (consultorio_id, cita_id, tipo, canal, estado, detalle)
  values (c.consultorio_id, p_cita, 'manual', 'whatsapp', 'enviado', 'Enviado a mano por el consultorio')
  on conflict (cita_id, tipo, canal) do update set created_at = now();
  return tok;
end $$;

-- 9. Recordatorios automáticos (los llama la Edge Function con la clave de servicio) --
create or replace function public.preparar_recordatorios() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  ahora_lima timestamp := now() at time zone 'America/Lima';
  res jsonb := '[]'::jsonb;
  r record;
begin
  for r in
    select c.id, c.inicio, c.motivo, c.estado, c.respuesta, c.consultorio_id, pa.id as paciente_id, pa.nombres, pa.email,
           co.nombre as consultorio, co.direccion, co.ciudad, co.whatsapp,
           case
             when c.inicio between now() + interval '23 hours' and now() + interval '25 hours'
                  and not exists (select 1 from public.recordatorios x where x.cita_id = c.id and x.tipo = '24h') then '24h'
             when (c.inicio at time zone 'America/Lima')::date = ahora_lima::date and ahora_lima::time >= time '07:00'
                  and c.inicio > now() + interval '1 hour'
                  and not exists (select 1 from public.recordatorios x where x.cita_id = c.id and x.tipo = 'manana') then 'manana'
           end as tipo
    from public.citas c
    join public.pacientes pa on pa.id = c.paciente_id
    join public.consultorios co on co.id = c.consultorio_id
    where not co.es_demo and c.estado in ('por_confirmar', 'confirmada') and c.inicio > now()
      and c.inicio < now() + interval '26 hours'
  loop
    continue when r.tipo is null;
    res := res || jsonb_build_object(
      'cita_id', r.id, 'tipo', r.tipo, 'token', private.crear_token(r.id), 'inicio', r.inicio, 'motivo', r.motivo,
      'respuesta', r.respuesta, 'nombre', split_part(r.nombres, ' ', 1), 'email', r.email, 'consultorio_id', r.consultorio_id,
      'consultorio', jsonb_build_object('nombre', r.consultorio, 'direccion', r.direccion, 'ciudad', r.ciudad, 'whatsapp', r.whatsapp),
      'push', coalesce((select jsonb_agg(jsonb_build_object('endpoint', s.endpoint, 'p256dh', s.p256dh, 'auth', s.auth))
                        from public.push_suscripciones s where s.paciente_id = r.paciente_id), '[]'::jsonb));
  end loop;
  return res;
end $$;

create or replace function public.registrar_recordatorio(p_cita uuid, p_consultorio uuid, p_tipo text, p_canal text, p_estado text, p_detalle text default '')
returns void language sql security definer set search_path = '' as $$
  insert into public.recordatorios (consultorio_id, cita_id, tipo, canal, estado, detalle)
  values (p_consultorio, p_cita, p_tipo, p_canal, p_estado, coalesce(p_detalle, ''))
  on conflict (cita_id, tipo, canal) do update set estado = excluded.estado, detalle = excluded.detalle, created_at = now()
$$;

create or replace function public.quitar_suscripcion_push(p_endpoint text) returns void
language sql security definer set search_path = '' as $$
  delete from public.push_suscripciones where endpoint = p_endpoint
$$;

-- 10. Permisos ------------------------------------------------------------------------
revoke all on function private.mi_paciente() from public, anon;
grant execute on function private.mi_paciente() to authenticated;
revoke all on function public.paciente_vincular() from public, anon;
revoke all on function public.paciente_resumen() from public, anon;
revoke all on function public.paciente_horarios_libres(date, uuid) from public, anon;
revoke all on function public.paciente_pedir_cita(timestamptz, text) from public, anon;
revoke all on function public.paciente_confirmar(uuid) from public, anon;
revoke all on function public.paciente_cancelar(uuid) from public, anon;
revoke all on function public.paciente_reprogramar(uuid, timestamptz) from public, anon;
revoke all on function public.token_respuesta_manual(uuid) from public, anon;
grant execute on function public.paciente_vincular() to authenticated;
grant execute on function public.paciente_resumen() to authenticated;
grant execute on function public.paciente_horarios_libres(date, uuid) to authenticated;
grant execute on function public.paciente_pedir_cita(timestamptz, text) to authenticated;
grant execute on function public.paciente_confirmar(uuid) to authenticated;
grant execute on function public.paciente_cancelar(uuid) to authenticated;
grant execute on function public.paciente_reprogramar(uuid, timestamptz) to authenticated;
grant execute on function public.token_respuesta_manual(uuid) to authenticated;
revoke all on function public.respuesta_cita(uuid) from public;
revoke all on function public.responder_cita(uuid, text) from public;
grant execute on function public.respuesta_cita(uuid) to anon, authenticated;
grant execute on function public.responder_cita(uuid, text) to anon, authenticated;
revoke all on function public.preparar_recordatorios() from public, anon, authenticated;
revoke all on function public.registrar_recordatorio(uuid, uuid, text, text, text, text) from public, anon, authenticated;
revoke all on function public.quitar_suscripcion_push(text) from public, anon, authenticated;
grant execute on function public.preparar_recordatorios() to service_role;
grant execute on function public.registrar_recordatorio(uuid, uuid, text, text, text, text) to service_role;
grant execute on function public.quitar_suscripcion_push(text) to service_role;
revoke all on function private.crear_token(uuid) from public, anon, authenticated;
revoke all on function private.validar_paciente_activo() from public, anon;
grant execute on function private.validar_paciente_activo() to authenticated;

-- 11. Demo: estados de recordatorio de ejemplo (nunca se envían correos en la demo) ---
create or replace function private.sembrar_recordatorios_demo(c uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare r record; i int := 0;
begin
  for r in select id from public.citas where consultorio_id = c and estado in ('por_confirmar', 'confirmada')
           and (inicio at time zone 'America/Lima')::date = (now() at time zone 'America/Lima')::date + 1 order by inicio loop
    i := i + 1;
    insert into public.recordatorios (consultorio_id, cita_id, tipo, canal, estado, detalle, created_at)
    values (c, r.id, '24h', 'correo', 'enviado', 'Ejemplo de la demo', now() - interval '2 hours');
    if i % 2 = 0 then insert into public.recordatorios (consultorio_id, cita_id, tipo, canal, estado, detalle, created_at)
      values (c, r.id, '24h', 'push', 'enviado', 'Ejemplo de la demo', now() - interval '2 hours'); end if;
    if i % 3 = 1 then update public.citas set estado = 'confirmada', respuesta = 'asistire', respuesta_at = now() - interval '1 hour', respuesta_via = 'recordatorio' where id = r.id;
    elsif i % 3 = 2 then update public.citas set origen = 'paciente' where id = r.id;
    end if;
  end loop;
end $$;
revoke all on function private.sembrar_recordatorios_demo(uuid) from public, anon, authenticated;

do $$
declare def text;
begin
  select pg_get_functiondef('public.crear_consultorio_demo()'::regprocedure) into def;
  def := replace(def, 'perform private.sembrar_demo(c);', 'perform private.sembrar_demo(c); perform private.sembrar_recordatorios_demo(c);');
  execute def;
  select pg_get_functiondef('public.restablecer_demo()'::regprocedure) into def;
  def := replace(def, 'perform private.sembrar_demo(c);', 'perform private.sembrar_demo(c); perform private.sembrar_recordatorios_demo(c);');
  execute def;
end $$;
