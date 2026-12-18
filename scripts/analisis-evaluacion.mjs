// Análisis de la evaluación con usuarios (/evaluacion): SUS, UEQ-S, éxito y SEQ por tarea.
//
// Uso (cuando quieras, las veces que quieras):
//   npm run evaluacion
//     → descarga las respuestas de Supabase con tu cuenta de doctor (la tabla solo la puede leer el doctor).
//       Pide correo y contraseña en la terminal; o ponlos en .env.local como EVAL_EMAIL y EVAL_PASSWORD (ignorado por git).
//   node scripts/analisis-evaluacion.mjs --archivo respuestas.json [--salida docs/evaluacion]
//     → analiza un archivo exportado (sin conexión).
//
// Genera en docs/evaluacion/: resultados.md, respuestas.csv y gráficos PNG (sus-*.png, ueq-*.png, tareas-*.png).
// Referencias de interpretación:
//   SUS: Brooke (1996); adjetivos de Bangor, Kortum y Miller (2009); aceptabilidad de Bangor et al. (2008);
//        percentil y nota según Sauro y Lewis (2016), con la distribución de referencia media 68, DE 12,5 (Sauro, 2011).
//   UEQ-S: Schrepp, Hinderks y Thomaschewski (2017), escalas pragmática (1–4) y hedónica (5–8), valores −3…+3 y benchmark.
//   SEQ: Sauro y Dumas (2009); promedio histórico de referencia ≈ 5,5.
import { mkdirSync, readFileSync, writeFileSync, existsSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { createInterface } from 'node:readline'
import { chromium } from 'playwright'

const args = process.argv.slice(2)
const opcion = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined }
const SALIDA = resolve(opcion('--salida') ?? 'docs/evaluacion')
mkdirSync(SALIDA, { recursive: true })

const leerEnv = (f) => existsSync(f)
  ? Object.fromEntries(readFileSync(f, 'utf8').split(/\r?\n/).filter((l) => l.includes('=') && !l.trim().startsWith('#')).map((l) => l.split(/=(.*)/s).slice(0, 2).map((x) => x.trim())))
  : {}
const env = { ...leerEnv('.env'), ...leerEnv('.env.local'), ...process.env }

// ------------------------------------------------------------------ datos ----
function preguntar(texto, oculto = false) {
  const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true })
  if (oculto) rl._writeToOutput = (s) => { if (s.includes(texto)) rl.output.write(s); else rl.output.write('*'.repeat(s.length > 2 ? 0 : 1)) }
  return new Promise((ok) => rl.question(texto, (r) => { rl.close(); if (oculto) process.stdout.write('\n'); ok(r.trim()) }))
}

async function descargar() {
  const url = env.VITE_SUPABASE_URL, key = env.VITE_SUPABASE_ANON_KEY
  if (!url || !key) throw new Error('Falta VITE_SUPABASE_URL o VITE_SUPABASE_ANON_KEY en .env')
  const email = env.EVAL_EMAIL || await preguntar('Correo de tu cuenta de doctor: ')
  const password = env.EVAL_PASSWORD || await preguntar('Contraseña: ', true)
  const auth = await (await fetch(`${url}/auth/v1/token?grant_type=password`, { method: 'POST', headers: { apikey: key, 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) })).json()
  if (!auth.access_token) throw new Error(`No se pudo iniciar sesión: ${auth.error_description ?? auth.msg ?? auth.error ?? 'revisa el correo y la contraseña'}`)
  const r = await fetch(`${url}/rest/v1/evaluaciones?select=*&order=created_at.asc`, { headers: { apikey: key, Authorization: `Bearer ${auth.access_token}` } })
  if (!r.ok) throw new Error(`No se pudieron leer las respuestas (${r.status}): ${await r.text()}`)
  return r.json()
}

const archivo = opcion('--archivo')
let filas
try {
  filas = archivo ? JSON.parse(readFileSync(archivo, 'utf8')) : await descargar()
} catch (e) {
  console.error(`\n✗ ${e.message === 'No se pudo iniciar sesión: Invalid login credentials' ? 'El correo o la contraseña no coinciden (usa tu cuenta de doctor).' : e.message}`)
  process.exit(1)
}
console.log(`${filas.length} respuesta(s) ${archivo ? `de ${archivo}` : 'descargadas de Supabase'}.`)

