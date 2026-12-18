// Ilustraciones propias en SVG (sin fotos de stock). Paleta del logo: verdes + brillo amarillo.
const V = '#0c6b53' // trazo principal
const M = '#12a37f' // menta
const S = '#f2c400' // brillo
const F = '#e8f6f0' // fondo suave

const diente = (x = 0, y = 0, k = 1, relleno = '#fff') => (
  <path transform={`translate(${x} ${y}) scale(${k})`} d="M0 6c4-3 9-3 12 0 3-3 8-3 12 0 3 4 1 10-1 14-2 5-2 14-5 14-2 0-2-7-6-7s-4 7-6 7c-3 0-3-9-5-14-2-4-4-10-1-14z"
    fill={relleno} stroke={V} strokeWidth={2.4 / k} strokeLinejoin="round" />
)

const SERVICIOS: Record<string, React.ReactNode> = {
  evaluacion: (<>
    <circle cx="34" cy="34" r="22" fill={F} />{diente(14, 18, 1)}
    <circle cx="50" cy="48" r="8" fill="#fff" stroke={V} strokeWidth="2.6" /><path d="m56 54 6 6" stroke={V} strokeWidth="3" strokeLinecap="round" />
  </>),
  limpieza: (<>
    <circle cx="34" cy="36" r="22" fill={F} />{diente(16, 24, 1)}
    <path d="M46 10l3 6 6 3-6 3-3 6-3-6-6-3 6-3z" fill={S} /><path d="M55 32l1.6 3.4L60 37l-3.4 1.6L55 42l-1.6-3.4L50 37l3.4-1.6z" fill={S} />
  </>),
  resina: (<>
    <circle cx="34" cy="36" r="22" fill={F} />{diente(14, 20, 1)}
    <path d="M22 26c2 2 6 2 8 0" stroke={M} strokeWidth="5" strokeLinecap="round" /><path d="M44 48l12-12M52 32l6 6" stroke={V} strokeWidth="2.6" strokeLinecap="round" />
  </>),
  endodoncia: (<>
    <circle cx="34" cy="36" r="24" fill={F} />
    <path d="M20 14c4-3 9-3 12 0 3-3 8-3 12 0 3 4 1 10-1 14-1.5 4-2 22-6 26-1.5 1.5-3-12-5-12s-3.5 13.5-5 12c-4-4-4.5-22-6-26-2-4-4-10-1-14z" fill="#fff" stroke={V} strokeWidth="2.4" strokeLinejoin="round" />
    <path d="M28 30v18M36 30v18" stroke={M} strokeWidth="3" strokeLinecap="round" />
  </>),
  extraccion: (<>
    <circle cx="34" cy="38" r="22" fill={F} /><g transform="rotate(-12 34 44)">{diente(20, 28, 1)}</g>
    <path d="M42 8v12M36 14l6-6 6 6" stroke={S} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
  </>),
  ortodoncia: (<>
    <circle cx="34" cy="34" r="24" fill={F} />
    <path d="M8 28q26 20 52 0" fill="none" stroke={V} strokeWidth="2.4" />
    {[12, 23, 34, 45, 56].map((x, i) => <rect key={x} x={x - 4} y={28 + [3, 7, 9, 7, 3][i] - 7} width="8" height="12" rx="2" fill="#fff" stroke={V} strokeWidth="2.2" />)}
    <path d="M10 31q24 15 48 0" fill="none" stroke={M} strokeWidth="2.6" />
  </>),
}

