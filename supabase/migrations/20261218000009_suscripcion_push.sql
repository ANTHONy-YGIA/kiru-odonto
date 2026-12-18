-- La suscripción push la guarda el servidor con el paciente de la sesión (el navegador no elige paciente_id).
create or replace function public.guardar_suscripcion_push(p_endpoint text, p_p256dh text, p_auth text) returns void
language plpgsql security definer set search_path = '' as $$
declare pid uuid := private.mi_paciente();
begin
  if pid is null then raise exception 'Inicia sesión con una cuenta verificada.'; end if;
  insert into public.push_suscripciones (user_id, paciente_id, endpoint, p256dh, auth)
  values (auth.uid(), pid, p_endpoint, p_p256dh, p_auth)
  on conflict (endpoint) do update set user_id = excluded.user_id, paciente_id = excluded.paciente_id, p256dh = excluded.p256dh, auth = excluded.auth;
end $$;
revoke all on function public.guardar_suscripcion_push(text, text, text) from public, anon;
grant execute on function public.guardar_suscripcion_push(text, text, text) to authenticated;