// ------------------------------------------------------------ estadística ----
const media = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length
const de = (xs) => { if (xs.length < 2) return 0; const m = media(xs); return Math.sqrt(xs.reduce((a, x) => a + (x - m) ** 2, 0) / (xs.length - 1)) }
const T95 = [NaN, 12.706, 4.303, 3.182, 2.776, 2.571, 2.447, 2.365, 2.306, 2.262, 2.228, 2.201, 2.179, 2.160, 2.145, 2.131, 2.120, 2.110, 2.101, 2.093, 2.086, 2.080, 2.074, 2.069, 2.064, 2.060, 2.056, 2.052, 2.048, 2.045, 2.042]
const t95 = (gl) => (gl < 1 ? NaN : gl <= 30 ? T95[gl] : gl <= 60 ? 2.0 : 1.96)
const ic95 = (xs) => { const n = xs.length; if (n < 2) return [NaN, NaN]; const m = media(xs), e = t95(n - 1) * de(xs) / Math.sqrt(n); return [m - e, m + e] }
const mediana = (xs) => { const s = [...xs].sort((a, b) => a - b); const k = s.length >> 1; return s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2 }
// Normal acumulada (Abramowitz y Stegun 26.2.17).
function fiNormal(z) { const t = 1 / (1 + 0.2316419 * Math.abs(z)); const d = 0.3989423 * Math.exp(-z * z / 2); const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - p : p }
// Intervalo de Wald ajustado (Sauro y Lewis): recomendado para tasas de éxito con muestras pequeñas.
function waldAjustado(x, n) { if (!n) return [NaN, NaN]; const z = 1.96, pa = (x + z * z / 2) / (n + z * z), e = z * Math.sqrt(pa * (1 - pa) / (n + z * z)); return [Math.max(0, pa - e), Math.min(1, pa + e)] }
function alfaCronbach(matriz) { // filas = participantes, columnas = ítems
  const n = matriz.length, k = matriz[0]?.length ?? 0
  if (n < 3 || k < 2) return NaN
  const varianza = (xs) => de(xs) ** 2
  const sumaVarItems = Array.from({ length: k }, (_, j) => varianza(matriz.map((f) => f[j]))).reduce((a, b) => a + b, 0)
  const varTotal = varianza(matriz.map((f) => f.reduce((a, b) => a + b, 0)))
  return varTotal ? (k / (k - 1)) * (1 - sumaVarItems / varTotal) : NaN
}

const susPuntaje = (r) => r.sus.reduce((a, v, i) => a + (i % 2 === 0 ? v - 1 : 5 - v), 0) * 2.5
// Adjetivos de Bangor et al. (2009): media SUS de cada adjetivo; se asigna el más cercano (puntos medios entre medias).
const BANGOR = [[0, 'Lo peor imaginable', 12.5], [16.4, 'Horrible', 20.3], [28.0, 'Pobre', 35.7], [43.3, 'Aceptable (OK)', 50.9], [61.2, 'Bueno', 71.4], [78.5, 'Excelente', 85.5], [88.2, 'Lo mejor imaginable', 90.9]]
const adjetivo = (s) => [...BANGOR].reverse().find(([desde]) => s >= desde)[1]
const aceptabilidad = (s) => (s < 50 ? 'No aceptable' : s <= 70 ? 'Marginal' : 'Aceptable')
const NOTAS = [[84.1, 'A+'], [80.8, 'A'], [78.9, 'A−'], [77.2, 'B+'], [74.1, 'B'], [72.6, 'B−'], [71.1, 'C+'], [65.0, 'C'], [62.7, 'C−'], [51.7, 'D'], [0, 'F']]
const nota = (s) => NOTAS.find(([desde]) => s >= desde)[1]
const percentil = (s) => Math.round(fiNormal((s - 68) / 12.5) * 100)

// Benchmark UEQ-S (Schrepp et al., 2017): límites inferiores de Excelente, Bueno, Sobre el promedio, Bajo el promedio.
const BENCH = { pragmatica: [1.73, 1.55, 1.25, 0.74], hedonica: [1.60, 1.25, 0.88, 0.40], global: [1.62, 1.40, 1.08, 0.60] }
const CATEG = ['Excelente', 'Bueno', 'Sobre el promedio', 'Bajo el promedio', 'Malo']
const categoria = (escala, v) => { const b = BENCH[escala]; const i = b.findIndex((x) => v >= x); return CATEG[i < 0 ? 4 : i] }
const lecturaUeq = (v) => (v > 0.8 ? 'evaluación positiva' : v < -0.8 ? 'evaluación negativa' : 'evaluación neutral')

const n = filas.length
const f1 = (x, d = 1) => (Number.isFinite(x) ? x.toFixed(d).replace('.', ',') : '—')
const pct = (x) => (Number.isFinite(x) ? `${Math.round(x * 100)} %` : '—')

const participantes = filas.map((r, i) => {
  const ueq = r.ueq.map((v) => v - 4)
  return { id: `P${String(i + 1).padStart(2, '0')}`, r, sus: susPuntaje(r), ueq, prag: media(ueq.slice(0, 4)), hed: media(ueq.slice(4)), glob: media(ueq) }
})
const susXs = participantes.map((p) => p.sus)
const susM = n ? media(susXs) : NaN
const susIc = ic95(susXs)

