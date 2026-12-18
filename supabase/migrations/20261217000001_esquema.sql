-- KiruOdonto: esquema multi-consultorio
create extension if not exists btree_gist with schema extensions;

create type public.rol_usuario as enum ('doctor', 'asistente');
create type public.estado_cita as enum ('por_confirmar', 'confirmada', 'atendida', 'cancelada', 'no_asistio');
create type public.estado_paso as enum ('pendiente', 'en_curso', 'hecho');
create type public.estado_hallazgo as enum ('por_tratar', 'realizado');

create or replace function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- Consultorios ---------------------------------------------------------------
create table public.consultorios (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  ciudad text not null default '',
  direccion text not null default '',
  whatsapp text not null default '',          -- solo dígitos, con 51
  horario jsonb not null default '{"dias":[1,2,3,4,5,6],"bloques":[["09:00","13:00"],["15:00","19:00"]],"slot":30}',
  es_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Perfiles (1:1 con auth.users) ----------------------------------------------
create table public.perfiles (
  id uuid primary key references auth.users (id) on delete cascade,
  consultorio_id uuid not null references public.consultorios (id) on delete cascade,
  nombre text not null,
  rol public.rol_usuario not null default 'doctor',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.perfiles (consultorio_id);

-- Pacientes ------------------------------------------------------------------
create table public.pacientes (
  id uuid primary key default gen_random_uuid(),
  consultorio_id uuid not null references public.consultorios (id) on delete cascade,
  nombres text not null,
  apellidos text not null,
  dni text not null check (dni ~ '^[0-9]{8}$'),
  celular text not null default '' check (celular = '' or celular ~ '^9[0-9]{8}$'),
  fecha_nacimiento date,
  alergias text[] not null default '{}',
  antecedentes text[] not null default '{}',
  ultimo_control date,
  recall_contactado_at timestamptz,
  codigo_acceso text not null default lpad((floor(random() * 10000))::int::text, 4, '0'),
  consentimiento_datos boolean not null default false,
  consentimiento_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (consultorio_id, dni)
);
create index on public.pacientes (consultorio_id);
create index on public.pacientes (dni);

-- Citas ----------------------------------------------------------------------
create table public.citas (
  id uuid primary key default gen_random_uuid(),
  consultorio_id uuid not null references public.consultorios (id) on delete cascade,
  paciente_id uuid not null references public.pacientes (id) on delete cascade,
  inicio timestamptz not null,
  duracion_min int not null default 30 check (duracion_min in (30, 45, 60)),
  fin timestamptz not null,                   -- calculado por trigger (inicio + duración)
  motivo text not null,
  estado public.estado_cita not null default 'por_confirmar',
  nota text not null default '',
  token uuid not null unique default gen_random_uuid(),
  recordatorio_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Prevención de errores: imposible guardar dos citas activas que se crucen.
  constraint citas_sin_cruce exclude using gist (
    consultorio_id with =,
    tstzrange(inicio, fin, '[)') with &&
  ) where (estado <> 'cancelada')
);
create index on public.citas (consultorio_id, inicio);

create or replace function public.citas_calcular_fin() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.fin := new.inicio + make_interval(mins => new.duracion_min);
  return new;
end $$;
create trigger citas_fin before insert or update of inicio, duracion_min on public.citas
  for each row execute function public.citas_calcular_fin();
create index on public.citas (paciente_id);

-- Odontograma ----------------------------------------------------------------
create table public.odontograma_hallazgos (
  id uuid primary key default gen_random_uuid(),
  consultorio_id uuid not null references public.consultorios (id) on delete cascade,
  paciente_id uuid not null references public.pacientes (id) on delete cascade,
  pieza int not null check (pieza between 11 and 48),
  cara text check (cara in ('vestibular', 'lingual', 'mesial', 'distal', 'oclusal')),
  tipo text not null check (tipo in ('caries', 'restauracion', 'ausente', 'extraccion', 'corona', 'endodoncia', 'sellante')),
  estado public.estado_hallazgo not null default 'por_tratar',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.odontograma_hallazgos (paciente_id);
create index on public.odontograma_hallazgos (consultorio_id);

-- Evoluciones ----------------------------------------------------------------
create table public.evoluciones (
  id uuid primary key default gen_random_uuid(),
  consultorio_id uuid not null references public.consultorios (id) on delete cascade,
  paciente_id uuid not null references public.pacientes (id) on delete cascade,
  fecha date not null default current_date,
  procedimiento text not null,
  piezas int[] not null default '{}',
  nota text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.evoluciones (paciente_id);
create index on public.evoluciones (consultorio_id);

-- Planes de tratamiento ------------------------------------------------------
create table public.planes_tratamiento (
  id uuid primary key default gen_random_uuid(),
  consultorio_id uuid not null references public.consultorios (id) on delete cascade,
  paciente_id uuid not null references public.pacientes (id) on delete cascade,
  titulo text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.planes_tratamiento (paciente_id);
create index on public.planes_tratamiento (consultorio_id);

create table public.plan_pasos (
  id uuid primary key default gen_random_uuid(),
  consultorio_id uuid not null references public.consultorios (id) on delete cascade,
  plan_id uuid not null references public.planes_tratamiento (id) on delete cascade,
  orden int not null default 1,
  procedimiento text not null,
  piezas int[] not null default '{}',
  sesion_estimada int not null default 1,
  estado public.estado_paso not null default 'pendiente',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.plan_pasos (plan_id);
create index on public.plan_pasos (consultorio_id);

-- Lista de espera ------------------------------------------------------------
create table public.lista_espera (
  id uuid primary key default gen_random_uuid(),
  consultorio_id uuid not null references public.consultorios (id) on delete cascade,
  paciente_id uuid not null references public.pacientes (id) on delete cascade,
  motivo text not null default 'Evaluación',
  preferencia text not null default '',
  avisado_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.lista_espera (consultorio_id);
create index on public.lista_espera (paciente_id);

-- Triggers updated_at --------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['consultorios','perfiles','pacientes','citas','odontograma_hallazgos',
                           'evoluciones','planes_tratamiento','plan_pasos','lista_espera'] loop
    execute format('create trigger %I_updated before update on public.%I for each row execute function public.set_updated_at()', t, t);
  end loop;
end $$;
