-- Etapa 2: evaluación con usuarios reales (/evaluacion).
-- Respuestas anónimas: sin nombre, correo ni id de usuario. Cualquiera puede INSERTAR (también sin sesión);
-- solo el doctor de un consultorio real puede LEER. Nadie puede editar ni borrar desde la app.

create table public.evaluaciones (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  version smallint not null default 1,
  consentimiento boolean not null check (consentimiento),
  edad_rango text not null check (edad_rango in ('18-24', '25-34', '35-44', '45-59', '60+')),
  perfil text not null check (perfil in ('estudiante', 'paciente', 'salud', 'otro')),
  uso_celular text not null check (uso_celular in ('varias_horas', 'diario', 'semanal', 'casi_nunca')),
  -- Tareas: completó (si | dificultad | no) y SEQ 1–7 ("muy difícil" → "muy fácil").
  t1_completo text not null check (t1_completo in ('si', 'dificultad', 'no')),
  t1_seq smallint not null check (t1_seq between 1 and 7),
  t2_completo text not null check (t2_completo in ('si', 'dificultad', 'no')),
  t2_seq smallint not null check (t2_seq between 1 and 7),
  t3_completo text not null check (t3_completo in ('si', 'dificultad', 'no')),
  t3_seq smallint not null check (t3_seq between 1 and 7),
  t4_completo text not null check (t4_completo in ('si', 'dificultad', 'no')),
  t4_seq smallint not null check (t4_seq between 1 and 7),
  -- SUS: 10 ítems, 1–5, en el orden estándar (impares positivos, pares negativos).
  sus smallint[] not null check (cardinality(sus) = 10 and array_position(sus, null) is null and 1 <= all (sus) and 5 >= all (sus)),
  -- UEQ-S: 8 pares, 1–7 (izquierda = término negativo). Ítems 1–4 pragmáticos, 5–8 hedónicos.
  ueq smallint[] not null check (cardinality(ueq) = 8 and array_position(ueq, null) is null and 1 <= all (ueq) and 7 >= all (ueq)),
  gusto text not null default '' check (char_length(gusto) <= 1500),
  confusion text not null default '' check (char_length(confusion) <= 1500),
  mejora text not null default '' check (char_length(mejora) <= 1500),
  dispositivo text not null check (dispositivo in ('movil', 'escritorio')),
  duracion_seg integer check (duracion_seg between 0 and 86400)
);

comment on table public.evaluaciones is 'Evaluación SUS + UEQ-S + tareas (SEQ) con usuarios reales. Anónima.';

alter table public.evaluaciones enable row level security;

-- Insert anónimo permitido SOLO en esta tabla; los checks validan cada valor.
revoke all on public.evaluaciones from anon, authenticated;
grant insert on public.evaluaciones to anon, authenticated;
grant select on public.evaluaciones to authenticated;

create policy evaluaciones_insertar on public.evaluaciones
  for insert to anon, authenticated with check (consentimiento);

-- Lectura: solo un doctor de un consultorio real (no las sesiones de la demo).
create or replace function private.es_doctor_real() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.perfiles p join public.consultorios c on c.id = p.consultorio_id
    where p.id = (select auth.uid()) and p.rol = 'doctor' and not c.es_demo
  )
$$;
revoke all on function private.es_doctor_real() from public;
grant execute on function private.es_doctor_real() to authenticated;

create policy evaluaciones_leer_doctor on public.evaluaciones
  for select to authenticated using ((select private.es_doctor_real()));

-- Freno contra envíos masivos: como máximo 30 respuestas por minuto en total.
create or replace function private.evaluaciones_limite() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.evaluaciones where created_at > now() - interval '1 minute') >= 30 then
    raise exception 'Hay muchas respuestas en este momento. Intenta de nuevo en un minuto.';
  end if;
  return new;
end $$;

create trigger evaluaciones_limite before insert on public.evaluaciones
  for each row execute function private.evaluaciones_limite();