const escalas = ['pragmatica', 'hedonica', 'global'].map((e) => {
  const xs = participantes.map((p) => (e === 'pragmatica' ? p.prag : e === 'hedonica' ? p.hed : p.glob))
  const cols = e === 'pragmatica' ? [0, 1, 2, 3] : e === 'hedonica' ? [4, 5, 6, 7] : [0, 1, 2, 3, 4, 5, 6, 7]
  const m = n ? media(xs) : NaN
  return { e, nombre: { pragmatica: 'Pragmática', hedonica: 'Hedónica', global: 'Global' }[e], m, de: de(xs), ic: ic95(xs), cat: n ? categoria(e, m) : '—', alfa: alfaCronbach(participantes.map((p) => cols.map((c) => p.ueq[c]))) }
})
const PARES = [['obstructivo', 'impulsor'], ['complicado', 'fácil'], ['ineficiente', 'eficiente'], ['confuso', 'claro'], ['aburrido', 'emocionante'], ['no interesante', 'interesante'], ['convencional', 'original'], ['común', 'vanguardista']]
const itemsUeq = PARES.map(([a, b], j) => ({ par: `${a} / ${b}`, m: n ? media(participantes.map((p) => p.ueq[j])) : NaN, escala: j < 4 ? 'Pragmática' : 'Hedónica' }))

const NOMBRES_TAREA = ['1. Agendar una cita', '2. Encontrar alergia a penicilina', '3. Marcar caries en el odontograma', '4. Ver los reportes']
const tareas = NOMBRES_TAREA.map((nombre, i) => {
  const c = filas.map((r) => r[`t${i + 1}_completo`]), s = filas.map((r) => r[`t${i + 1}_seq`])
  const si = c.filter((x) => x === 'si').length, dif = c.filter((x) => x === 'dificultad').length, no = c.filter((x) => x === 'no').length
  return { nombre, si, dif, no, exito: n ? (si + dif) / n : NaN, exitoIc: waldAjustado(si + dif, n), sinAyuda: n ? si / n : NaN, seq: n ? media(s) : NaN, seqDe: de(s), seqIc: ic95(s) }
})

const conteo = (campo, etiquetas) => Object.entries(etiquetas).map(([v, t]) => [t, filas.filter((r) => r[campo] === v).length])
const PERFILES = { estudiante: 'Estudiante', paciente: 'Paciente', salud: 'Trabajador/a de salud', otro: 'Otro' }
const EDADES = { '18-24': '18 a 24', '25-34': '25 a 34', '35-44': '35 a 44', '45-59': '45 a 59', '60+': '60 o más' }
const USO = { varias_horas: 'Varias horas al día', diario: 'Todos los días, un rato', semanal: 'Algunas veces por semana', casi_nunca: 'Casi nunca' }
const DISP = { movil: 'Celular', escritorio: 'Computadora' }

// --------------------------------------------------------------- gráficos ----
const C = { tinta: '#0d2b26', suave: '#4f6b65', rejilla: '#e3eee9', fondo: '#ffffff', verde: '#12a37f', oscuro: '#0b4d3b', sol: '#d9a400', coral: '#d6303a', banda: ['#f3f8f6', '#e3f1ec', '#c9e7dc', '#9fd6c2', '#62c6a5'] }
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
const txt = (x, y, t, o = {}) => `<text x="${x}" y="${y}" font-size="${o.size ?? 13}" fill="${o.color ?? C.suave}" text-anchor="${o.anchor ?? 'start'}" font-weight="${o.weight ?? 400}"${o.halo ? ' stroke="#ffffff" stroke-width="4" stroke-linejoin="round" paint-order="stroke"' : ''}${o.family ? ` font-family="${o.family}"` : ''} dominant-baseline="${o.base ?? 'middle'}">${esc(t)}</text>`
const titulo = (t, sub, w) => `${txt(24, 28, t, { size: 18, color: C.tinta, weight: 600, family: 'Outfit Variable' })}${sub ? txt(24, 50, sub, { size: 13 }) : ''}`
const svg = (w, h, cuerpo) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" font-family="DM Sans Variable, sans-serif"><rect width="${w}" height="${h}" fill="${C.fondo}"/>${cuerpo}</svg>`

