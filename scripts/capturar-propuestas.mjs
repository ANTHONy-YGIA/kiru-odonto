// Captura las propuestas visuales de docs/propuestas/ (tablero + cada pantalla en móvil y escritorio).
// Uso: node scripts/capturar-propuestas.mjs [BASE] [opciones...]   BASE por defecto http://localhost:4300
import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright'

const BASE = process.argv[2] ?? 'http://localhost:4300'
const opciones = process.argv.slice(3).length ? process.argv.slice(3) : ['1', '2', '3']
const SALIDA = 'docs/propuestas/capturas'
mkdirSync(SALIDA, { recursive: true })

const browser = await chromium.launch({ channel: 'chrome' })
for (const o of opciones) {
  const url = `${BASE}/opcion-${o}.html`
  // Tablero completo
  const t = await browser.newPage({ viewport: { width: 1240, height: 900 }, deviceScaleFactor: 1 })
  await t.goto(url, { waitUntil: 'networkidle' })
  await t.waitForTimeout(1500)
  await t.screenshot({ path: `${SALIDA}/opcion-${o}-tablero.png`, fullPage: true })
  await t.close()
  // Pantallas a tamaño real
  for (const [v, w, h, s] of [['escritorio', 1280, 820, 1], ['movil', 390, 844, 2]]) {
    const p = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: s })
    for (const pant of ['publica', 'hoy', 'ficha']) {
      await p.goto(`${url}?v=${pant}`, { waitUntil: 'networkidle' })
      await p.waitForTimeout(400)
      await p.screenshot({ path: `${SALIDA}/opcion-${o}-${pant}-${v}.png`, fullPage: v === 'movil' && pant === 'publica' })
    }
    await p.close()
  }
  console.log('capturada opción', o)
}
await browser.close()
