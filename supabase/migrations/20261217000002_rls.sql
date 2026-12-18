-- Row Level Security: cada usuario solo ve los datos de su consultorio.
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create or replace function private.mi_consultorio() returns uuid
language sql stable security definer set search_path = '' as $$
  select consultorio_id from public.perfiles where id = (select auth.uid())
$$;
revoke all on function private.mi_consultorio() from public, anon;
grant execute on function private.mi_consultorio() to authenticated;

alter table public.consultorios enable row level security;
alter table public.perfiles enable row level security;

create policy "ver mi consultorio" on public.consultorios
  for select to authenticated using (id = (select private.mi_consultorio()));
create policy "editar mi consultorio" on public.consultorios
  for update to authenticated using (id = (select private.mi_consultorio()))
  with check (id = (select private.mi_consultorio()));

create policy "ver perfiles de mi consultorio" on public.perfiles
  for select to authenticated using (consultorio_id = (select private.mi_consultorio()));
create policy "editar mi perfil" on public.perfiles
  for update to authenticated using (id = (select auth.uid()))
  with check (consultorio_id = (select private.mi_consultorio()));

do $$
declare t text;
begin
  foreach t in array array['pacientes','citas','odontograma_hallazgos','evoluciones',
                           'planes_tratamiento','plan_pasos','lista_espera'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format($p$create policy "consultorio select" on public.%I for select to authenticated
                     using (consultorio_id = (select private.mi_consultorio()))$p$, t);
    execute format($p$create policy "consultorio insert" on public.%I for insert to authenticated
                     with check (consultorio_id = (select private.mi_consultorio()))$p$, t);
    execute format($p$create policy "consultorio update" on public.%I for update to authenticated
                     using (consultorio_id = (select private.mi_consultorio()))
                     with check (consultorio_id = (select private.mi_consultorio()))$p$, t);
    execute format($p$create policy "consultorio delete" on public.%I for delete to authenticated
                     using (consultorio_id = (select private.mi_consultorio()))$p$, t);
  end loop;
end $$;

-- Realtime: la agenda escucha cambios de citas (RLS aplica a cada suscriptor).
alter publication supabase_realtime add table public.citas;
