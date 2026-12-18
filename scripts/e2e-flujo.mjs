// Prueba E2E del flujo real paciente ↔ consultorio (en local, contra Supabase).
// registro (cuenta verificada) → pedir cita → recordatorio automático → "Asistiré" → se ve en la agenda en tiempo real.
// Uso: node scripts/e2e-flujo.mjs [BASE]   Requiere .env y .env.test.local (cuentas temporales de prueba).
// El token del recordatorio no es legible por la app (RLS): el script espera el archivo indicado en TOKEN_FILE.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright'

const BASE = (process.argv[2] ?? 'http://localhost:4173').replace(/\/$/, '')
const leer = (f) => Object.fromEntries(readFileSync(f, 'utf8').split(/\r?\n/).filter((l) => l.includes('=') && !l.startsWith('#')).map((l) => l.split(/=(.*)/s).slice(0, 2)))
const env = { ...leer('.env'), ...leer('.env.test.local') }
const SUPA = env.VITE_SUPABASE_URL, KEY = env.VITE_SUPABASE_ANON_KEY
const SALIDA = 'docs/capturas/e2e'
const TOKEN_FILE = process.env.TOKEN_FILE ?? 'e2e-token.txt'
mkdirSync(SALIDA, { recursive: true })
const paso = (t) => console.log(`\n▶ ${t}`)

