/* Base compartida de las 3 propuestas visuales de Bio Salud-Oral (HTML estático).
   Cada opción define window.TEMA = { nombre, publica(m), hoy(m), ficha(m), tablero } y llama a montar(). */

// ---------------------------------------------------------------- Datos ----
const D = {
  consultorio: { nombre: 'Bio Salud-Oral', ciudad: 'Juliaca, Puno', direccion: 'Jr. Ilave 315, Juliaca', wa: '+51 9XX XXX XXX' },
  horario: [['Lunes a viernes', '9:00 – 13:00 · 15:00 – 19:00'], ['Sábado', '9:00 – 13:00 · 15:00 – 19:00'], ['Domingo', 'Cerrado']],
  servicios: [
    ['evaluacion', 'Evaluación', 'Revisión completa y plan claro desde la primera cita.'],
    ['limpieza', 'Limpieza dental', 'Profilaxis y destartraje para encías sanas.'],
    ['resina', 'Curaciones', 'Resinas del color de tu diente.'],
    ['endodoncia', 'Endodoncia', 'Tratamiento de conducto para salvar tu pieza.'],
    ['extraccion', 'Extracciones', 'Incluye terceras molares, con indicaciones claras.'],
    ['ortodoncia', 'Ortodoncia', 'Brackets y controles mensuales.'],
  ],
  libres: [['Hoy', '11:30'], ['Hoy', '16:30'], ['Mañana', '09:00'], ['Mañana', '10:30'], ['Sáb 19', '15:00']],
  siguiente: { hora: '10:30', nombre: 'Juan Carlos Mamani Condori', motivo: 'Endodoncia · pieza 26', dur: '45 min', alerta: 'Alergia: Penicilina', en: 'en 12 min' },
  hoy: [
    { h: '09:00', n: 'Rosa Quispe Mamani', m: 'Limpieza', e: 'atendida' },
    { h: '09:30', n: 'Luis Alberto Condori Ccama', m: 'Control', e: 'atendida' },
    { h: '10:30', n: 'Juan Carlos Mamani Condori', m: 'Endodoncia', e: 'confirmada', a: 'Penicilina', ahora: true },
    { h: '11:00', n: 'María Elena Huanca Apaza', m: 'Evaluación', e: 'por_confirmar', a: 'Hipertensión' },
    { h: '11:30', libre: true },
    { h: '12:00', n: 'Carmen Rosa Apaza Ticona', m: 'Curación/resina', e: 'confirmada', a: 'Lidocaína' },
    { h: '13:00', fuera: '13:00 – 15:00 · Refrigerio' },
    { h: '15:00', n: 'Pedro Pablo Choque Flores', m: 'Control', e: 'por_confirmar', a: 'Diabetes tipo 2' },
    { h: '16:00', n: 'Ana Lucía Ticona Pari', m: 'Ortodoncia', e: 'confirmada' },
    { h: '16:30', libre: true },
    { h: '17:00', n: 'Jorge Luis Flores Quispe', m: 'Evaluación', e: 'cancelada' },
  ],
  kpis: [['Citas hoy', '9', '+2 vs. jueves pasado'], ['Confirmadas', '5', 'de 7 pendientes'], ['Por confirmar mañana', '4', 'envía recordatorios'], ['Asistencia semanal', '92%', '3 inasistencias']],
  semana: [['L', 11, 1], ['M', 9, 0], ['M', 12, 1], ['J', 9, 0], ['V', 10, 1], ['S', 7, 0]],
  paciente: { nombre: 'Juan Carlos Mamani Condori', dni: '40174258', edad: 32, cel: '987 654 321', alerta: 'Alergia: Penicilina' },
  hallazgos: { 18: { tooth: 'ausente' }, 11: { tooth: 'corona', est: 'hecho' }, 26: { tooth: 'endodoncia', est: 'tratar', faces: { o: 'caries' } }, 37: { faces: { m: 'caries' } }, 46: { faces: { o: 'rest' } }, 48: { tooth: 'extraccion' }, 24: { faces: { d: 'caries' } }, 36: { tooth: 'sellante', est: 'hecho' } },
}

