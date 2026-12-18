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
const env = Object.fromEntries(readFileSync('.env', 'utf8').split(/\r?\n/).filter((l) => l.includes('=')).map((l) => l.split(/=(.*)/s).slice(0, 2)))
const SUPA = env.VITE_SUPABASE_URL
const KEY = env.VITE_SUPABASE_ANON_KEY

const hoyLima = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima' }).format(new Date()) // AAAA-MM-DD
const RELOJ = new Date(`${hoyLima}T10:40:00-05:00`)

const tamanos = {
  movil: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  escritorio: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
}

const browser = await chromium.launch({ channel: 'chrome' })
const resultados = []

for (const [nombreTam, opciones] of Object.entries(tamanos)) {
  const ctx = await browser.newContext({ ...opciones, locale: 'es-PE', timezoneId: 'America/Lima', reducedMotion: 'reduce' })
  const page = await ctx.newPage()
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
  await page.goto(`${BASE}/#/paciente`)
  await page.getByRole('button', { name: 'Ver mi cita' }).waitFor()
  await capturar('02-acceso-paciente')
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
  await page.getByRole('button', { name: /Enviar por WhatsApp|Reenviar/ }).first().waitFor({ timeout: 15000 })
  await capturar('11-confirmaciones')
  const titulo = await page.locator('li p.font-display').first().innerText()
  const nombrePortal = titulo.split('·')[1].trim()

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

  // Portal del paciente: DNI y código del paciente de mañana
  await page.goto(`${BASE}/#/app/pacientes`)
  await page.getByRole('searchbox').fill(nombrePortal)
  await page.getByRole('link', { name: new RegExp(nombrePortal) }).first().click()
  await page.getByRole('tab', { name: 'Datos y alertas' }).click()
  const codigo = await page.locator('b.tracking-widest').innerText()
  const dni = (await page.locator('main header p').first().innerText()).match(/DNI (\d{8})/)[1]
  await page.goto(`${BASE}/#/paciente`)
  await page.getByLabel('DNI').fill(dni)
  await page.getByLabel('Código de 4 dígitos').fill(codigo)
  await page.getByRole('button', { name: 'Ver mi cita' }).click()
  await page.getByText(/^Hola, /).waitFor({ timeout: 15000 })
  await capturar('18-portal-mi-cita')
  await page.getByRole('tab', { name: 'Mi tratamiento' }).click()
  await capturar('19-portal-tratamiento')

  if (errores.length) console.log('Errores de página:', errores)
  await ctx.close()
}

await browser.close()
writeFileSync('docs/axe-resultados.json', JSON.stringify(resultados, null, 2))
const total = resultados.flatMap((r) => r.violaciones)
console.log(`\nTotal: ${total.length} violaciones (${total.filter((v) => v.impacto === 'serious' || v.impacto === 'critical').length} serias/críticas)`)
for (const r of resultados) for (const v of r.violaciones) console.log(`- [${r.tamano} ${r.pantalla}] ${v.impacto} ${v.id}: ${v.ayuda} (${v.nodos}) ${v.ejemplos.join(' | ')}`)