function graficoSusParticipantes() {
  const w = 760, fila = 26, top = 92, h = top + Math.max(1, n) * fila + 44, x0 = 70, x1 = w - 60
  const X = (v) => x0 + (v / 100) * (x1 - x0)
  let s = titulo('Puntaje SUS por participante', `n = ${n} · promedio ${f1(susM)} · las bandas marcan la aceptabilidad (Bangor et al., 2008)`, w)
  for (const [a, b, t] of [[0, 50, 'No aceptable'], [50, 70, 'Marginal'], [70, 100, 'Aceptable']]) {
    s += `<rect x="${X(a)}" y="${top - 18}" width="${X(b) - X(a)}" height="${n * fila + 18}" fill="${a === 70 ? C.banda[1] : C.banda[0]}"/>`
    s += txt((X(a) + X(b)) / 2, top - 9, t, { size: 12, anchor: 'middle' })
  }
  participantes.forEach((p, i) => {
    const y = top + i * fila
    s += txt(x0 - 10, y + fila / 2, p.id, { anchor: 'end', size: 12 })
    s += `<rect x="${X(0)}" y="${y + 6}" width="${Math.max(2, X(p.sus) - X(0))}" height="${fila - 12}" rx="4" fill="${C.verde}"/>`
  })
  const yb = top + n * fila
  // Líneas de referencia debajo de las etiquetas de valor (que llevan un halo blanco para no cruzarse con ellas).
  s += `<line x1="${X(68)}" x2="${X(68)}" y1="${top - 18}" y2="${yb}" stroke="${C.suave}" stroke-dasharray="4 4"/>`
  if (n) s += `<line x1="${X(susM)}" x2="${X(susM)}" y1="${top - 18}" y2="${yb}" stroke="${C.oscuro}" stroke-width="2"/>`
  participantes.forEach((p, i) => { s += txt(X(p.sus) + 6, top + i * fila + fila / 2, f1(p.sus), { size: 12, color: C.tinta, weight: 600, halo: true }) })
  for (const v of [0, 25, 50, 75, 100]) s += `<line x1="${X(v)}" x2="${X(v)}" y1="${yb}" y2="${yb + 5}" stroke="${C.suave}"/>${txt(X(v), yb + 16, v, { size: 11, anchor: 'middle' })}`
  s += `<line x1="${x0}" x2="${x0 + 22}" y1="${yb + 36}" y2="${yb + 36}" stroke="${C.oscuro}" stroke-width="2"/>${txt(x0 + 28, yb + 36, `Promedio de este estudio: ${f1(susM)}`, { size: 11, color: C.tinta })}`
  s += `<line x1="${x0 + 250}" x2="${x0 + 272}" y1="${yb + 36}" y2="${yb + 36}" stroke="${C.suave}" stroke-dasharray="4 4"/>${txt(x0 + 278, yb + 36, 'Promedio de referencia mundial: 68 (Sauro, 2011)', { size: 11 })}`
  return svg(w, h + 16, s)
}

function graficoBangor() {
  const w = 760, h = 190, x0 = 30, x1 = w - 30, y = 104
  const X = (v) => x0 + (v / 100) * (x1 - x0)
  let s = titulo('Dónde queda el promedio en la escala de adjetivos de Bangor', `SUS promedio ${f1(susM)} (IC 95 %: ${f1(susIc[0])}–${f1(susIc[1])}) → "${n ? adjetivo(susM) : '—'}" · percentil ≈ ${n ? percentil(susM) : '—'}`, w)
  const lim = [...BANGOR.map((b) => b[0]), 100]
  BANGOR.forEach(([desde, t], i) => {
    s += `<rect x="${X(desde) + 1}" y="${y}" width="${X(lim[i + 1]) - X(desde) - 2}" height="26" fill="${C.banda[Math.min(4, Math.max(0, i - 2))]}"/>`
    const cx = (X(desde) + X(lim[i + 1])) / 2, ancho = X(lim[i + 1]) - X(desde)
    // Etiqueta en una línea si cabe; si no, en dos (p. ej. "Lo mejor / imaginable").
    if (t.length * 6.2 < ancho - 6) s += txt(cx, y + 42, t, { size: 11, anchor: 'middle' })
    else { const k = t.lastIndexOf(' '); s += txt(cx, y + 42, t.slice(0, k), { size: 11, anchor: 'middle' }) + txt(cx, y + 56, t.slice(k + 1), { size: 11, anchor: 'middle' }) }
  })
  for (const v of [0, 25, 50, 75, 100]) s += txt(X(v), y - 10, v, { size: 11, anchor: 'middle' })
  if (n) {
    if (Number.isFinite(susIc[0])) s += `<line x1="${X(Math.max(0, susIc[0]))}" x2="${X(Math.min(100, susIc[1]))}" y1="${y + 13}" y2="${y + 13}" stroke="${C.tinta}" stroke-width="2"/>`
    s += `<circle cx="${X(susM)}" cy="${y + 13}" r="7" fill="${C.oscuro}" stroke="#fff" stroke-width="2"/>`
  }
  return svg(w, h, s)
}

