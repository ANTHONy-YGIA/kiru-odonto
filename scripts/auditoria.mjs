// Auditoría de accesibilidad (axe, WCAG 2.2 A/AA) + capturas para el informe.
// Uso: node scripts/auditoria.mjs [URL_BASE]   (por defecto http://localhost:4173)
//
// Horario de atención simulado: el reloj del navegador se fija en HOY a las 10:40 (Lima) y las citas de hoy
// desde las 10:30 se marcan como confirmadas/por confirmar con la propia sesión demo (RLS: solo sus datos).
// Así "Hoy" muestra la tarjeta "Siguiente paciente" aunque las capturas se tomen de noche.
// Cada ejecución crea 2 consultorios demo anónimos en Supabase (uno por tamaño de pantalla).
import AxeBuilder from '@axe-core/playwright'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright'

const BASE = (process.argv[2] ?? 'http://localhost:4173').replace(/\/$/, '')
const SALIDA = 'docs/capturas'
mkdirSync(SALIDA, { recursive: true })
const leerEnv = (f) => Object.fromEntries(readFileSync(f, 'utf8').split(/\r?\n/).filter((l) => l.includes('=') && !l.startsWith('#')).map((l) => l.split(/=(.*)/s).slice(0, 2)))
const env = { ...leerEnv('.env'), ...leerEnv('.env.test.local') }
const SUPA = env.VITE_SUPABASE_URL
const KEY = env.VITE_SUPABASE_ANON_KEY

const hoyLima = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima' }).format(new Date()) // AAAA-MM-DD
const RELOJ = new Date(`${hoyLima}T10:40:00-05:00`)

const tamanos = {
  movil: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  escritorio: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
}

// Sesión del doctor de prueba (solo para preparar datos de ejemplo del paciente de prueba).
const auth = await (await fetch(`${SUPA}/auth/v1/token?grant_type=password`, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ email: env.TEST_DOCTOR_EMAIL, password: env.TEST_DOCTOR_PASSWORD }) })).json()
const hd = { apikey: KEY, Authorization: `Bearer ${auth.access_token}`, 'Content-Type': 'application/json' }
const docGet = async (ruta) => (await fetch(`${SUPA}/rest/v1/${ruta}`, { headers: hd })).json()
const docPatch = (ruta, cuerpo) => fetch(`${SUPA}/rest/v1/${ruta}`, { method: 'PATCH', headers: hd, body: JSON.stringify(cuerpo) })
const docPost = (ruta, cuerpo) => fetch(`${SUPA}/rest/v1/${ruta}`, { method: 'POST', headers: { ...hd, Prefer: 'return=representation' }, body: JSON.stringify(cuerpo) }).then((r) => r.json())
const docRpc = async (fn, args) => (await fetch(`${SUPA}/rest/v1/rpc/${fn}`, { method: 'POST', headers: hd, body: JSON.stringify(args) })).json()
const [pacPrueba] = await docGet('pacientes?select=id,consultorio_id&dni=eq.79999999')
const [citaPrueba] = await docGet(`citas?select=id&paciente_id=eq.${pacPrueba.id}&order=created_at.desc&limit=1`)
const prueba = { pacienteId: pacPrueba.id, citaId: citaPrueba.id }
if ((await docGet(`odontograma_hallazgos?select=id&paciente_id=eq.${pacPrueba.id}`)).length === 0) {
  const base = { consultorio_id: pacPrueba.consultorio_id, paciente_id: pacPrueba.id }
  await docPost('odontograma_hallazgos', [
    { ...base, pieza: 36, cara: 'oclusal', tipo: 'caries', estado: 'por_tratar' },
    { ...base, pieza: 46, cara: 'oclusal', tipo: 'restauracion', estado: 'realizado' },
    { ...base, pieza: 18, cara: null, tipo: 'ausente', estado: 'realizado' },
  ])
  const [plan] = await docPost('planes_tratamiento', { ...base, titulo: 'Plan de ejemplo' })
  await docPost('plan_pasos', [
    { consultorio_id: pacPrueba.consultorio_id, plan_id: plan.id, orden: 1, procedimiento: 'Limpieza', piezas: [], sesion_estimada: 1, estado: 'hecho' },
    { consultorio_id: pacPrueba.consultorio_id, plan_id: plan.id, orden: 2, procedimiento: 'Resina oclusal', piezas: [36], sesion_estimada: 2, estado: 'pendiente' },
  ])
}

const browser = await chromium.launch({ channel: 'chrome' })
const resultados = []