export function IlustracionServicio({ tipo, size = 64 }: { tipo: keyof typeof SERVICIOS | string; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 68 68" aria-hidden="true">{SERVICIOS[tipo]}</svg>
}

const ESTADOS: Record<string, React.ReactNode> = {
  agenda: (<>
    <ellipse cx="60" cy="86" rx="40" ry="6" fill={F} />
    <rect x="22" y="18" width="76" height="62" rx="12" fill="#fff" stroke={V} strokeWidth="2.6" />
    <path d="M22 34h76" stroke={V} strokeWidth="2.6" /><path d="M40 12v12M80 12v12" stroke={V} strokeWidth="3" strokeLinecap="round" />
    {[0, 1, 2].map((r) => [0, 1, 2, 3].map((c) => <rect key={`${r}${c}`} x={32 + c * 16} y={42 + r * 12} width="10" height="7" rx="2.5" fill={r === 1 && c === 2 ? M : F} />))}
    <path d="M92 18l3 6 6 3-6 3-3 6-3-6-6-3 6-3z" fill={S} />
  </>),
  pacientes: (<>
    <ellipse cx="60" cy="86" rx="40" ry="6" fill={F} />
    <circle cx="52" cy="46" r="26" fill="#fff" stroke={V} strokeWidth="2.8" />
    <path d="m71 65 16 16" stroke={V} strokeWidth="5" strokeLinecap="round" />
    <g transform="translate(40 34)">{diente(0, 0, 1, F)}</g>
  </>),
  alDia: (<>
    <ellipse cx="60" cy="86" rx="40" ry="6" fill={F} />
    <circle cx="60" cy="46" r="30" fill={M} />
    <path d="m46 47 10 10 19-20" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    <path d="M96 20l3 6 6 3-6 3-3 6-3-6-6-3 6-3z" fill={S} /><path d="M24 22l2 4 4 2-4 2-2 4-2-4-4-2 4-2z" fill={S} />
  </>),
  espera: (<>
    <ellipse cx="60" cy="86" rx="40" ry="6" fill={F} />
    <path d="M40 14h40M40 80h40" stroke={V} strokeWidth="3.2" strokeLinecap="round" />
    <path d="M44 14c0 18 16 22 16 33S44 62 44 80h32c0-18-16-22-16-33s16-15 16-33z" fill="#fff" stroke={V} strokeWidth="2.6" strokeLinejoin="round" />
    <path d="M50 74c4-6 16-6 20 0z" fill={M} /><path d="M52 24h16c-2 6-8 9-8 12-0-3-6-6-8-12z" fill={S} />
  </>),
  recall: (<>
    <ellipse cx="60" cy="86" rx="40" ry="6" fill={F} />
    <path d="M86 46a26 26 0 1 1-8-18.7" fill="none" stroke={V} strokeWidth="3" strokeLinecap="round" />
    <path d="M80 16v12H68" fill="none" stroke={V} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    <g transform="translate(48 34)">{diente(0, 0, 1, F)}</g>
  </>),
  error: (<>
    <ellipse cx="60" cy="86" rx="40" ry="6" fill={F} />
    <path d="M36 66h48a16 16 0 0 0 0-32 22 22 0 0 0-42-4 18 18 0 0 0-6 36z" fill="#fff" stroke={V} strokeWidth="2.6" strokeLinejoin="round" />
    <path d="M52 44l16 16M68 44 52 60" stroke="#d6303a" strokeWidth="3.4" strokeLinecap="round" />
  </>),
}

export function Ilustracion({ nombre, size = 120 }: { nombre: keyof typeof ESTADOS | string; size?: number }) {
  return <svg width={size} height={size * 0.8} viewBox="0 0 120 96" aria-hidden="true">{ESTADOS[nombre]}</svg>
}

/** Pasos ilustrados del acceso del paciente. */
export function IlustracionPaso({ paso }: { paso: 1 | 2 | 3 }) {
  return (
    <svg width="96" height="80" viewBox="0 0 120 100" aria-hidden="true">
      <ellipse cx="60" cy="92" rx="38" ry="5" fill={F} />
      {paso === 1 && (<>
        <rect x="36" y="8" width="48" height="80" rx="10" fill="#fff" stroke={V} strokeWidth="2.6" />
        <rect x="42" y="22" width="34" height="22" rx="7" fill="#e7f8ee" /><path d="M46 30h22M46 36h14" stroke={V} strokeWidth="2.2" strokeLinecap="round" />
        <rect x="46" y="50" width="32" height="16" rx="6" fill={M} />
        <text x="62" y="62" textAnchor="middle" fontSize="11" fontWeight="800" fill="#fff" fontFamily="sans-serif">4821</text>
        <path d="M94 18l2.5 5 5 2.5-5 2.5-2.5 5-2.5-5-5-2.5 5-2.5z" fill={S} />
      </>)}
      {paso === 2 && (<>
        <rect x="18" y="22" width="84" height="56" rx="10" fill="#fff" stroke={V} strokeWidth="2.6" />
        <circle cx="42" cy="46" r="10" fill={F} stroke={V} strokeWidth="2.2" /><path d="M30 66c3-7 21-7 24 0" stroke={V} strokeWidth="2.2" fill="none" />
        <path d="M62 40h28M62 50h20M62 60h24" stroke={V} strokeWidth="2.6" strokeLinecap="round" />
        <rect x="58" y="14" width="40" height="14" rx="7" fill={S} /><text x="78" y="24.5" textAnchor="middle" fontSize="9" fontWeight="800" fill={V} fontFamily="sans-serif">DNI</text>
      </>)}
      {paso === 3 && (<>
        <rect x="24" y="18" width="72" height="64" rx="12" fill="#fff" stroke={V} strokeWidth="2.6" />
        <path d="M24 34h72" stroke={V} strokeWidth="2.6" /><path d="M42 12v12M78 12v12" stroke={V} strokeWidth="3" strokeLinecap="round" />
        <circle cx="60" cy="58" r="15" fill={M} /><path d="m53 58 5 5 9-10" stroke="#fff" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </>)}
    </svg>
  )
}