function graficoUeq() {
  const w = 760, fila = 58, top = 96, x0 = 130, x1 = w - 40, h = top + 3 * fila + 64
  const X = (v) => x0 + ((v + 3) / 6) * (x1 - x0)
  let s = titulo('UEQ-S: escalas comparadas con el benchmark', `n = ${n} · valores de −3 a +3 · bandas: benchmark de Schrepp et al. (2017)`, w)
  escalas.forEach((e, i) => {
    const y = top + i * fila, b = BENCH[e.e], cortes = [-3, b[3], b[2], b[1], b[0], 3]
    s += txt(x0 - 12, y + 18, e.nombre, { anchor: 'end', size: 13, color: C.tinta, weight: 600 })
    for (let k = 0; k < 5; k++) s += `<rect x="${X(cortes[k]) + 1}" y="${y + 4}" width="${X(cortes[k + 1]) - X(cortes[k]) - 2}" height="28" fill="${C.banda[k]}"/>`
    if (Number.isFinite(e.ic[0])) s += `<line x1="${X(Math.max(-3, e.ic[0]))}" x2="${X(Math.min(3, e.ic[1]))}" y1="${y + 18}" y2="${y + 18}" stroke="${C.tinta}" stroke-width="2"/>`
    if (Number.isFinite(e.m)) s += `<circle cx="${X(e.m)}" cy="${y + 18}" r="7" fill="${C.oscuro}" stroke="#fff" stroke-width="2"/>${txt(X(e.m), y + 44, `${f1(e.m, 2)} · ${e.cat}`, { size: 12, anchor: 'middle', color: C.tinta, weight: 600 })}`
  })
  const yb = top + 3 * fila
  for (const v of [-3, -2, -1, 0, 1, 2, 3]) s += txt(X(v), yb + 4, v > 0 ? `+${v}` : v, { size: 11, anchor: 'middle' })
  let lx = x0
  CATEG.slice().reverse().forEach((t, k) => { s += `<rect x="${lx}" y="${yb + 22}" width="12" height="12" rx="3" fill="${C.banda[k]}" stroke="#c9d6d1"/>${txt(lx + 17, yb + 28, t, { size: 11 })}`; lx += 30 + t.length * 6.2 })
  return svg(w, h, s)
}

function graficoUeqItems() {
  const w = 760, fila = 32, top = 84, x0 = 230, x1 = w - 40, h = top + 8 * fila + 40
  const X = (v) => x0 + ((v + 3) / 6) * (x1 - x0)
  let s = titulo('UEQ-S: promedio por par de palabras', 'Barra hacia la derecha = más cerca de la palabra positiva (−3 a +3)', w)
  itemsUeq.forEach((it, j) => {
    const y = top + j * fila
    s += txt(x0 - 12, y + fila / 2, it.par, { anchor: 'end', size: 12, color: C.tinta })
    if (Number.isFinite(it.m)) {
      const a = Math.min(X(0), X(it.m)), b = Math.max(X(0), X(it.m))
      s += `<rect x="${a}" y="${y + 7}" width="${Math.max(2, b - a)}" height="${fila - 14}" rx="4" fill="${it.m >= 0 ? C.verde : C.coral}"/>`
      s += txt(it.m >= 0 ? b + 6 : a - 6, y + fila / 2, f1(it.m, 2), { size: 12, anchor: it.m >= 0 ? 'start' : 'end', color: C.tinta, weight: 600 })
    }
  })
  const yb = top + 8 * fila
  s += `<line x1="${X(0)}" x2="${X(0)}" y1="${top}" y2="${yb}" stroke="#a8b5b0"/>`
  s += `<line x1="${x0 - 4}" x2="${x1}" y1="${top + 4 * fila}" y2="${top + 4 * fila}" stroke="${C.rejilla}"/>`
  s += txt(x1, top - 10, 'Pragmática arriba · Hedónica abajo', { size: 11, anchor: 'end' })
  for (const v of [-3, -2, -1, 0, 1, 2, 3]) s += txt(X(v), yb + 14, v > 0 ? `+${v}` : v, { size: 11, anchor: 'middle' })
  return svg(w, h, s)
}