const ESTADOS = {
  por_confirmar: ['Por confirmar', 'ambar', 'dashed'],
  confirmada: ['Confirmada', 'verde', 'check'],
  atendida: ['Atendida', 'azul', 'done'],
  cancelada: ['Cancelada', 'gris', 'ban'],
  no_asistio: ['No asistió', 'rojo', 'userx'],
}

// ---------------------------------------------------------------- Íconos ----
const P = {
  home: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  cal: 'M7 3v3M17 3v3M4 8h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z',
  users: 'M16 20v-1.5a3.5 3.5 0 0 0-3.5-3.5h-5A3.5 3.5 0 0 0 4 18.5V20M10 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM20 20v-1.5a3.5 3.5 0 0 0-2.5-3.35M15.5 4.15a3.5 3.5 0 0 1 0 6.7',
  chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
  plus: 'M12 5v14M5 12h14',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-4.3-4.3',
  alert: 'M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z',
  clock: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 6v6l4 2',
  check: 'M20 6 9 17l-5-5',
  done: 'M9 11l3 3 8-8M20 12v7a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h11',
  dashed: 'M12 2a10 10 0 0 1 0 20M12 22a10 10 0 0 1 0-20',
  ban: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM4.9 4.9l14.2 14.2',
  userx: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM17 8l5 5M22 8l-5 5',
  pin: 'M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  chev: 'm9 18 6-6-6-6',
  back: 'm15 18-6-6 6-6',
  menu: 'M4 6h16M4 12h16M4 18h16',
  bell: 'M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 0 0 3.4 0',
  msg: 'M21 11.5a8.4 8.4 0 0 1-12.3 7.5L3 21l2-5.6A8.4 8.4 0 1 1 21 11.5z',
  lock: 'M5 11h14v10H5zM8 11V7a4 4 0 1 1 8 0v4',
  undo: 'M9 14 4 9l5-5M4 9h11a5 5 0 0 1 0 10h-3',
  zoom: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-4.3-4.3M11 8v6M8 11h6',
}
const ic = (n, s = 20, extra = '') => `<svg class="ic ${extra}" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${P[n]}"/></svg>`
const icWa = (s = 20) => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 2.9 2.9 0 0 0-.9 2.2 5 5 0 0 0 1 2.7 11.5 11.5 0 0 0 4.4 3.9c1.6.7 2.3.8 3.1.6a2.7 2.7 0 0 0 1.8-1.2 2.2 2.2 0 0 0 .1-1.3c0-.1-.2-.2-.5-.3z"/></svg>`

