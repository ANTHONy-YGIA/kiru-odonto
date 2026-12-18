-- Datos de demostración (clonables por consultorio), alta de consultorio y portal del paciente.

-- Horarios libres de un día según el horario del consultorio ------------------
create or replace function private.horarios_libres(p_consultorio uuid, p_fecha date, p_dur int, p_excluir uuid default null)
returns setof timestamptz
language plpgsql stable security definer set search_path = '' as $$
declare
  h jsonb;
  b jsonb;
  t timestamptz;
  fin timestamptz;
  paso interval;
begin
  select horario into h from public.consultorios where id = p_consultorio;
  if h is null or not (h->'dias') @> to_jsonb(extract(isodow from p_fecha)::int) then
    return;
  end if;
  paso := make_interval(mins => coalesce((h->>'slot')::int, 30));
  for b in select * from jsonb_array_elements(h->'bloques') loop
    t := (p_fecha + (b->>0)::time) at time zone 'America/Lima';
    fin := (p_fecha + (b->>1)::time) at time zone 'America/Lima';
    while t + make_interval(mins => p_dur) <= fin loop
      if t > now() and not exists (
        select 1 from public.citas c
        where c.consultorio_id = p_consultorio and c.estado <> 'cancelada'
          and (p_excluir is null or c.id <> p_excluir)
          and tstzrange(c.inicio, c.inicio + make_interval(mins => c.duracion_min), '[)')
              && tstzrange(t, t + make_interval(mins => p_dur), '[)')
      ) then
        return next t;
      end if;
      t := t + paso;
    end loop;
  end loop;
end $$;