function graficoTareasExito() {
  const w = 760, fila = 50, top = 100, x0 = 250, x1 = w - 30, h = top + 4 * fila + 16
  const X = (v) => x0 + v * (x1 - x0)
  let s = titulo('¿Completaron cada tarea?', `n = ${n} · porcentaje de participantes`, w)
  let lx = x0
  for (const [t, c] of [['Sí', C.verde], ['Sí, con dificultad', C.sol], ['No', C.coral]]) { s += `<rect x="${lx}" y="64" width="12" height="12" rx="3" fill="${c}"/>${txt(lx + 17, 70, t, { size: 12, color: C.tinta })}`; lx += 36 + t.length * 7.4 }
  tareas.forEach((t, i) => {
    const y = top + i * fila
    s += txt(x0 - 12, y + 16, t.nombre, { anchor: 'end', size: 12, color: C.tinta })
    let acc = 0
    for (const [v, c] of [[t.si, C.verde], [t.dif, C.sol], [t.no, C.coral]]) {
      if (!n || !v) continue
      const a = X(acc / n), b = X((acc + v) / n)
      s += `<rect x="${a + 1}" y="${y + 2}" width="${Math.max(1, b - a - 2)}" height="28" rx="4" fill="${c}"/>`
      if (b - a > 34) s += txt((a + b) / 2, y + 16, `${Math.round((v / n) * 100)} %`, { size: 12, anchor: 'middle', color: c === C.sol ? C.tinta : '#ffffff', weight: 600 })
      acc += v
    }
    s += txt(x0, y + 40, `Éxito ${pct(t.exito)} (IC 95 %: ${pct(t.exitoIc[0])}–${pct(t.exitoIc[1])})`, { size: 11 })
  })
  return svg(w, h, s)
}

function graficoSeq() {
  const w = 760, fila = 46, top = 84, x0 = 250, x1 = w - 40, h = top + 4 * fila + 44
  const X = (v) => x0 + ((v - 1) / 6) * (x1 - x0)
  let s = titulo('Dificultad percibida por tarea (SEQ)', `1 = muy difícil · 7 = muy fácil · punto = promedio, línea = IC 95 % · línea punteada: promedio de referencia 5,5`, w)
  for (let v = 1; v <= 7; v++) s += `<line x1="${X(v)}" x2="${X(v)}" y1="${top}" y2="${top + 4 * fila}" stroke="${C.rejilla}"/>`
  s += `<line x1="${X(5.5)}" x2="${X(5.5)}" y1="${top}" y2="${top + 4 * fila}" stroke="${C.suave}" stroke-dasharray="4 4"/>`
  tareas.forEach((t, i) => {
    const y = top + i * fila + fila / 2
    s += txt(x0 - 12, y, t.nombre, { anchor: 'end', size: 12, color: C.tinta })
    if (Number.isFinite(t.seqIc[0])) s += `<line x1="${X(Math.max(1, t.seqIc[0]))}" x2="${X(Math.min(7, t.seqIc[1]))}" y1="${y}" y2="${y}" stroke="${C.tinta}" stroke-width="2"/>`
    if (Number.isFinite(t.seq)) s += `<circle cx="${X(t.seq)}" cy="${y}" r="7" fill="${C.oscuro}" stroke="#fff" stroke-width="2"/>${txt(X(t.seq), y - 16, f1(t.seq), { size: 12, anchor: 'middle', color: C.tinta, weight: 600 })}`
  })
  for (let v = 1; v <= 7; v++) s += txt(X(v), top + 4 * fila + 14, v, { size: 11, anchor: 'middle' })
  return svg(w, h, s)
}

const GRAFICOS = { 'sus-participantes': graficoSusParticipantes, 'sus-bangor': graficoBangor, 'ueq-escalas': graficoUeq, 'ueq-items': graficoUeqItems, 'tareas-exito': graficoTareasExito, 'tareas-seq': graficoSeq }