const browser = await chromium.launch({ channel: 'chrome' })
const opc = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'es-PE', timezoneId: 'America/Lima', reducedMotion: 'reduce' }
const ctxPac = await browser.newContext(opc)
const ctxDoc = await browser.newContext({ ...opc, viewport: { width: 1280, height: 900 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 })
const pac = await ctxPac.newPage()
const doc = await ctxDoc.newPage()
for (const p of [pac, doc]) p.on('pageerror', (e) => console.log('ERROR PÁGINA', String(e).slice(0, 200)))

// 1. Paciente: portada → "Pedir cita" → iniciar sesión → vuelve directo a elegir horario
paso('Paciente: portada → Pedir cita → iniciar sesión')
await pac.goto(`${BASE}/#/`)
await pac.getByRole('link', { name: 'Pedir cita' }).first().click()
await pac.waitForURL(/ingresar/)
await pac.getByLabel('Correo').fill(env.TEST_PACIENTE_EMAIL)
await pac.getByLabel('Contraseña', { exact: true }).fill(env.TEST_PACIENTE_PASSWORD)
await pac.getByRole('button', { name: 'Iniciar sesión' }).click()
await pac.waitForURL(/portal\/pedir/, { timeout: 20000 })
console.log('  ✓ volvió a', pac.url().replace(BASE, ''))

paso('Paciente: pedir cita (motivo + horario libre real)')
await pac.getByRole('button', { name: 'Limpieza' }).click()
await pac.getByRole('group', { name: /Hora/ }).getByRole('button').first().click()
await pac.getByRole('button', { name: /^Revisar/ }).click()
await pac.getByRole('dialog').getByRole('button', { name: 'Pedir esta cita' }).click()
await pac.getByText('¡Cita pedida!').waitFor({ timeout: 15000 })
await pac.screenshot({ path: `${SALIDA}/1-paciente-cita-pedida.png` })
console.log('  ✓ cita pedida, queda "Por confirmar"')

// 2. Doctor: inicia sesión y ve la cita nueva
paso('Doctor: iniciar sesión en el panel')
await doc.goto(`${BASE}/#/consultorio`)
await doc.getByLabel('Correo').fill(env.TEST_DOCTOR_EMAIL)
await doc.getByLabel('Contraseña', { exact: true }).fill(env.TEST_DOCTOR_PASSWORD)
await doc.getByRole('button', { name: 'Entrar' }).click()
await doc.waitForURL(/app\/hoy/, { timeout: 20000 })
const token = await doc.evaluate(() => JSON.parse(localStorage.getItem('kiru-auth') ?? '{}').access_token)
const h = { apikey: KEY, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }
const [cita] = await (await fetch(`${SUPA}/rest/v1/citas?select=id,inicio,estado&origen=eq.paciente&estado=eq.por_confirmar&order=created_at.desc&limit=1`, { headers: h })).json()
console.log('  ✓ el panel ve la cita del paciente:', cita.id, cita.inicio, cita.estado)

// 3. Para no esperar 24 h: se mueve la cita a dentro de 24 h (el doctor puede editar sus citas)
paso('Simular que faltan 24 h y ejecutar la Edge Function de recordatorios')
const en24 = new Date(Math.ceil((Date.now() + 24 * 3600e3) / 1800e3) * 1800e3).toISOString()
await fetch(`${SUPA}/rest/v1/citas?id=eq.${cita.id}`, { method: 'PATCH', headers: h, body: JSON.stringify({ inicio: en24 }) })
const r = await fetch(`${SUPA}/functions/v1/enviar-recordatorios`, { method: 'POST', headers: { 'x-cron-secret': env.CRON_SECRET } })
console.log('  ✓ enviar-recordatorios →', r.status, await r.text())
writeFileSync('e2e-cita.txt', cita.id)

// 4. Doctor abre Confirmaciones (mañana) y se queda mirando: NO se recarga en lo que sigue
await doc.goto(`${BASE}/#/app/confirmaciones`)
await doc.getByText('Paciente De Prueba').first().waitFor({ timeout: 15000 })
await doc.waitForTimeout(1000)
await doc.screenshot({ path: `${SALIDA}/2-doctor-recordatorio-enviado.png`, fullPage: true })
console.log('  ✓ Confirmaciones muestra el estado del recordatorio')

paso(`Esperando el token del recordatorio en ${TOKEN_FILE}…`)
for (let i = 0; i < 600 && !existsSync(TOKEN_FILE); i++) await new Promise((res) => setTimeout(res, 1000))
const tok = readFileSync(TOKEN_FILE, 'utf8').trim()

// 5. El paciente toca "Asistiré" en el correo (sin iniciar sesión: contexto nuevo)
paso('Paciente: abre el enlace del correo y responde "Asistiré"')
const ctxCorreo = await browser.newContext(opc)
const correo = await ctxCorreo.newPage()
await correo.goto(`${BASE}/#/respuesta/${tok}?r=si`)
await correo.getByRole('button', { name: 'Sí, asistiré' }).waitFor()
await correo.screenshot({ path: `${SALIDA}/3-correo-respuesta.png` })
await correo.getByRole('button', { name: 'Sí, asistiré' }).click()
await correo.getByText('¡Gracias! Te esperamos').waitFor({ timeout: 15000 })
await correo.screenshot({ path: `${SALIDA}/4-correo-gracias.png` })
console.log('  ✓ respuesta guardada')

// 6. El panel del doctor se actualiza solo (Realtime), sin recargar
paso('Doctor: la confirmación aparece sola en el panel')
await doc.getByText('Respondió "Asistiré"').waitFor({ timeout: 20000 })
await doc.screenshot({ path: `${SALIDA}/5-doctor-confirmada-en-vivo.png`, fullPage: true })
console.log('  ✓ Confirmaciones pasó a "Asistiré / Confirmada" en tiempo real')

// 7. El enlace es de un solo uso
await correo.goto(`${BASE}/#/respuesta/${tok}?r=no`)
await correo.reload() // como abrir el enlace otra vez desde el correo
await correo.getByText(/Ya respondiste a este recordatorio/).waitFor({ timeout: 15000 })
console.log('  ✓ el enlace ya no se puede reutilizar')

// 8. Agenda (vista semana) y portal del paciente reflejan la confirmación
await doc.goto(`${BASE}/#/app/agenda`)
await doc.getByRole('button', { name: 'Semana', exact: true }).click()
await doc.waitForTimeout(1200)
await doc.screenshot({ path: `${SALIDA}/6-doctor-agenda.png`, fullPage: true })
await pac.goto(`${BASE}/#/portal`)
await pac.getByText('Confirmada').first().waitFor({ timeout: 15000 })
await pac.screenshot({ path: `${SALIDA}/7-paciente-mis-citas.png` })
console.log('  ✓ el portal del paciente muestra la cita confirmada')

await browser.close()
console.log('\nFLUJO COMPLETO OK')