-- Seed ------------------------------------------------------------------------
create or replace function private.sembrar_demo(c uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  hoy date := (now() at time zone 'America/Lima')::date;
  nombres text[] := array['Rosa','Juan Carlos','María Elena','Luis Alberto','Carmen Rosa','Pedro Pablo','Ana Lucía',
    'Jorge Luis','Lucía Fernanda','Miguel Ángel','Sofía Valentina','Raúl Hernán','Elena Margarita','Diego Alonso',
    'Patricia Noemí','Fernando José','Gabriela Isabel','Hugo Martín','Silvia Roxana','Óscar Daniel','Natalia Andrea',
    'Walter Iván','Yeni Maribel','Edwin Rolando','Karina Lizbeth'];
  apellidos text[] := array['Quispe Mamani','Mamani Condori','Huanca Apaza','Condori Ccama','Apaza Ticona',
    'Choque Flores','Ticona Pari','Flores Quispe','Pari Huanca','Ccama Choque','Mamani Calla','Calla Coaquira',
    'Coaquira Machaca','Machaca Turpo','Turpo Ramos','Ramos Cutipa','Cutipa Velásquez','Velásquez Arpasi',
    'Arpasi Yupanqui','Yupanqui Cruz','Cruz Larico','Larico Chambi','Chambi Sucari','Sucari Mamani','Quispe Ccallo'];
  motivos text[] := array['Evaluación','Limpieza','Curación/resina','Endodoncia','Extracción','Control','Ortodoncia','Urgencia'];
  pids uuid[] := '{}';
  pid uuid;
  i int; d int; s int; p int;
  fecha date;
  ini timestamptz;
  dur int;
  est public.estado_cita;
  elegido boolean;
  sig boolean;
  plan uuid;
begin
  for i in 1..25 loop
    insert into public.pacientes (consultorio_id, nombres, apellidos, dni, celular, fecha_nacimiento,
      alergias, antecedentes, ultimo_control, consentimiento_datos, consentimiento_at)
    values (c, nombres[i], apellidos[i],
      (40100000 + i * 37129)::text,
      '9' || lpad((10000000 + i * 3571)::text, 8, '0'),
      (hoy - make_interval(years => 18 + (i * 7) % 50, days => i * 11))::date,
      case i when 2 then '{Penicilina}' when 5 then '{Lidocaína}' when 10 then '{Penicilina}'
             when 19 then '{Ibuprofeno}' else '{}' end::text[],
      case i when 3 then '{Hipertensión}' when 6 then '{"Diabetes tipo 2"}' when 10 then '{Hipertensión}'
             when 13 then '{"Diabetes tipo 2"}' when 24 then '{Hipertensión}' else '{}' end::text[],
      case when i between 20 and 24 then hoy - (200 + (i - 20) * 45) else hoy - (i * 9) end,
      true, now())
    returning id into pid;
    pids := pids || pid;
  end loop;

  -- Citas en los 14 días alrededor de hoy (pacientes 1–19; 20–24 quedan para recall)
  for d in -7..7 loop
    fecha := hoy + d;
    continue when extract(isodow from fecha) = 7;
    for s in 0..15 loop
      elegido := ((s * 7 + (d + 20) * 5) % 16) < (case when d = 0 then 8 else 6 end);
      continue when not elegido;
      sig := s % 8 <> 7 and ((((s + 1) * 7 + (d + 20) * 5) % 16) < (case when d = 0 then 8 else 6 end));
      dur := case when not sig and s % 8 <> 7 and (s + d) % 3 = 0 then 60 else 30 end;
      ini := (fecha + (case when s < 8 then time '09:00' + make_interval(mins => s * 30)
                            else time '15:00' + make_interval(mins => (s - 8) * 30) end)) at time zone 'America/Lima';
      p := 1 + ((d + 20) * 7 + s * 3) % 19;
      if d < 0 then
        est := case (p + s) % 10 when 0 then 'no_asistio' when 1 then 'cancelada' else 'atendida' end;
      elsif d = 0 then
        est := case when ini < now() then (case when s % 5 = 0 then 'no_asistio' else 'atendida' end)
                    when s % 2 = 0 then 'confirmada' else 'por_confirmar' end;
      elsif d = 1 then
        est := case when s % 4 = 0 then 'confirmada' else 'por_confirmar' end;
      else
        est := case when s % 3 = 0 then 'confirmada' else 'por_confirmar' end;
      end if;
      insert into public.citas (consultorio_id, paciente_id, inicio, duracion_min, motivo, estado)
      values (c, pids[p], ini, dur, motivos[1 + (s + d + 8) % 8], est);
    end loop;
  end loop;

  -- Odontogramas (rojo = por tratar, azul = realizado)
  insert into public.odontograma_hallazgos (consultorio_id, paciente_id, pieza, cara, tipo, estado) values
    (c, pids[1], 36, 'oclusal', 'caries', 'por_tratar'),
    (c, pids[1], 46, 'oclusal', 'restauracion', 'realizado'),
    (c, pids[1], 18, null, 'ausente', 'realizado'),
    (c, pids[2], 26, null, 'endodoncia', 'por_tratar'),
    (c, pids[2], 26, 'oclusal', 'caries', 'por_tratar'),
    (c, pids[2], 37, 'mesial', 'caries', 'por_tratar'),
    (c, pids[2], 11, null, 'corona', 'realizado'),
    (c, pids[3], 48, null, 'extraccion', 'por_tratar'),
    (c, pids[3], 38, null, 'ausente', 'realizado'),
    (c, pids[3], 16, 'oclusal', 'restauracion', 'realizado'),
    (c, pids[3], 16, 'distal', 'caries', 'por_tratar'),
    (c, pids[5], 21, 'vestibular', 'caries', 'por_tratar'),
    (c, pids[5], 22, 'mesial', 'restauracion', 'realizado'),
    (c, pids[5], 36, null, 'sellante', 'realizado'),
    (c, pids[5], 46, null, 'sellante', 'realizado'),
    (c, pids[6], 47, null, 'ausente', 'realizado'),
    (c, pids[6], 46, null, 'endodoncia', 'realizado'),
    (c, pids[6], 46, null, 'corona', 'por_tratar'),
    (c, pids[6], 15, 'oclusal', 'caries', 'por_tratar'),
    (c, pids[10], 17, null, 'extraccion', 'por_tratar'),
    (c, pids[10], 24, 'distal', 'caries', 'por_tratar'),
    (c, pids[10], 25, 'mesial', 'caries', 'por_tratar'),
    (c, pids[10], 31, null, 'ausente', 'realizado'),
    (c, pids[4], 14, 'oclusal', 'restauracion', 'realizado'),
    (c, pids[4], 44, 'vestibular', 'caries', 'por_tratar'),
    (c, pids[7], 16, null, 'sellante', 'realizado'),
    (c, pids[7], 26, null, 'sellante', 'realizado');

  -- Evolución
  insert into public.evoluciones (consultorio_id, paciente_id, fecha, procedimiento, piezas, nota) values
    (c, pids[1], hoy - 40, 'Evaluación', '{}', 'Primera consulta. Se detecta caries oclusal en 36. Se explica plan.'),
    (c, pids[1], hoy - 20, 'Curación/resina', '{46}', 'Resina oclusal en 46 sin complicaciones.'),
    (c, pids[2], hoy - 30, 'Evaluación', '{}', 'Dolor espontáneo en 26. Alergia a penicilina confirmada; indicar alternativa.'),
    (c, pids[2], hoy - 6, 'Endodoncia', '{26}', 'Apertura y conductometría en 26. Próxima sesión: obturación.'),
    (c, pids[3], hoy - 25, 'Limpieza', '{}', 'Profilaxis y destartraje. Presión arterial 135/85 antes de iniciar.'),
    (c, pids[5], hoy - 15, 'Curación/resina', '{22}', 'Resina mesial en 22. Se usó anestésico alternativo (alergia a lidocaína).'),
    (c, pids[6], hoy - 50, 'Endodoncia', '{46}', 'Endodoncia terminada en 46. Pendiente corona.'),
    (c, pids[6], hoy - 10, 'Control', '{46}', 'Sin dolor. Glucosa controlada según paciente.'),
    (c, pids[10], hoy - 12, 'Evaluación', '{17,24,25}', 'Indicada extracción de 17. Controlar presión antes del procedimiento.');

  -- Planes de tratamiento (sin precios)
  insert into public.planes_tratamiento (consultorio_id, paciente_id, titulo) values (c, pids[1], 'Rehabilitación posterior') returning id into plan;
  insert into public.plan_pasos (consultorio_id, plan_id, orden, procedimiento, piezas, sesion_estimada, estado) values
    (c, plan, 1, 'Resina oclusal', '{46}', 1, 'hecho'),
    (c, plan, 2, 'Resina oclusal', '{36}', 2, 'pendiente'),
    (c, plan, 3, 'Limpieza y control', '{}', 3, 'pendiente');
  insert into public.planes_tratamiento (consultorio_id, paciente_id, titulo) values (c, pids[2], 'Tratamiento de conducto 26') returning id into plan;
  insert into public.plan_pasos (consultorio_id, plan_id, orden, procedimiento, piezas, sesion_estimada, estado) values
    (c, plan, 1, 'Apertura y conductometría', '{26}', 1, 'hecho'),
    (c, plan, 2, 'Obturación de conductos', '{26}', 2, 'en_curso'),
    (c, plan, 3, 'Restauración definitiva', '{26}', 3, 'pendiente'),
    (c, plan, 4, 'Resina mesial', '{37}', 4, 'pendiente');
  insert into public.planes_tratamiento (consultorio_id, paciente_id, titulo) values (c, pids[3], 'Exodoncia y restauración') returning id into plan;
  insert into public.plan_pasos (consultorio_id, plan_id, orden, procedimiento, piezas, sesion_estimada, estado) values
    (c, plan, 1, 'Limpieza', '{}', 1, 'hecho'),
    (c, plan, 2, 'Extracción de tercera molar', '{48}', 2, 'pendiente'),
    (c, plan, 3, 'Resina distal', '{16}', 3, 'pendiente');
  insert into public.planes_tratamiento (consultorio_id, paciente_id, titulo) values (c, pids[6], 'Corona sobre 46') returning id into plan;
  insert into public.plan_pasos (consultorio_id, plan_id, orden, procedimiento, piezas, sesion_estimada, estado) values
    (c, plan, 1, 'Endodoncia', '{46}', 1, 'hecho'),
    (c, plan, 2, 'Tallado y toma de impresión', '{46}', 2, 'en_curso'),
    (c, plan, 3, 'Cementado de corona', '{46}', 3, 'pendiente'),
    (c, plan, 4, 'Resina oclusal', '{15}', 4, 'pendiente');
  insert into public.planes_tratamiento (consultorio_id, paciente_id, titulo) values (c, pids[10], 'Saneamiento básico') returning id into plan;
  insert into public.plan_pasos (consultorio_id, plan_id, orden, procedimiento, piezas, sesion_estimada, estado) values
    (c, plan, 1, 'Extracción', '{17}', 1, 'pendiente'),
    (c, plan, 2, 'Resinas', '{24,25}', 2, 'pendiente');

  -- Lista de espera
  insert into public.lista_espera (consultorio_id, paciente_id, motivo, preferencia, created_at) values
    (c, pids[1], 'Curación/resina', 'Tardes, cualquier día', now() - interval '3 days'),
    (c, pids[7], 'Limpieza', 'Mañanas', now() - interval '2 days'),
    (c, pids[15], 'Evaluación', 'Lo antes posible', now() - interval '1 day');
end $$;
revoke all on function private.sembrar_demo(uuid) from public, anon, authenticated;

-- Alta de consultorio --------------------------------------------------------
create or replace function public.crear_consultorio_demo() returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  c uuid;
begin
  if uid is null then raise exception 'Necesitas iniciar sesión'; end if;
  select consultorio_id into c from public.perfiles where id = uid;
  if c is not null then return c; end if;
  insert into public.consultorios (nombre, ciudad, direccion, whatsapp, es_demo)
  values ('Bio Salud-Oral', 'Juliaca, Puno', 'Jr. Ilave 315, Juliaca', '', true)
  returning id into c;
  insert into public.perfiles (id, consultorio_id, nombre, rol) values (uid, c, 'Dr. Javier', 'doctor');
  perform private.sembrar_demo(c);
  return c;
end $$;

create or replace function public.restablecer_demo() returns void
language plpgsql security definer set search_path = '' as $$
declare c uuid := private.mi_consultorio();
begin
  if c is null or not exists (select 1 from public.consultorios where id = c and es_demo) then
    raise exception 'Solo los consultorios de demostración se pueden restablecer';
  end if;
  delete from public.pacientes where consultorio_id = c;
  perform private.sembrar_demo(c);
end $$;

create or replace function public.registrar_consultorio(p_consultorio text, p_ciudad text, p_direccion text,
  p_whatsapp text, p_nombre text, p_rol public.rol_usuario default 'doctor') returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  c uuid;
begin
  if uid is null then raise exception 'Necesitas iniciar sesión'; end if;
  if coalesce((auth.jwt()->>'is_anonymous')::boolean, false) then
    raise exception 'La demo no puede registrar un consultorio real';
  end if;
  if exists (select 1 from public.perfiles where id = uid) then
    raise exception 'Tu cuenta ya pertenece a un consultorio';
  end if;
  insert into public.consultorios (nombre, ciudad, direccion, whatsapp)
  values (p_consultorio, p_ciudad, p_direccion, regexp_replace(p_whatsapp, '\D', '', 'g'))
  returning id into c;
  insert into public.perfiles (id, consultorio_id, nombre, rol) values (uid, c, p_nombre, p_rol);
  return c;
end $$;

revoke all on function public.crear_consultorio_demo() from public, anon;
revoke all on function public.restablecer_demo() from public, anon;
revoke all on function public.registrar_consultorio(text, text, text, text, text, public.rol_usuario) from public, anon;
grant execute on function public.crear_consultorio_demo() to authenticated;
grant execute on function public.restablecer_demo() to authenticated;
grant execute on function public.registrar_consultorio(text, text, text, text, text, public.rol_usuario) to authenticated;

-- Horarios libres para el consultorio (agenda) -------------------------------
create or replace function public.horarios_libres(p_fecha date, p_dur int, p_excluir uuid default null)
returns setof timestamptz
language sql stable security definer set search_path = '' as $$
  select * from private.horarios_libres(private.mi_consultorio(), p_fecha, p_dur, p_excluir)
$$;
revoke all on function public.horarios_libres(date, int, uuid) from public, anon;
grant execute on function public.horarios_libres(date, int, uuid) to authenticated;

-- Portal del paciente (sin cuenta, validado por token de la cita) -------------
create or replace function public.portal_cita(p_token uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  r record;
  pasos jsonb;
begin
  select ci.id, ci.inicio, ci.duracion_min, ci.motivo, ci.estado, ci.paciente_id, ci.consultorio_id,
         pa.nombres, co.nombre as consultorio, co.direccion, co.ciudad, co.whatsapp, co.es_demo
    into r
  from public.citas ci
  join public.pacientes pa on pa.id = ci.paciente_id
  join public.consultorios co on co.id = ci.consultorio_id
  where ci.token = p_token;
  if not found then return null; end if;

  select coalesce(jsonb_agg(jsonb_build_object('procedimiento', ps.procedimiento, 'piezas', ps.piezas,
           'estado', ps.estado) order by pt.created_at, ps.orden), '[]'::jsonb)
    into pasos
  from public.planes_tratamiento pt join public.plan_pasos ps on ps.plan_id = pt.id
  where pt.paciente_id = r.paciente_id;

  return jsonb_build_object(
    'cita', jsonb_build_object('inicio', r.inicio, 'duracion_min', r.duracion_min, 'motivo', r.motivo, 'estado', r.estado),
    'paciente', jsonb_build_object('nombres', r.nombres),
    'consultorio', jsonb_build_object('nombre', r.consultorio, 'direccion', r.direccion, 'ciudad', r.ciudad,
                                      'whatsapp', case when r.es_demo then '' else r.whatsapp end),
    'pasos', pasos);
end $$;

create or replace function public.portal_acceso(p_dni text, p_codigo text) returns uuid
language sql stable security definer set search_path = '' as $$
  select ci.token
  from public.pacientes pa join public.citas ci on ci.paciente_id = pa.id
  where pa.dni = p_dni and pa.codigo_acceso = p_codigo and ci.estado <> 'cancelada'
  order by (ci.inicio >= now()) desc,
           case when ci.inicio >= now() then ci.inicio end asc,
           ci.inicio desc,
           pa.created_at desc
  limit 1
$$;

create or replace function public.portal_confirmar(p_token uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.citas set estado = 'confirmada'
  where token = p_token and estado in ('por_confirmar', 'confirmada') and inicio > now();
  if not found then raise exception 'Esta cita ya no se puede confirmar. Comunícate con el consultorio.'; end if;
end $$;

create or replace function public.portal_horarios_libres(p_token uuid, p_fecha date) returns setof timestamptz
language plpgsql stable security definer set search_path = '' as $$
declare r record;
begin
  select id, consultorio_id, duracion_min into r from public.citas where token = p_token;
  if not found then return; end if;
  return query select * from private.horarios_libres(r.consultorio_id, p_fecha, r.duracion_min, r.id);
end $$;

create or replace function public.portal_reprogramar(p_token uuid, p_inicio timestamptz) returns void
language plpgsql security definer set search_path = '' as $$
declare r record;
begin
  select id, consultorio_id, duracion_min, estado into r from public.citas where token = p_token;
  if not found or r.estado not in ('por_confirmar', 'confirmada') then
    raise exception 'Esta cita ya no se puede cambiar. Comunícate con el consultorio.';
  end if;
  if not exists (select 1 from private.horarios_libres(r.consultorio_id,
                   (p_inicio at time zone 'America/Lima')::date, r.duracion_min, r.id) t where t = p_inicio) then
    raise exception 'Ese horario ya no está disponible. Elige otro.';
  end if;
  update public.citas
     set inicio = p_inicio, estado = 'confirmada',
         nota = trim(both from nota || ' Reprogramada por el paciente desde el portal.')
   where id = r.id;
end $$;

revoke all on function public.portal_cita(uuid) from public;
revoke all on function public.portal_acceso(text, text) from public;
revoke all on function public.portal_confirmar(uuid) from public;
revoke all on function public.portal_horarios_libres(uuid, date) from public;
revoke all on function public.portal_reprogramar(uuid, timestamptz) from public;
grant execute on function public.portal_cita(uuid) to anon, authenticated;
grant execute on function public.portal_acceso(text, text) to anon, authenticated;
grant execute on function public.portal_confirmar(uuid) to anon, authenticated;
grant execute on function public.portal_horarios_libres(uuid, date) to anon, authenticated;
grant execute on function public.portal_reprogramar(uuid, timestamptz) to anon, authenticated;