async function renderizar() {
  const fuente = (pkg, f) => pathToFileURL(resolve('node_modules/@fontsource-variable', pkg, 'files', f)).href
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
    @font-face { font-family: 'DM Sans Variable'; src: url('${fuente('dm-sans', 'dm-sans-latin-wght-normal.woff2')}') format('woff2'); font-weight: 100 1000; }
    @font-face { font-family: 'Outfit Variable'; src: url('${fuente('outfit', 'outfit-latin-wght-normal.woff2')}') format('woff2'); font-weight: 100 900; }
    body { margin: 0; background: #fff } figure { margin: 0; display: inline-block }
  </style></head><body>${Object.entries(GRAFICOS).map(([id, f]) => `<figure id="${id}">${f()}</figure>`).join('')}</body></html>`
  const tmp = join(tmpdir(), `kiru-evaluacion-${process.pid}.html`)
  writeFileSync(tmp, html)
  const browser = await chromium.launch({ channel: 'chrome' })
  const page = await browser.newPage({ deviceScaleFactor: 2 })
  await page.goto(pathToFileURL(tmp).href)
  await page.evaluate(() => document.fonts.ready)
  for (const id of Object.keys(GRAFICOS)) await page.locator(`#${id}`).screenshot({ path: join(SALIDA, `${id}.png`) })
  await browser.close()
  rmSync(tmp)
}

// -------------------------------------------------------------- informe ----
const fecha = new Intl.DateTimeFormat('es-PE', { dateStyle: 'long', timeStyle: 'short', timeZone: 'America/Lima' }).format(new Date())
const tabla = (cab, filasT) => `| ${cab.join(' | ')} |\n|${cab.map(() => '---').join('|')}|\n${filasT.map((f) => `| ${f.join(' | ')} |`).join('\n')}\n`
const cita = (t) => `> ${t.replace(/\s*\n\s*/g, ' ').replace(/</g, '&lt;')}`
const durs = filas.map((r) => r.duracion_seg).filter((x) => Number.isFinite(x))

let md = `# Resultados de la evaluación con usuarios

Generado el ${fecha} con \`npm run evaluacion\` a partir de **${n} respuesta(s)** anónimas de \`/evaluacion\`.
${n && n < 5 ? '\n> **Muestra muy pequeña.** Con menos de 5 participantes los promedios son orientativos y los intervalos de confianza son muy anchos.\n' : ''}`

if (!n) {
  md += '\nTodavía no hay respuestas. Comparte el enlace de la evaluación y vuelve a ejecutar `npm run evaluacion`.\n'
} else {
  const sinAyudaGlobal = media(tareas.map((t) => t.sinAyuda))
  md += `
## Resumen

| Indicador | Resultado | Interpretación |
|---|---|---|
| **SUS promedio** | **${f1(susM)}** de 100 (IC 95 %: ${f1(susIc[0])}–${f1(susIc[1])}; DE ${f1(de(susXs))}) | Adjetivo de Bangor: **${adjetivo(susM)}** · ${aceptabilidad(susM)} · nota ${nota(susM)} · percentil ≈ ${percentil(susM)} |
${escalas.map((e) => `| **UEQ-S ${e.nombre.toLowerCase()}** | **${f1(e.m, 2)}** (IC 95 %: ${f1(e.ic[0], 2)} a ${f1(e.ic[1], 2)}) | Benchmark: **${e.cat}** · ${lecturaUeq(e.m)} |`).join('\n')}
| **Éxito en tareas** | ${pct(media(tareas.map((t) => t.exito)))} en promedio (${pct(sinAyudaGlobal)} sin dificultad) | ${tareas.map((t) => `T${t.nombre[0]}: ${pct(t.exito)}`).join(' · ')} |
| **SEQ promedio** | ${f1(media(tareas.map((t) => t.seq)))} de 7 | Referencia ≈ 5,5 (Sauro y Dumas, 2009) |
| **Duración** | mediana ${durs.length ? f1(mediana(durs) / 60) : '—'} min | Tiempo entre "Comenzar" y "Enviar" |

## Participantes

${tabla(['Perfil', 'n'], conteo('perfil', PERFILES).map(([t, c]) => [t, c]))}
${tabla(['Edad', 'n'], conteo('edad_rango', EDADES).map(([t, c]) => [t, c]))}
${tabla(['Uso del celular', 'n'], conteo('uso_celular', USO).map(([t, c]) => [t, c]))}
${tabla(['Dispositivo', 'n'], conteo('dispositivo', DISP).map(([t, c]) => [t, c]))}
## SUS (System Usability Scale)

Puntaje por participante: ítems impares (positivos) = respuesta − 1, ítems pares (negativos) = 5 − respuesta, suma × 2,5.
Interpretación del promedio con los **adjetivos de Bangor, Kortum y Miller (2009)**, la **aceptabilidad de Bangor et al. (2008)** y el **percentil aproximado** respecto de la referencia de Sauro (media 68, DE 12,5).

![Puntaje SUS por participante](sus-participantes.png)

![Escala de adjetivos de Bangor](sus-bangor.png)

${tabla(['Participante', 'Perfil', 'SUS', 'Adjetivo (Bangor)', 'Aceptabilidad', 'Nota', 'Percentil ≈'], participantes.map((p) => [p.id, PERFILES[p.r.perfil], f1(p.sus), adjetivo(p.sus), aceptabilidad(p.sus), nota(p.sus), percentil(p.sus)]))}
**Por perfil:** ${Object.entries(PERFILES).map(([v, t]) => { const xs = participantes.filter((p) => p.r.perfil === v).map((p) => p.sus); return xs.length ? `${t} ${f1(media(xs))} (n = ${xs.length})` : null }).filter(Boolean).join(' · ')}

## UEQ-S (User Experience Questionnaire, versión corta)

Cada par se transforma a −3…+3. Escala **pragmática** = pares 1–4 (utilidad, eficiencia, claridad); **hedónica** = pares 5–8 (estímulo, novedad).
Lectura estándar: > 0,8 positiva, entre −0,8 y 0,8 neutral, < −0,8 negativa. La categoría compara con el **benchmark UEQ-S** (Schrepp et al., 2017).

![Escalas UEQ-S con benchmark](ueq-escalas.png)

${tabla(['Escala', 'Media', 'DE', 'IC 95 %', 'Benchmark', 'α de Cronbach'], escalas.map((e) => [e.nombre, f1(e.m, 2), f1(e.de, 2), `${f1(e.ic[0], 2)} a ${f1(e.ic[1], 2)}`, e.cat, f1(e.alfa, 2)]))}
![UEQ-S por par de palabras](ueq-items.png)

${tabla(['Par', 'Escala', 'Media'], itemsUeq.map((it) => [it.par, it.escala, f1(it.m, 2)]))}
## Tareas

Éxito = "Sí" + "Sí, con dificultad". El intervalo de la tasa de éxito usa el **Wald ajustado** (recomendado para muestras pequeñas). SEQ: 1 = muy difícil, 7 = muy fácil.

![Éxito por tarea](tareas-exito.png)

![SEQ por tarea](tareas-seq.png)

${tabla(['Tarea', 'Sí', 'Con dificultad', 'No', 'Éxito', 'IC 95 % éxito', 'SEQ media', 'IC 95 % SEQ'], tareas.map((t) => [t.nombre, t.si, t.dif, t.no, pct(t.exito), `${pct(t.exitoIc[0])}–${pct(t.exitoIc[1])}`, f1(t.seq), `${f1(t.seqIc[0])}–${f1(t.seqIc[1])}`]))}
## Respuestas abiertas

Textos tal como los escribieron los participantes (anónimos).

${[['gusto', '¿Qué te gustó?'], ['confusion', '¿Qué te confundió?'], ['mejora', '¿Qué mejorarías?']].map(([k, t]) => {
    const rs = participantes.filter((p) => p.r[k]?.trim())
    return `### ${t}\n\n${rs.length ? rs.map((p) => `${cita(p.r[k])}\n> — ${p.id}, ${PERFILES[p.r.perfil].toLowerCase()}`).join('\n\n') : '_Sin respuestas._'}\n`
  }).join('\n')}