// -------------------------------------------------- Ilustraciones servicios ----
// Trazos simples con 2 colores del tema (var(--il1) principal, var(--il2) acento).
const ILUS = {
  evaluacion: `<circle cx="34" cy="34" r="18" fill="var(--il2)" opacity=".25"/><path d="M22 22c4-3 9-3 12 0 3-3 8-3 12 0 3 4 1 10-1 14-2 5-2 14-5 14-2 0-2-7-6-7s-4 7-6 7c-3 0-3-9-5-14-2-4-4-10-1-14z" fill="#fff" stroke="var(--il1)" stroke-width="2.4" stroke-linejoin="round"/><circle cx="50" cy="48" r="8" fill="none" stroke="var(--il1)" stroke-width="2.6"/><path d="m56 54 6 6" stroke="var(--il1)" stroke-width="3" stroke-linecap="round"/>`,
  limpieza: `<path d="M18 30c4-3 9-3 12 0 3-3 8-3 12 0 3 4 1 10-1 14-2 5-2 14-5 14-2 0-2-7-6-7s-4 7-6 7c-3 0-3-9-5-14-2-4-4-10-1-14z" fill="#fff" stroke="var(--il1)" stroke-width="2.4" stroke-linejoin="round"/><path d="M44 12l3 6 6 3-6 3-3 6-3-6-6-3 6-3z" fill="var(--il2)"/><path d="M54 32l1.6 3.4L59 37l-3.4 1.6L54 42l-1.6-3.4L49 37l3.4-1.6z" fill="var(--il2)"/>`,
  resina: `<path d="M18 24c4-3 9-3 12 0 3-3 8-3 12 0 3 4 1 10-1 14-2 5-2 14-5 14-2 0-2-7-6-7s-4 7-6 7c-3 0-3-9-5-14-2-4-4-10-1-14z" fill="#fff" stroke="var(--il1)" stroke-width="2.4" stroke-linejoin="round"/><path d="M26 28c2 2 6 2 8 0" stroke="var(--il2)" stroke-width="5" stroke-linecap="round"/><path d="M46 46l12-12M54 30l6 6" stroke="var(--il1)" stroke-width="2.6" stroke-linecap="round"/>`,
  endodoncia: `<path d="M22 14c4-3 9-3 12 0 3-3 8-3 12 0 3 4 1 10-1 14-1.5 4-2 22-6 26-1.5 1.5-3-12-5-12s-3.5 13.5-5 12c-4-4-4.5-22-6-26-2-4-4-10-1-14z" fill="#fff" stroke="var(--il1)" stroke-width="2.4" stroke-linejoin="round"/><path d="M30 30v18M38 30v18" stroke="var(--il2)" stroke-width="3" stroke-linecap="round"/>`,
  extraccion: `<path d="M22 30c4-3 9-3 12 0 3-3 8-3 12 0 3 4 1 10-1 14-2 5-2 14-5 14-2 0-2-7-6-7s-4 7-6 7c-3 0-3-9-5-14-2-4-4-10-1-14z" fill="#fff" stroke="var(--il1)" stroke-width="2.4" stroke-linejoin="round" transform="rotate(-12 34 44)"/><path d="M40 10v12M34 16l6-6 6 6" stroke="var(--il2)" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`,
  ortodoncia: `<path d="M10 30q24 18 48 0" fill="none" stroke="var(--il1)" stroke-width="2.4"/><g fill="#fff" stroke="var(--il1)" stroke-width="2.2">${[14, 24, 34, 44, 54].map((x, i) => `<rect x="${x - 4}" y="${30 + [3, 7, 9, 7, 3][i] - 7}" width="8" height="12" rx="2"/>`).join('')}</g><path d="M12 33q22 14 44 0" fill="none" stroke="var(--il2)" stroke-width="2.6"/>`,
}
const ilus = (k, s = 64) => `<svg width="${s}" height="${s}" viewBox="0 0 68 68" aria-hidden="true">${ILUS[k]}</svg>`

// --------------------------------------------------- Odontograma anatómico ----
const tipo = (n) => { const d = n % 10; return d <= 2 ? 'incisivo' : d === 3 ? 'canino' : d <= 5 ? 'premolar' : 'molar' }
// Silueta vestibular de un diente inferior (corona arriba, raíz abajo) en caja 40×70.
const FORMAS = {
  incisivo: { corona: 'M12 4 Q20 1 28 4 L29 27 Q20 32 11 27 Z', raiz: ['M12.5 28 Q20 31 27.5 28 L23 64 Q20 68 17 64 Z'], canal: ['M20 31 L20 62'] },
  canino: { corona: 'M11 9 Q20 -1 29 9 L29 28 Q20 33 11 28 Z', raiz: ['M12.5 29 Q20 32 27.5 29 L22.5 67 Q20 70 17.5 67 Z'], canal: ['M20 32 L20 65'] },
  premolar: { corona: 'M8 8 Q12 1 20 4 Q28 1 32 8 L31 28 Q20 33 9 28 Z', raiz: ['M11 29 Q20 32 29 29 L23 62 Q20 66 17 62 Z'], canal: ['M20 32 L20 60'] },
  molar: { corona: 'M3 8 Q7 1 13 4 Q20 0 27 4 Q33 1 37 8 L36 28 Q20 34 4 28 Z', raiz: ['M6 29 L10 62 Q12.5 65 15 62 L18 31 Z', 'M22 31 L25 62 Q27.5 65 30 62 L34 29 Z'], canal: ['M11 33 L12 60', 'M29 33 L28 60'] },
}

