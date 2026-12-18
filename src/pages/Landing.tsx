import { AlertTriangle, BellRing, CalendarCheck2, CheckCircle2, CircleDashed, FileHeart, Loader2, Lock, Smartphone } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Logo } from '../components/Logo'
import { btn } from '../components/ui'
import { iniciarDemo } from '../data/repository'
import { toastError, useSesion } from '../store/session'

export function useProbarDemo() {
  const navigate = useNavigate()
  const cargar = useSesion((s) => s.cargar)
  const [cargando, setCargando] = useState(false)
  const probar = async () => {
    setCargando(true)
    try {
      await iniciarDemo()
      await cargar()
      navigate('/app/hoy')
    } catch (e) {
      toastError(e)
    } finally {
      setCargando(false)
    }
  }
  return { probar, cargando }
}

export function Landing() {
  const { probar, cargando } = useProbarDemo()
  return (
    <div className="min-h-dvh bg-white">
      <div className="awayu" aria-hidden="true" />
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
        <Logo />
        <Link to="/acceso" className={btn.fantasma}>Entrar</Link>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 pt-6 pb-16 lg:grid-cols-[1.1fr_0.9fr] lg:pt-14">
          <div>
            <h1 className="text-4xl leading-[1.05] font-extrabold tracking-tight text-stone-900 sm:text-5xl lg:text-6xl">
              Tu consultorio dental, ordenado desde el celular.
            </h1>
            <p className="mt-5 max-w-xl text-lg text-stone-700">
              Agenda sin cruces de horario, historia clínica con odontograma a un toque y recordatorios por WhatsApp
              para que tus pacientes no falten. Hecho para consultorios pequeños del sur del Perú.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <button type="button" onClick={probar} disabled={cargando} className={`${btn.primario} text-lg`}>
                {cargando ? <><Loader2 className="size-5 animate-spin" aria-hidden="true" /> Preparando tu demo…</> : 'Probar demo'}
              </button>
              <Link to="/acceso?rol=paciente" className={btn.secundario}>Soy paciente</Link>
            </div>
            <p className="mt-3 text-sm text-stone-600">La demo crea un consultorio de ejemplo solo para ti, con pacientes ficticios.</p>
          </div>

          {/* Vista previa del teléfono: la pantalla "Hoy" tal como la ve el doctor */}
          <div className="relative mx-auto w-full max-w-[340px]" aria-hidden="true">
            <div className="absolute -inset-6 -z-10 rounded-[48px] bg-brand-50" />
            <div className="rounded-[40px] border-[10px] border-stone-900 bg-stone-50 shadow-2xl">
              <div className="awayu rounded-t-[28px]" />
              <div className="space-y-3 p-4">
                <p className="font-display text-lg font-extrabold">Buenos días, Dr. Javier</p>
                <div className="rounded-2xl bg-brand-800 p-4 text-white">
                  <p className="text-xs text-brand-100">Siguiente paciente · 10:30</p>
                  <p className="font-display text-lg font-bold">Juan Carlos Mamani</p>
                  <p className="text-sm text-brand-100">Endodoncia · pieza 26</p>
                  <p className="mt-2 inline-flex items-center gap-1 rounded-lg bg-coral-500 px-2 py-1 text-xs font-bold"><AlertTriangle className="size-3.5" /> Alergia: Penicilina</p>
                </div>
                {[
                  ['09:00', 'Rosa Quispe', 'Limpieza', 'bg-sky-100 text-sky-900', CalendarCheck2, 'Atendida'],
                  ['10:30', 'Juan Carlos Mamani', 'Endodoncia', 'bg-emerald-100 text-emerald-900', CheckCircle2, 'Confirmada'],
                  ['11:00', 'María Huanca', 'Control', 'bg-amber-100 text-amber-900', CircleDashed, 'Por confirmar'],
                ].map(([h, n, m, c, I, t]) => {
                  const Icono = I as typeof CheckCircle2
                  return (
                    <div key={h as string} className="flex items-center gap-3 rounded-xl bg-white p-3 shadow-sm">
                      <span className="font-display text-sm font-bold text-stone-500">{h as string}</span>
                      <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{n as string}</p><p className="text-xs text-stone-500">{m as string}</p></div>
                      <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${c}`}><Icono className="size-3" />{t as string}</span>
                    </div>
                  )
                })}
                <div className="flex items-center gap-3 rounded-xl border-2 border-dashed border-brand-300 p-3 text-sm font-semibold text-brand-800">
                  <span className="font-display text-stone-500">11:30</span> Libre · toca para agendar
                </div>
                <div className="flex items-center gap-3 rounded-xl bg-stone-100 p-3 text-sm text-stone-500">
                  <Lock className="size-4" /> 13:00 – 15:00 · Fuera de horario
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="border-t border-stone-200 bg-stone-50">
          <div className="mx-auto max-w-6xl px-5 py-16">
            <h2 className="max-w-2xl text-3xl font-extrabold tracking-tight">Del cuaderno y las fichas de papel a una app que cabe en una mano</h2>
            <div className="mt-10 grid gap-8 md:grid-cols-3">
              {[
                { I: CalendarCheck2, t: 'Nunca dos pacientes a la misma hora', d: 'Los horarios ocupados aparecen con candado. Agendar toma tres pasos: paciente, motivo y hora.' },
                { I: FileHeart, t: 'La historia clínica en segundos', d: 'Busca por DNI o nombre. Odontograma, evolución y plan de tratamiento en una sola ficha, con las alergias siempre a la vista.' },
                { I: BellRing, t: 'Menos inasistencias', d: 'Recordatorios por WhatsApp con un toque. El paciente confirma o reprograma desde su enlace y la agenda se actualiza sola.' },
              ].map(({ I, t, d }) => (
                <div key={t}>
                  <div className="grid size-12 place-items-center rounded-2xl bg-brand-700 text-white"><I className="size-6" aria-hidden="true" /></div>
                  <h3 className="mt-4 text-xl font-bold">{t}</h3>
                  <p className="mt-2 text-stone-700">{d}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto flex max-w-6xl flex-col items-start gap-6 px-5 py-16 md:flex-row md:items-center md:justify-between">
          <div className="flex items-start gap-4">
            <Smartphone className="mt-1 size-8 shrink-0 text-brand-700" aria-hidden="true" />
            <div>
              <h2 className="text-2xl font-extrabold">Instálala en tu celular como una app</h2>
              <p className="mt-1 max-w-xl text-stone-700">Funciona en el navegador, se instala en la pantalla de inicio y sigue mostrando tu agenda aunque la señal falle.</p>
            </div>
          </div>
          <button type="button" onClick={probar} disabled={cargando} className={btn.primario}>Probar demo</button>
        </section>
      </main>

      <footer className="border-t border-stone-200 py-8 text-center text-sm text-stone-600">
        KiruOdonto — “kiru” significa diente en quechua. Proyecto del curso Interacción Humano Computador, UNAP.
      </footer>
    </div>
  )
}