## Datos

Las respuestas en bruto están en [respuestas.csv](respuestas.csv) (una fila por participante, sin datos personales).
`
}

md += `
## Referencias

- Bangor, A., Kortum, P. y Miller, J. (2008). An empirical evaluation of the System Usability Scale. *IJHCI*, 24(6).
- Bangor, A., Kortum, P. y Miller, J. (2009). Determining what individual SUS scores mean: Adding an adjective rating scale. *Journal of Usability Studies*, 4(3).
- Brooke, J. (1996). SUS: A "quick and dirty" usability scale.
- Sauro, J. y Dumas, J. (2009). Comparison of three one-question, post-task usability questionnaires. *CHI 2009*.
- Sauro, J. y Lewis, J. (2016). *Quantifying the User Experience* (2.ª ed.).
- Schrepp, M., Hinderks, A. y Thomaschewski, J. (2017). Design and evaluation of a short version of the User Experience Questionnaire (UEQ-S). *IJIMAI*, 4(6).
`

writeFileSync(join(SALIDA, 'resultados.md'), md)
const columnas = ['participante', 'fecha', 'edad_rango', 'perfil', 'uso_celular', 'dispositivo', 'duracion_seg',
  ...[1, 2, 3, 4].flatMap((i) => [`t${i}_completo`, `t${i}_seq`]), ...Array.from({ length: 10 }, (_, i) => `sus${i + 1}`), 'sus_puntaje',
  ...Array.from({ length: 8 }, (_, i) => `ueq${i + 1}`), 'ueq_pragmatica', 'ueq_hedonica', 'gusto', 'confusion', 'mejora']
const csvCampo = (v) => { const s = v == null ? '' : String(v); return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s }
writeFileSync(join(SALIDA, 'respuestas.csv'), '\ufeff' + [columnas.join(','), ...participantes.map((p) => [
  p.id, p.r.created_at, p.r.edad_rango, p.r.perfil, p.r.uso_celular, p.r.dispositivo, p.r.duracion_seg,
  ...[1, 2, 3, 4].flatMap((i) => [p.r[`t${i}_completo`], p.r[`t${i}_seq`]]), ...p.r.sus, p.sus,
  ...p.r.ueq, p.prag.toFixed(2), p.hed.toFixed(2), p.r.gusto, p.r.confusion, p.r.mejora,
].map(csvCampo).join(','))].join('\n'))

if (n) await renderizar()
console.log(`Listo: ${join(SALIDA, 'resultados.md')}${n ? ` (SUS promedio ${f1(susM)}, ${adjetivo(susM)})` : ''}`)