/* Diente con forma anatómica. h = hallazgos de la pieza. sup = arcada superior (se voltea). */
function dienteSVG(n, opts = {}) {
  const h = D.hallazgos[n] || {}
  const f = FORMAS[tipo(n)]
  const sup = Math.floor(n / 10) <= 2
  const w = opts.w ?? 34
  const col = (est) => (est === 'hecho' ? 'var(--azul-clin)' : 'var(--rojo-clin)')
  const ausente = h.tooth === 'ausente'
  let extra = ''
  if (h.tooth === 'endodoncia') extra += f.canal.map((c) => `<path d="${c}" stroke="${col(h.est)}" stroke-width="3" stroke-linecap="round"/>`).join('')
  if (h.tooth === 'corona') extra += `<path d="${f.corona}" fill="none" stroke="${col(h.est)}" stroke-width="3.2"/>`
  if (h.tooth === 'sellante') extra += `<text x="20" y="22" text-anchor="middle" font-size="12" font-weight="800" fill="${col(h.est)}" ${sup ? 'transform="scale(1,-1) translate(0,-36)"' : ''}>S</text>`
  if (ausente || h.tooth === 'extraccion') extra += `<path d="M5 6 L35 62 M35 6 L5 62" stroke="${ausente ? 'var(--azul-clin)' : 'var(--rojo-clin)'}" stroke-width="3.2" stroke-linecap="round"/>`
  const caries = Object.values(h.faces || {}).includes('caries')
  const cuerpo = `<g opacity="${ausente ? 0.35 : 1}">${f.raiz.map((r) => `<path d="${r}" fill="var(--raiz)" stroke="var(--trazo)" stroke-width="1.4" stroke-linejoin="round"/>`).join('')}<path d="${f.corona}" fill="${caries ? 'var(--corona-alerta)' : 'var(--corona)'}" stroke="var(--trazo)" stroke-width="1.5" stroke-linejoin="round"/></g>`
  return `<svg class="diente${opts.sel ? ' sel' : ''}" width="${w}" height="${w * 1.75}" viewBox="0 0 40 70" aria-hidden="true"><g ${sup ? 'transform="translate(0,70) scale(1,-1)"' : ''}>${cuerpo}${extra}</g></svg>`
}

// Diagrama circular de 5 caras (vestibular arriba en superior).
function arco(cx, cy, r1, r2, a1, a2) {
  const p = (r, a) => [cx + r * Math.cos((a * Math.PI) / 180), cy + r * Math.sin((a * Math.PI) / 180)]
  const [x1, y1] = p(r2, a1), [x2, y2] = p(r2, a2), [x3, y3] = p(r1, a2), [x4, y4] = p(r1, a1)
  return `M${x1} ${y1} A${r2} ${r2} 0 0 1 ${x2} ${y2} L${x3} ${y3} A${r1} ${r1} 0 0 0 ${x4} ${y4} Z`
}
function carasSVG(n, size = 30, etiquetas = false) {
  const h = (D.hallazgos[n] || {}).faces || {}
  const sup = Math.floor(n / 10) <= 2
  const der = [1, 4].includes(Math.floor(n / 10)) // a la izquierda de la pantalla: mesial a la derecha
  const pos = { top: sup ? 'v' : 'l', bottom: sup ? 'l' : 'v', right: der ? 'm' : 'd', left: der ? 'd' : 'm' }
  const color = (c) => (h[c] === 'caries' ? 'var(--rojo-clin)' : h[c] === 'rest' ? 'var(--azul-clin)' : 'var(--cara)')
  const s = (k, a1, a2) => `<path d="${arco(20, 20, 7, 18, a1, a2)}" fill="${color(pos[k])}" stroke="var(--trazo)" stroke-width="1"/>`
  const lab = etiquetas ? `<g font-size="3.4" font-weight="700" fill="var(--tinta-suave)" text-anchor="middle"><text x="20" y="1.2">${sup ? 'Vestibular' : 'Lingual'}</text><text x="20" y="42">${sup ? 'Palatina' : 'Vestibular'}</text><text x="-1" y="21">${der ? 'Distal' : 'Mesial'}</text><text x="41" y="21">${der ? 'Mesial' : 'Distal'}</text></g>` : ''
  return `<svg class="caras" width="${size}" height="${size}" viewBox="${etiquetas ? '-15 -4 70 50' : '0 0 40 40'}" aria-hidden="true">${s('top', 225, 315)}${s('right', 315, 405)}${s('bottom', 45, 135)}${s('left', 135, 225)}<circle cx="20" cy="20" r="7" fill="${color('o')}" stroke="var(--trazo)" stroke-width="1"/>${lab}</svg>`
}