for (const [nombreTam, opciones] of Object.entries(tamanos)) {
  const ctx = await browser.newContext({ ...opciones, locale: 'es-PE', timezoneId: 'America/Lima', reducedMotion: 'reduce' })
  let page = await ctx.newPage()
  await page.clock.setFixedTime(RELOJ)
  const errores = []
  page.on('pageerror', (e) => errores.push(String(e)))

  async function capturar(nombre, { completa = true, analizar = true } = {}) {
    // En móvil, las pantallas de la app se capturan al tamaño del teléfono (la barra inferior es fija).
    if (nombreTam === 'movil' && page.url().includes('/app/')) completa = false
    if (completa) {
      // Recorre la página como una persona (activa contenidos que aparecen al hacer scroll) y vuelve arriba.
      await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 500) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)) } window.scrollTo(0, 0) })
    }
    await page.waitForTimeout(500)
    // Espera a que terminen las animaciones (transiciones de página, listas en cascada, gráficos).
    await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running'), null, { timeout: 4000 }).catch(() => {})
    await page.waitForTimeout(400)
    const desborde = await page.evaluate((w) => document.documentElement.scrollWidth - w, opciones.viewport.width)
    if (desborde > 1) console.log(`AVISO ${nombreTam} ${nombre}: la página se desborda ${desborde}px en horizontal`)
    await page.screenshot({ path: `${SALIDA}/${nombreTam}-${nombre}.png`, fullPage: completa })
    if (!analizar) return
    const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).exclude('iframe').analyze()
    resultados.push({
      tamano: nombreTam, pantalla: nombre,
      violaciones: r.violations.map((v) => ({ id: v.id, impacto: v.impact, ayuda: v.help, nodos: v.nodes.length, ejemplos: v.nodes.slice(0, 3).map((n) => n.target.join(' ')) })),
    })
    console.log(`${nombreTam} ${nombre}: ${r.violations.length} violaciones`)
  }

  // --- Entrada pública
  await page.goto(`${BASE}/#/`)
  await page.getByRole('heading', { level: 1 }).waitFor()
  await page.getByText('Pedir', { exact: false }).first().waitFor()
  await capturar('01-inicio')
  await page.goto(`${BASE}/#/ingresar`)
  await page.getByRole('heading', { name: 'Iniciar sesión' }).waitFor()
  await capturar('02-iniciar-sesion')
  await page.goto(`${BASE}/#/registro`)
  await page.getByRole('heading', { name: 'Crear cuenta' }).waitFor()
  await capturar('02b-crear-cuenta')
  await page.goto(`${BASE}/#/consultorio`)
  await page.getByRole('heading', { name: 'Acceso del personal' }).waitFor()
  await capturar('03-acceso-personal')

  // --- Demo (ruta no enlazada) + horario simulado
  await page.goto(`${BASE}/#/demo`)
  await page.getByText('Agenda de hoy').waitFor({ timeout: 40000 })
  const token = await page.evaluate(() => JSON.parse(localStorage.getItem('kiru-auth') ?? '{}').access_token)
  const desde = new Date(`${hoyLima}T10:30:00-05:00`).toISOString()
  const tarde = new Date(`${hoyLima}T15:00:00-05:00`).toISOString()
  const fin = new Date(`${hoyLima}T23:59:00-05:00`).toISOString()
  const patch = (a, b, estado) => fetch(`${SUPA}/rest/v1/citas?inicio=gte.${encodeURIComponent(a)}&inicio=lt.${encodeURIComponent(b)}&estado=neq.cancelada`, {
    method: 'PATCH', headers: { apikey: KEY, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify({ estado }),
  })
  await patch(desde, tarde, 'confirmada')
  await patch(tarde, fin, 'por_confirmar')
  await page.reload()
  await page.getByText('Siguiente paciente').waitFor({ timeout: 20000 })
  await capturar('04-hoy')

  await page.goto(`${BASE}/#/app/agenda`)
  await page.getByText('Fuera de horario').first().waitFor()
  await capturar('05-agenda-dia')
  await page.getByRole('button', { name: 'Semana', exact: true }).click()
  await capturar('06-agenda-semana')

  // Nueva cita: paso 3 con horarios bloqueados (candado)
  await page.getByRole('button', { name: 'Nueva cita' }).filter({ visible: true }).first().click()
  const dialogo = page.getByRole('dialog')
  await dialogo.getByRole('textbox', { name: /Buscar paciente/ }).fill('Rosa')
  await dialogo.getByRole('button', { name: /Rosa Quispe Mamani/ }).click()
  await dialogo.getByRole('button', { name: 'Limpieza' }).click()
  await capturar('07-nueva-cita-motivo', { completa: false })
  await dialogo.getByRole('button', { name: 'Elegir horario' }).click()
  await dialogo.getByText('Los horarios ocupados').waitFor()
  await capturar('08-nueva-cita-horario', { completa: false })
  await page.keyboard.press('Escape')

  await page.goto(`${BASE}/#/app/reportes`)
  await page.getByRole('heading', { name: 'Citas por día' }).waitFor()
  await capturar('09-reportes-7-dias')
  await page.getByRole('button', { name: 'Últimos 30 días' }).click()
  await page.waitForTimeout(800)
  await capturar('10-reportes-30-dias')

  await page.goto(`${BASE}/#/app/confirmaciones`)
  await page.getByRole('button', { name: /WhatsApp \(opcional\)/ }).first().waitFor({ timeout: 15000 })
  await capturar('11-confirmaciones')

  await page.goto(`${BASE}/#/app/pacientes`)
  await page.getByRole('link', { name: /Juan Carlos Mamani Condori/ }).waitFor()
  await capturar('12-pacientes')
  await page.getByRole('link', { name: /Juan Carlos Mamani Condori/ }).click()
  await page.getByText('Elige el hallazgo').waitFor()
  await page.getByRole('button', { name: /^Pieza 26/ }).focus()
  await page.keyboard.press('Enter')
  await page.evaluate(() => window.scrollTo(0, 0)) // el foco bajó la página: la paleta quedaba bajo la cabecera fija
  await capturar('13-ficha-odontograma')
  await page.getByRole('tab', { name: 'Plan de tratamiento' }).click()
  await page.getByRole('progressbar').first().waitFor()
  await capturar('14-ficha-plan')

  await page.goto(`${BASE}/#/app/espera`)
  await page.getByText('Rosa Quispe Mamani').first().waitFor()
  await capturar('15-lista-espera')
  await page.goto(`${BASE}/#/app/recall`)
  await page.getByRole('button', { name: /Marcar contactado|Contactado/ }).first().waitFor()
  await capturar('16-recall')
  await page.goto(`${BASE}/#/app/ajustes`)
  await page.getByRole('heading', { name: 'Equipo' }).waitFor()
  await capturar('17-ajustes')

  // Portal del paciente (cuenta de prueba del consultorio real; datos de ejemplo creados con la sesión del doctor de prueba)
  const pctx = await browser.newContext({ ...opciones, locale: 'es-PE', timezoneId: 'America/Lima', reducedMotion: 'reduce' })
  const pp = await pctx.newPage()
  await pp.clock.setFixedTime(RELOJ)
  const pageOriginal = page
  page = pp
  await page.goto(`${BASE}/#/ingresar`)
  await page.getByLabel('Correo').fill(env.TEST_PACIENTE_EMAIL)
  await page.getByLabel('Contraseña', { exact: true }).fill(env.TEST_PACIENTE_PASSWORD)
  await page.getByRole('button', { name: 'Iniciar sesión' }).click()
  await page.waitForURL(/portal/, { timeout: 20000 })
  await docPatch(`citas?id=eq.${prueba.citaId}`, { estado: 'cancelada' }) // libera la cita para mostrar el formulario
  await page.goto(`${BASE}/#/portal/pedir`)
  await page.getByRole('button', { name: 'Limpieza' }).click()
  await page.getByRole('group', { name: /Hora/ }).getByRole('button').first().waitFor()
  await capturar('18-portal-pedir-cita')
  await docPatch(`citas?id=eq.${prueba.citaId}`, { estado: 'confirmada' })
  await page.goto(`${BASE}/#/portal`)
  await page.reload()
  await page.getByText('Confirmada').first().waitFor({ timeout: 15000 })
  await capturar('19-portal-mis-citas')
  await page.goto(`${BASE}/#/portal/salud`)
  await page.getByRole('heading', { name: 'Tus dientes' }).waitFor()
  await capturar('20-portal-mi-salud')
  await page.goto(`${BASE}/#/respuesta/${await docRpc('token_respuesta_manual', { p_cita: prueba.citaId })}?r=si`)
  await page.getByRole('button', { name: 'Sí, asistiré' }).waitFor({ timeout: 15000 })
  await capturar('21-respuesta-recordatorio')
  await pctx.close()
  page = pageOriginal

  if (errores.length) console.log('Errores de página:', errores)
  await ctx.close()
}

await browser.close()
writeFileSync('docs/axe-resultados.json', JSON.stringify(resultados, null, 2))
const total = resultados.flatMap((r) => r.violaciones)
console.log(`\nTotal: ${total.length} violaciones (${total.filter((v) => v.impacto === 'serious' || v.impacto === 'critical').length} serias/críticas)`)
for (const r of resultados) for (const v of r.violaciones) console.log(`- [${r.tamano} ${r.pantalla}] ${v.impacto} ${v.id}: ${v.ayuda} (${v.nodos}) ${v.ejemplos.join(' | ')}`)
