// Edge Function: recordatorios automáticos (la llama pg_cron cada 15 minutos).
// 24 h antes y la mañana de la cita envía un correo (SMTP de Brevo) y un Web Push con
// "Asistiré" / "No podré ir". Cada botón lleva un token de un solo uso; no hace falta iniciar sesión.
// Secrets de la función (los configura el consultorio): BREVO_SMTP_USER, BREVO_SMTP_KEY, REMITENTE.
// Opcionales: BREVO_SMTP_HOST (smtp-relay.brevo.com), BREVO_SMTP_PORT (465), SITIO_URL.
// Las claves VAPID y el secreto del cron se leen de Supabase Vault (config_recordatorios).
import { createClient } from 'npm:@supabase/supabase-js@2'
import nodemailer from 'npm:nodemailer@6.9.16'
import webpush from 'npm:web-push@3.6.7'

const SITIO = (Deno.env.get('SITIO_URL') ?? 'https://kiru-odonto.netlify.app').replace(/\/$/, '')

interface Item {
  cita_id: string; tipo: '24h' | 'manana'; token: string; inicio: string; motivo: string; respuesta: string | null
  nombre: string; email: string; consultorio_id: string
  consultorio: { nombre: string; direccion: string; ciudad: string; whatsapp: string }
  push: { endpoint: string; p256dh: string; auth: string }[]
}

const fecha = (iso: string) => new Intl.DateTimeFormat('es-PE', { timeZone: 'America/Lima', weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(iso))
const hora = (iso: string) => new Intl.DateTimeFormat('es-PE', { timeZone: 'America/Lima', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(iso))
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!))

function correo(it: Item) {
  const cuando = it.tipo === '24h' ? 'mañana' : 'hoy'
  const si = `${SITIO}/#/respuesta/${it.token}?r=si`
  const no = `${SITIO}/#/respuesta/${it.token}?r=no`
  const lugar = [it.consultorio.direccion, it.consultorio.ciudad].filter(Boolean).join(', ')
  const asunto = `Recordatorio: tu cita ${cuando} a las ${hora(it.inicio)} en ${it.consultorio.nombre}`
  const texto = `Hola ${it.nombre}:\n\nTe recordamos tu cita de ${it.motivo.toLowerCase()} el ${fecha(it.inicio)} a las ${hora(it.inicio)}.\n` +
    `Lugar: ${lugar}\n\n¿Asistirás?\nSí, asistiré: ${si}\nNo podré ir: ${no}\n\n${it.consultorio.nombre}`
  const html = `<!doctype html><html lang="es"><body style="margin:0;background:#f1f7f4;font-family:Arial,Helvetica,sans-serif;color:#0d2b26">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
  <table role="presentation" width="100%" style="max-width:520px;background:#ffffff;border-radius:20px" cellpadding="0" cellspacing="0">
    <tr><td style="padding:28px 28px 8px"><p style="margin:0;font-size:15px;color:#0c6b53;font-weight:bold">${esc(it.consultorio.nombre)}</p>
      <h1 style="margin:8px 0 0;font-size:24px;line-height:1.25">Hola ${esc(it.nombre)}, tu cita es ${cuando}</h1></td></tr>
    <tr><td style="padding:16px 28px">
      <p style="margin:0;font-size:28px;font-weight:bold;color:#0b4d3b">${esc(hora(it.inicio))}</p>
      <p style="margin:4px 0 0;font-size:16px;text-transform:capitalize">${esc(fecha(it.inicio))}</p>
      <p style="margin:8px 0 0;font-size:16px">${esc(it.motivo)} · ${esc(lugar)}</p></td></tr>
    <tr><td style="padding:8px 28px 4px"><p style="margin:0;font-size:16px;font-weight:bold">¿Asistirás?</p></td></tr>
    <tr><td style="padding:8px 28px 24px">
      <a href="${si}" style="display:inline-block;background:#0b4d3b;color:#ffffff;text-decoration:none;font-weight:bold;font-size:16px;padding:14px 24px;border-radius:999px;margin:0 8px 8px 0">Asistiré</a>
      <a href="${no}" style="display:inline-block;background:#ffffff;color:#b4232b;text-decoration:none;font-weight:bold;font-size:16px;padding:12px 22px;border-radius:999px;border:2px solid #f3b8bb;margin:0 0 8px">No podré ir</a>
      <p style="margin:12px 0 0;font-size:13px;color:#4f6b65">Cada botón funciona una sola vez. Si no puedes ir, el horario se libera para otra persona.</p></td></tr>
  </table>
  <p style="font-size:12px;color:#4f6b65;margin:16px 0 0">Recibes este correo porque tienes una cita en ${esc(it.consultorio.nombre)}. Sistema desarrollado por KiruOdonto.</p>
  </td></tr></table></body></html>`
  return { asunto, texto, html, si, no }
}