const ARCADAS = { sup: [[18, 17, 16, 15, 14, 13, 12, 11], [21, 22, 23, 24, 25, 26, 27, 28]], inf: [[48, 47, 46, 45, 44, 43, 42, 41], [31, 32, 33, 34, 35, 36, 37, 38]] }
function descripcion(n) {
  const h = D.hallazgos[n]
  if (!h) return `Pieza ${n}: sana`
  const nom = { caries: 'caries', rest: 'restauración' }
  const caras = { o: 'oclusal', v: 'vestibular', l: 'lingual', m: 'mesial', d: 'distal' }
  const partes = []
  if (h.tooth) partes.push({ ausente: 'ausente', extraccion: 'extracción indicada', corona: 'corona realizada', endodoncia: 'endodoncia por tratar', sellante: 'sellante realizado' }[h.tooth])
  for (const [c, t] of Object.entries(h.faces || {})) partes.push(`${nom[t]} ${caras[c]}`)
  return `Pieza ${n}: ${partes.join(', ')}`
}
function odontograma({ movil = false, sel = 26, arcada = 'sup' } = {}) {
  const pieza = (n) => `<button class="pieza${n === sel ? ' activa' : ''}${D.hallazgos[n] ? ' con' : ''}" aria-label="${descripcion(n)}">${Math.floor(n / 10) <= 2 ? `<span class="num">${n}</span>${dienteSVG(n, { w: movil ? 30 : 34 })}${carasSVG(n, movil ? 26 : 30)}` : `${carasSVG(n, movil ? 26 : 30)}${dienteSVG(n, { w: movil ? 30 : 34 })}<span class="num">${n}</span>`}</button>`
  const fila = ([a, b]) => `<div class="fila">${a.map(pieza).join('')}<span class="linea-media"></span>${b.map(pieza).join('')}</div>`
  if (movil) return `<div class="odo"><div class="arcada-toggle"><button class="on">Superior</button><button>Inferior</button></div><div class="odo-scroll">${fila(ARCADAS[arcada])}</div></div>`
  return `<div class="odo">${fila(ARCADAS.sup)}<div class="sep-arcadas"></div>${fila(ARCADAS.inf)}</div>`
}
function zoomPieza(n = 26) {
  return `<div class="zoom">
    <div class="zoom-diente">${dienteSVG(n, { w: 92 })}${carasSVG(n, 150, true)}</div>
    <div class="zoom-info">
      <p class="zoom-tit">Pieza ${n} · ${tipo(n)} superior izquierdo</p>
      <ul class="zoom-lista"><li><span class="pto rojo"></span>Endodoncia · por tratar</li><li><span class="pto rojo"></span>Caries · cara oclusal</li></ul>
      <p class="zoom-ayuda">Toca una cara para marcarla con el hallazgo elegido.</p>
    </div></div>`
}
const PALETA = [['caries', 'Caries'], ['rest', 'Restauración'], ['ausente', 'Ausente'], ['extraccion', 'Extracción'], ['corona', 'Corona'], ['endodoncia', 'Endodoncia'], ['sellante', 'Sellante']]
function muestra(k) {
  const m = {
    caries: `<circle cx="10" cy="10" r="8" fill="var(--cara)" stroke="var(--trazo)"/><circle cx="10" cy="10" r="3.4" fill="var(--rojo-clin)"/>`,
    rest: `<circle cx="10" cy="10" r="8" fill="var(--cara)" stroke="var(--trazo)"/><circle cx="10" cy="10" r="3.4" fill="var(--azul-clin)"/>`,
    ausente: `<path d="M4 4l12 12M16 4 4 16" stroke="var(--azul-clin)" stroke-width="2.6" stroke-linecap="round"/>`,
    extraccion: `<path d="M4 4l12 12M16 4 4 16" stroke="var(--rojo-clin)" stroke-width="2.6" stroke-linecap="round"/>`,
    corona: `<circle cx="10" cy="10" r="7" fill="none" stroke="var(--azul-clin)" stroke-width="2.6"/>`,
    endodoncia: `<path d="M10 2v16" stroke="var(--rojo-clin)" stroke-width="2.8" stroke-linecap="round"/>`,
    sellante: `<text x="10" y="15" text-anchor="middle" font-size="14" font-weight="800" fill="var(--azul-clin)">S</text>`,
  }[k]
  return `<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">${m}</svg>`
}
const paleta = (activa = 'caries') => `<div class="paleta" role="group" aria-label="Hallazgo">${PALETA.map(([k, t]) => `<button class="chip-h${k === activa ? ' on' : ''}" aria-pressed="${k === activa}">${muestra(k)}${t}</button>`).join('')}</div>`

