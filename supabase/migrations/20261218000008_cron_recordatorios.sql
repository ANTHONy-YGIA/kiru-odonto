-- Recordatorios automáticos: configuración leída desde Vault y cron cada 15 minutos.
-- Los valores de los secretos NO están en el repositorio: se crearon con vault.create_secret
-- ('vapid_private_key', 'vapid_public_key', 'cron_secret'). Ver docs/configurar-correo.md.
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

/** Configuración privada para la Edge Function (solo service_role). */
create or replace function public.config_recordatorios() returns jsonb
language sql security definer set search_path = '' as $$
  select jsonb_build_object(
    'vapid_public', (select decrypted_secret from vault.decrypted_secrets where name = 'vapid_public_key'),
    'vapid_private', (select decrypted_secret from vault.decrypted_secrets where name = 'vapid_private_key'),
    'cron_secret', (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret'))
$$;
revoke all on function public.config_recordatorios() from public, anon, authenticated;
grant execute on function public.config_recordatorios() to service_role;

-- Cada 15 minutos llama a la Edge Function enviar-recordatorios con el secreto del cron.
select cron.schedule('enviar-recordatorios', '*/15 * * * *', $$
  select net.http_post(
    url := 'https://cximhhjurcbafanrjrdc.supabase.co/functions/v1/enviar-recordatorios',
    headers := jsonb_build_object('Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')),
    body := '{}'::jsonb,
    timeout_milliseconds := 30000)
$$);