Deno.serve(async (req) => {
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } })
  const { data: cfg, error: errCfg } = await admin.rpc('config_recordatorios')
  if (errCfg || !cfg) return Response.json({ error: 'Sin configuración' }, { status: 500 })
  if (!cfg.cron_secret || req.headers.get('x-cron-secret') !== cfg.cron_secret) return Response.json({ error: 'No autorizado' }, { status: 401 })

  const { data: items, error } = await admin.rpc('preparar_recordatorios')
  if (error) return Response.json({ error: error.message }, { status: 500 })

  const user = Deno.env.get('BREVO_SMTP_USER'), pass = Deno.env.get('BREVO_SMTP_KEY'), remitente = Deno.env.get('REMITENTE')
  const smtp = user && pass && remitente ? nodemailer.createTransport({
    host: Deno.env.get('BREVO_SMTP_HOST') ?? 'smtp-relay.brevo.com',
    port: Number(Deno.env.get('BREVO_SMTP_PORT') ?? 465),
    secure: Number(Deno.env.get('BREVO_SMTP_PORT') ?? 465) === 465,
    auth: { user, pass },
  }) : null
  const pushListo = !!(cfg.vapid_public && cfg.vapid_private)
  if (pushListo) webpush.setVapidDetails(SITIO, cfg.vapid_public, cfg.vapid_private)

  const resumen = { procesadas: 0, correos: 0, push: 0, omitidos: 0, errores: 0 }
  const registrar = (it: Item, canal: string, estado: string, detalle = '') =>
    admin.rpc('registrar_recordatorio', { p_cita: it.cita_id, p_consultorio: it.consultorio_id, p_tipo: it.tipo, p_canal: canal, p_estado: estado, p_detalle: detalle })

  for (const it of (items ?? []) as Item[]) {
    resumen.procesadas++
    const m = correo(it)
    // Correo
    if (!it.email) { await registrar(it, 'correo', 'omitido', 'El paciente no tiene correo'); resumen.omitidos++ }
    else if (!smtp) { await registrar(it, 'correo', 'omitido', 'Correo no configurado (faltan los secrets de Brevo)'); resumen.omitidos++ }
    else {
      try {
        await smtp.sendMail({ from: remitente, to: it.email, subject: m.asunto, text: m.texto, html: m.html })
        await registrar(it, 'correo', 'enviado'); resumen.correos++
      } catch (e) { await registrar(it, 'correo', 'error', String(e).slice(0, 300)); resumen.errores++ }
    }
    // Web Push (solo quien instaló la app y aceptó notificaciones)
    if (it.push.length && pushListo) {
      const payload = JSON.stringify({
        title: `Tu cita es ${it.tipo === '24h' ? 'mañana' : 'hoy'} a las ${hora(it.inicio)}`,
        body: `${it.motivo} en ${it.consultorio.nombre}. ¿Asistirás?`,
        si: m.si, no: m.no, url: `${SITIO}/#/portal`,
      })
      let ok = 0, ultimoError = ''
      for (const s of it.push) {
        try { await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 6 * 3600 }); ok++ }
        catch (e) {
          const code = (e as { statusCode?: number }).statusCode
          if (code === 404 || code === 410) await admin.rpc('quitar_suscripcion_push', { p_endpoint: s.endpoint })
          ultimoError = String(e).slice(0, 300)
        }
      }
      await registrar(it, 'push', ok ? 'enviado' : 'error', ok ? `${ok} dispositivo(s)` : ultimoError)
      if (ok) resumen.push++; else resumen.errores++
    }
  }
  return Response.json(resumen)
})