// Barras de la semana (atendidas vs. inasistencias) en SVG puro, para la maqueta.
function barras(alto = 90) {
  const max = 13, w = 22, gap = 14
  return `<svg class="barras" viewBox="0 0 ${D.semana.length * (w + gap)} ${alto + 18}" width="100%" height="${alto + 18}" aria-label="Citas por día esta semana">${D.semana.map(([d, a, f], i) => {
    const x = i * (w + gap), ha = (a / max) * alto, hf = (f / max) * alto
    return `<rect x="${x}" y="${alto - ha}" width="${w}" height="${ha}" rx="5" fill="var(--barra)"/>${f ? `<rect x="${x}" y="${alto - ha - hf - 2}" width="${w}" height="${hf + 2}" rx="4" fill="var(--rojo-clin)"/>` : ''}<text x="${x + w / 2}" y="${alto + 14}" text-anchor="middle" font-size="11" fill="var(--tinta-suave)">${d}</text>`
  }).join('')}</svg>`
}

// Mapa ilustrado (en la implementación se usa un iframe de Google Maps con la dirección configurable).
const mapa = () => `<svg class="mapa" viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice" aria-label="Mapa de ubicación de ${D.consultorio.direccion}"><rect width="400" height="240" fill="var(--mapa-fondo)"/><g stroke="var(--mapa-calle)" stroke-width="14" fill="none"><path d="M-10 70 L410 50"/><path d="M-10 170 L410 190"/><path d="M90 -10 L120 250"/><path d="M270 -10 L250 250"/></g><g stroke="var(--mapa-calle)" stroke-width="6" fill="none" opacity=".8"><path d="M-10 120 L410 118"/><path d="M190 -10 L185 250"/><path d="M340 -10 L350 250"/></g><path d="M300 200 q40 -30 110 -20 v60 h-110z" fill="var(--mapa-agua)"/><text x="196" y="112" font-size="10" fill="var(--tinta-suave)" transform="rotate(-1 196 112)">Jr. Ilave</text><g transform="translate(188 92)"><path d="M0 -34c-11 0-19 8-19 18 0 13 19 30 19 30s19-17 19-30c0-10-8-18-19-18z" fill="var(--pin)"/><circle cx="0" cy="-16" r="6.5" fill="#fff"/></g></svg>`

// ------------------------------------------------------------------ Montaje ----
function montar() {
  const T = window.TEMA
  const v = new URLSearchParams(location.search).get('v')
  if (v && T[v]) {
    document.documentElement.classList.add('pantalla')
    const m = window.innerWidth < 768
    document.body.innerHTML = T[v](m)
    document.body.classList.add(m ? 'es-movil' : 'es-escritorio', 'v-' + v)
    return
  }
  document.documentElement.classList.add('tablero')
  const pant = [['publica', 'Página pública'], ['hoy', 'Consultorio · Hoy'], ['ficha', 'Ficha · Odontograma']]
  document.body.innerHTML = `${T.tablero()}${pant.map(([k, t]) => `
    <section class="tb-fila"><h2 class="tb-h">${t}</h2><div class="tb-marcos">
      <figure class="tb-marco esc"><div class="tb-esc"><iframe src="?v=${k}" width="1280" height="820" title="${t} en escritorio" loading="lazy"></iframe></div><figcaption>Escritorio · 1280 px</figcaption></figure>
      <figure class="tb-marco mov"><div class="tb-mov"><iframe src="?v=${k}" width="390" height="844" title="${t} en móvil" loading="lazy"></iframe></div><figcaption>Móvil · 390 px</figcaption></figure>
    </div></section>`).join('')}`
}
