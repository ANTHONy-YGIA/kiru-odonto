export function Isotipo({ className = 'size-9' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect width="64" height="64" rx="16" fill="#0F766E" />
      <path d="M32 14.5c-3.4-2.6-8.2-3.6-12-1.2-4.4 2.8-5.4 8.6-3.8 14.2 1 3.4 2.6 5.6 3.2 9.4.8 5.2 1.4 13.2 5.2 13.2 3.2 0 3.6-6.6 4.6-10.6.6-2.2 1.4-3 2.8-3s2.2.8 2.8 3c1 4 1.4 10.6 4.6 10.6 3.8 0 4.4-8 5.2-13.2.6-3.8 2.2-6 3.2-9.4 1.6-5.6.6-11.4-3.8-14.2-3.8-2.4-8.6-1.4-12 1.2z" fill="#fff" />
      <path d="M29.5 19.5h5v3h3v3h3v5h-3v3h-3v3h-5v-3h-3v-3h-3v-5h3v-3h3z" fill="#0F766E" />
      <rect x="30.5" y="26.5" width="3" height="3" fill="#F2545B" />
    </svg>
  )
}

export function Logo({ claro = false }: { claro?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <Isotipo />
      <span className={`font-display text-xl font-extrabold tracking-tight ${claro ? 'text-white' : 'text-stone-900'}`}>
        Kiru<span className={claro ? 'text-brand-200' : 'text-brand-700'}>Odonto</span>
      </span>
    </span>
  )
}
