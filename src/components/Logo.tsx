import { useId } from 'react'

/**
 * Logo de Bio Salud-Oral. Único origen del logo en la app.
 * - "principal": diente + barra vertical + "Bio" / "Salud-Oral" / "Centro odontológico" (variante oficial).
 * - "horizontal": diente + barra + "Bio Salud-Oral" en una línea (cabeceras compactas).
 * - "isotipo": solo el diente (barra superior en móvil, favicon e íconos de la PWA usan public/isotipo.svg, el mismo dibujo).
 */
export function Isotipo({ size = 40, className = '' }: { size?: number; className?: string }) {
  const id = useId().replace(/:/g, '')
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" className={className} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="0.35">
          <stop offset="0" stopColor="#12A37F" />
          <stop offset="0.55" stopColor="#0F8A68" />
          <stop offset="1" stopColor="#0B4D3B" />
        </linearGradient>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#0E7F60" />
          <stop offset="1" stopColor="#0B4D3B" />
        </linearGradient>
        <linearGradient id={`${id}y`} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#F2C400" />
          <stop offset="1" stopColor="#FFE24A" />
        </linearGradient>
      </defs>
      <path
        d="M50 25C42 18.5 33.5 15 24.5 17 13 19.6 8.6 31 11.6 43c3 11.8 8 19.6 12 30.6 3 8.4 5.2 14.4 9.4 14.4 4.6 0 5.8-7.6 8.6-14.2C43.6 68.9 46 66.5 50 66.5s6.4 2.4 8.4 7.3c2.8 6.6 4 14.2 8.6 14.2 4.2 0 6.4-6 9.4-14.4 4-11 9-18.8 12-30.6C91.4 31 87 19.6 75.5 17 66.5 15 58 18.5 50 25Z"
        fill="none" stroke={`url(#${id}g)`} strokeWidth="8" strokeLinejoin="round"
      />
      <path d="M13.5 44.5C25.5 56 46 61.2 62.5 58.4 75 56.3 83 48 86.6 35.6 80.6 45.2 70.4 50.4 58.2 51.4 43 52.6 27 50.2 13.5 44.5Z" fill={`url(#${id}s)`} />
      <path d="M61.6 35.2C63.8 28 70.6 24 78.6 25.8c1.6.4 1.4 2.8-.3 2.9-6 .3-10.6 3.6-12.8 8.6-.8 1.8-4.6 1-3.9-2.1Z" fill={`url(#${id}y)`} />
    </svg>
  )
}

type Variante = 'principal' | 'horizontal' | 'isotipo'

export function Logo({ variante = 'principal', alto = 48, claro = false }: { variante?: Variante; alto?: number; claro?: boolean }) {
  if (variante === 'isotipo') return <Isotipo size={alto} />
  const verde = claro ? 'text-white' : 'text-bio-600'
  const oscuro = claro ? 'text-white' : 'text-bio-900'
  const barra = claro ? 'bg-white/70' : 'bg-bio-900'
  if (variante === 'horizontal') {
    return (
      <span className="inline-flex items-center gap-2.5" role="img" aria-label="Bio Salud-Oral, centro odontológico">
        <Isotipo size={alto} />
        <span className={`w-[2px] self-stretch rounded-full ${barra}`} style={{ marginBlock: alto * 0.08 }} aria-hidden="true" />
        <span className="leading-none" aria-hidden="true">
          <span className="block font-display font-bold tracking-tight" style={{ fontSize: alto * 0.42 }}>
            <span className={verde}>Bio</span> <span className={oscuro}>Salud-Oral</span>
          </span>
          <span className={`mt-1 block font-medium tracking-[0.06em] ${oscuro}`} style={{ fontSize: alto * 0.24 }}>Centro odontológico</span>
        </span>
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-3" role="img" aria-label="Bio Salud-Oral, centro odontológico">
      <Isotipo size={alto} />
      <span className={`w-[3px] self-stretch rounded-full ${barra}`} style={{ marginBlock: alto * 0.04 }} aria-hidden="true" />
      <span className="leading-[0.92]" aria-hidden="true">
        <span className={`block font-display font-bold tracking-tight ${verde}`} style={{ fontSize: alto * 0.4 }}>Bio</span>
        <span className={`block font-display font-bold tracking-tight ${oscuro}`} style={{ fontSize: alto * 0.4 }}>Salud-Oral</span>
        <span className={`mt-1 block font-medium tracking-[0.08em] ${oscuro}`} style={{ fontSize: alto * 0.19 }}>Centro odontológico</span>
      </span>
    </span>
  )
}

export function FirmaKiru({ claro = false }: { claro?: boolean }) {
  return <span className={claro ? 'text-white/75' : 'text-stone-600'}>Sistema desarrollado por <b className="font-semibold">KiruOdonto</b></span>
}
