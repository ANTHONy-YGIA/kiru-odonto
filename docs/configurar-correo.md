# Configurar el correo (Brevo SMTP)

Un mismo SMTP de Brevo se usa para dos cosas:
1. **Recordatorios automáticos de citas**: los envía la Edge Function `enviar-recordatorios`, que pg_cron llama cada 15 minutos.
2. **Correos de verificación de cuenta**: los envía Supabase Auth cuando un paciente crea su cuenta.

Mientras no hagas estos pasos:
- Los recordatorios por correo aparecen en **Confirmaciones** como "no enviado: Correo no configurado". Las notificaciones push sí funcionan, porque no dependen del correo.
- El correo de verificación solo llega a los miembros del equipo del proyecto Supabase (el correo incluido en Supabase no envía a nadie más).

---

## 1. Crear la cuenta en Brevo y verificar el remitente
1. Crea una cuenta gratuita en https://www.brevo.com (el plan gratis permite 300 correos al día).
2. Ve a **Configuración → Remitentes, dominios e IP dedicadas → Remitentes → Añadir un remitente**.
   - Nombre: `Bio Salud-Oral`
   - Correo: el correo del consultorio (por ejemplo, `citas@tudominio.pe`).
   - Brevo te enviará un código para verificarlo.
3. **Recomendado**: en **Dominios**, autentica tu dominio (registros DKIM y DMARC que Brevo te muestra) para que los correos no lleguen a spam.
   - Si usas un remitente `@gmail.com`, los correos pueden caer en spam o ser rechazados: Gmail no permite que otro servidor envíe en su nombre.

## 2. Obtener las credenciales SMTP
1. En Brevo: **Configuración → SMTP y API → pestaña SMTP**.
2. Anota:
   - **Servidor SMTP**: `smtp-relay.brevo.com`
   - **Usuario (login)**: algo como `xxxxxx@smtp-brevo.com`
3. Pulsa **Generar una nueva clave SMTP**, ponle un nombre (`kiru-odonto`) y **copia la clave**: solo se muestra una vez.
   - Es una *clave SMTP*, distinta de la "clave API".

## 3. Secrets de la Edge Function (recordatorios)
En Supabase: **Project Settings → Edge Functions → Secrets** (o **Edge Functions → Secrets**). Agrega:

| Nombre | Valor |
|---|---|
| `BREVO_SMTP_USER` | el usuario SMTP del paso 2 (`xxxxxx@smtp-brevo.com`) |
| `BREVO_SMTP_KEY` | la clave SMTP del paso 2 |
| `REMITENTE` | `Bio Salud-Oral <citas@tudominio.pe>` (el remitente verificado del paso 1) |

Opcionales:
- `BREVO_SMTP_PORT`: `465` por defecto. Las Edge Functions bloquean los puertos 25 y 587; si 465 fallara, usa `2525`.
- `SITIO_URL`: `https://kiru-odonto.netlify.app` por defecto. Es la dirección que llevan los botones del correo.

No hace falta volver a desplegar la función: lee los secrets en cada ejecución.

## 4. SMTP para Supabase Auth (correos de verificación)
En Supabase: **Authentication → Emails → SMTP Settings → Enable Custom SMTP**:
- Sender email: el remitente verificado (`citas@tudominio.pe`)
- Sender name: `Bio Salud-Oral`
- Host: `smtp-relay.brevo.com`
- Port: `587` (Supabase Auth sí puede usar 587)
- Username: el usuario SMTP
- Password: la clave SMTP

Luego, en **Authentication → Rate Limits**, sube "Rate limit for sending emails" (por ejemplo, a 100 por hora).

## 5. Verificación de correo obligatoria y direcciones
1. **Authentication → Sign In / Providers → Email**: deja activado **Confirm email**. Así nadie entra sin verificar su correo; la base de datos además lo vuelve a comprobar antes de permitir pedir citas.
2. **Authentication → URL Configuration**:
   - Site URL: `https://kiru-odonto.netlify.app`
   - Redirect URLs: `https://kiru-odonto.netlify.app/**` y, para pruebas locales, `http://localhost:5173/**` y `http://localhost:4173/**`.
3. Plantilla en español (opcional, recomendado): **Authentication → Emails → Templates → Confirm signup**.
   - Asunto: `Confirma tu cuenta en Bio Salud-Oral`
   - Cuerpo:
     ```html
     <h2>Hola, ¡bienvenido a Bio Salud-Oral!</h2>
     <p>Toca el botón para verificar tu correo y empezar a pedir tus citas en línea.</p>
     <p><a href="{{ .ConfirmationURL }}" style="background:#0b4d3b;color:#fff;padding:12px 22px;border-radius:999px;text-decoration:none;font-weight:bold">Verificar mi correo</a></p>
     <p>Si no creaste esta cuenta, ignora este mensaje.</p>
     ```

## 6. Probar
1. **Verificación**: crea una cuenta de paciente en `https://kiru-odonto.netlify.app/#/registro` con un correo tuyo. Debe llegarte el correo de verificación; al abrirlo, vuelves al sitio con la cuenta verificada.
2. **Recordatorio**: con esa cuenta pide una cita para mañana.
   - El recordatorio sale solo cuando falten entre 23 y 25 horas (el cron corre cada 15 minutos), o la mañana de la cita desde las 7:00.
   - Para probarlo de inmediato, pide en **SQL Editor** el secreto del cron:
     ```sql
     select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret';
     ```
   - Y llama a la función (en PowerShell):
     ```powershell
     curl.exe -X POST https://cximhhjurcbafanrjrdc.supabase.co/functions/v1/enviar-recordatorios -H "x-cron-secret: EL_SECRETO"
     ```
   - Si la cita no está dentro de la ventana de 24 h, la respuesta será `{"procesadas":0,...}`.
3. En el panel, **Confirmaciones** debe mostrar "Correo (24 h antes): enviado HH:MM". Al tocar "Asistiré" en el correo, la cita pasa a **Confirmada** sola, sin recargar.

## Ver el historial y los errores
- Ejecuciones del cron, en el SQL Editor:
  ```sql
  select * from cron.job_run_details order by start_time desc limit 20;
  ```
- Errores de envío: en **Confirmaciones**, las etiquetas en rojo dicen "error al enviar"; el detalle está en la tabla `recordatorios` (columna `detalle`).
- Logs de la función: **Edge Functions → enviar-recordatorios → Logs**.
