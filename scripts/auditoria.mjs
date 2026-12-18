// Auditoría de accesibilidad (axe, WCAG 2.2 AA) + capturas para el informe.
// Uso: node scripts/auditoria.mjs [URL_BASE]   (por defecto http://localhost:4173)
// Cada ejecución crea consultorios demo anónimos en Supabase (uno por tamaño de pantalla).
import AxeBuilder from '@axe-core/playwright'
import { mkdirSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright'

const BASE = (process.argv[2] ?? 'http://localhost:4173').replace(/\/$/, '')
const SALIDA = 'docs/capturas'
mkdirSync(SALIDA, { recursive: true })

const tamanos = {
  movil: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  escritorio: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
}

const browser = await chromium.launch({ channel: 'chrome' })
const resultados = []

for (const [nombreTam, opciones] of Object.entries(tamanos)) {
  const ctx = await browser.newContext({ ...opciones, locale: 'es-PE', timezoneId: 'America/Lima', reducedMotion: 'reduce' })
  const page = await ctx.newPage()
  const errores = []
  page.on('pageerror', (e) => errores.push(String(e)))

  async function capturar(nombre, { completa = true } = {}) {
    await page.waitForTimeout(700)
    await page.screenshot({ path: `${SALIDA}/${nombreTam}-${nombre}.png`, fullPage: completa })
    const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()
    resultados.push({
      tamano: nombreTam, pantalla: nombre,
      violaciones: r.violations.map((v) => ({ id: v.id, impacto: v.impact, ayuda: v.help, nodos: v.nodes.length, ejemplos: v.nodes.slice(0, 3).map((n) => n.target.join(' ')) })),
    })
    console.log(`${nombreTam} ${nombre}: ${r.violations.length} violaciones`)
  }

  await page.goto(`${BASE}/#/`)
  await page.getByRole('heading', { level: 1 }).waitFor()
  await capturar('01-landing')

  await page.goto(`${BASE}/#/acceso`)
  await page.getByText('Cuenta del consultorio').waitFor()
  await capturar('02-acceso')

  await page.getByRole('button', { name: 'Probar demo' }).first().click()
  await page.getByText('Agenda de hoy').waitFor({ timeout: 30000 })
  await capturar('03-hoy')

  await page.goto(`${BASE}/#/app/agenda`)
  await page.getByRole('button', { name: 'Día siguiente' }).click()
  await page.getByText('Fuera de horario').first().waitFor()
  await capturar('04-agenda-dia')
  await page.getByRole('button', { name: 'Semana', exact: true }).click()
  await page.waitForTimeout(800)
  await capturar('05-agenda-semana')

  // Nueva cita: paso 3 con horarios bloqueados (candado)
  await page.getByRole('button', { name: 'Nueva cita' }).filter({ visible: true }).first().click()
  const dialogo = page.getByRole('dialog')
  await dialogo.getByRole('textbox', { name: /Buscar paciente/ }).fill('Rosa')
  await dialogo.getByRole('button', { name: /Rosa Quispe Mamani/ }).click()
  await capturar('06-nueva-cita-motivo', { completa: false })
  await dialogo.getByRole('button', { name: 'Limpieza' }).click()
  await dialogo.getByRole('button', { name: 'Elegir horario' }).click()
  await dialogo.getByRole('group', { name: 'Día' }).getByRole('button').nth(1).click()
  await dialogo.getByText('Los horarios ocupados').waitFor()
  await capturar('07-nueva-cita-horario', { completa: false })
  await page.keyboard.press('Escape')

  // Paciente con cita mañana (para el portal)
  await page.goto(`${BASE}/#/app/confirmaciones`)
  await page.getByRole('button', { name: /Enviar por WhatsApp|Reenviar/ }).first().waitFor({ timeout: 15000 })
  await capturar('08-confirmaciones')
  const titulo = await page.locator('li p.font-display').first().innerText()
  const nombrePortal = titulo.split('·')[1].trim()

  await page.goto(`${BASE}/#/app/pacientes`)
  await page.getByRole('link', { name: /Juan Carlos Mamani Condori/ }).waitFor()
  await capturar('09-pacientes')

  await page.getByRole('link', { name: /Juan Carlos Mamani Condori/ }).click()
  await page.getByText('Elige el hallazgo').waitFor()
  await capturar('10-ficha-odontograma')
  await page.getByRole('tab', { name: 'Plan de tratamiento' }).click()
  await page.getByRole('progressbar').first().waitFor()
  await capturar('11-ficha-plan')

  await page.goto(`${BASE}/#/app/espera`)
  await page.getByText('Rosa Quispe Mamani').first().waitFor()
  await capturar('12-lista-espera')

  await page.goto(`${BASE}/#/app/recall`)
  await page.getByRole('button', { name: /Marcar contactado|Contactado/ }).first().waitFor()
  await capturar('13-recall')

  // Portal: DNI y código del paciente de mañana
  await page.goto(`${BASE}/#/app/pacientes`)
  await page.getByRole('searchbox').fill(nombrePortal)
  await page.getByRole('link', { name: new RegExp(nombrePortal) }).first().click()
  await page.getByRole('tab', { name: 'Datos y alertas' }).click()
  const codigo = await page.locator('b.tracking-widest').innerText()
  const dni = (await page.locator('main header p').first().innerText()).match(/DNI (\d{8})/)[1]

  await page.goto(`${BASE}/#/acceso?rol=paciente`)
  await capturar('14-acceso-paciente', { completa: false })
  await page.getByLabel('DNI').fill(dni)
  await page.getByLabel('Código de 4 dígitos').fill(codigo)
  await page.getByRole('button', { name: 'Ver mi cita' }).click()
  await page.getByText(/^Hola, /).waitFor({ timeout: 15000 })
  await capturar('15-portal-mi-cita')
  await page.getByRole('tab', { name: 'Mi tratamiento' }).click()
  await capturar('16-portal-tratamiento')

  await page.goto(`${BASE}/#/app/ajustes`)
  await page.getByText('Restablecer demo').first().waitFor()
  await capturar('17-ajustes')

  if (errores.length) console.log('Errores de página:', errores)
  await ctx.close()
}

await browser.close()
writeFileSync('docs/axe-resultados.json', JSON.stringify(resultados, null, 2))
const total = resultados.flatMap((r) => r.violaciones)
console.log(`\nTotal: ${total.length} violaciones (${total.filter((v) => v.impacto === 'serious' || v.impacto === 'critical').length} serias/críticas)`)
for (const r of resultados) for (const v of r.violaciones) console.log(`- [${r.tamano} ${r.pantalla}] ${v.impacto} ${v.id}: ${v.ayuda} (${v.nodos}) ${v.ejemplos.join(' | ')}`)
