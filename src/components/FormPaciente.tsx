import { ShieldCheck } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { crearPaciente } from '../data/repository'
import { toast, toastError, useSesion } from '../store/session'
import type { Paciente } from '../types'
import { btn, Campo, input } from './ui'

const ALERGIAS = ['Penicilina', 'Lidocaína', 'Ibuprofeno', 'Látex']
const ANTECEDENTES = ['Hipertensión', 'Diabetes tipo 2', 'Embarazo', 'Anticoagulantes', 'Asma']

const separar = (s: string) => s.split(',').map((x) => x.trim()).filter(Boolean)

export function FormPaciente({ inicial, onGuardado, onCancelar, textoBoton = 'Registrar paciente' }: {
  inicial?: { dni?: string; nombres?: string }
  onGuardado: (p: Paciente) => void
  onCancelar?: () => void
  textoBoton?: string
}) {
  const consultorio = useSesion((s) => s.consultorio)
  const [f, setF] = useState({ nombres: inicial?.nombres ?? '', apellidos: '', dni: inicial?.dni ?? '', celular: '', email: '', otrasAlergias: '' })
  const [alergias, setAlergias] = useState<string[]>([])
  const [antecedentes, setAntecedentes] = useState<string[]>([])
  const [consentimiento, setConsentimiento] = useState(false)
  const [errores, setErrores] = useState<Record<string, string>>({})
  const [guardando, setGuardando] = useState(false)

  const alternar = (lista: string[], set: (v: string[]) => void, v: string) =>
    set(lista.includes(v) ? lista.filter((x) => x !== v) : [...lista, v])

  async function enviar(e: FormEvent) {
    e.preventDefault()
    const err: Record<string, string> = {}
    if (!f.nombres.trim()) err.nombres = 'Escribe los nombres.'
    if (!f.apellidos.trim()) err.apellidos = 'Escribe los apellidos.'
    if (!/^\d{8}$/.test(f.dni)) err.dni = 'El DNI tiene 8 dígitos.'
    if (f.celular && !/^9\d{8}$/.test(f.celular)) err.celular = 'El celular tiene 9 dígitos y empieza en 9.'
    if (f.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email.trim())) err.email = 'Escribe un correo válido o déjalo vacío.'
    if (!consentimiento) err.consentimiento = 'Sin el consentimiento no se pueden guardar sus datos.'
    setErrores(err)
    if (Object.keys(err).length || !consultorio) return
    setGuardando(true)
    try {
      const p = await crearPaciente(consultorio.id, {
        nombres: f.nombres.trim(), apellidos: f.apellidos.trim(), dni: f.dni, celular: f.celular, email: f.email.trim().toLowerCase(),
        alergias: [...alergias, ...separar(f.otrasAlergias)], antecedentes, consentimiento_datos: true,
      })
      toast(`Paciente registrado: ${p.nombres} ${p.apellidos}`)
      onGuardado(p)
    } catch (e) {
      toastError(e)
    } finally {
      setGuardando(false)
    }
  }

  const err = (k: string) => errores[k] && <p id={`err-${k}`} className="text-sm font-medium text-coral-700">{errores[k]}</p>

  return (
    <form onSubmit={enviar} noValidate className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo etiqueta="Nombres" id="fp-nombres">
          <input id="fp-nombres" className={input} value={f.nombres} autoComplete="off" aria-invalid={!!errores.nombres} aria-describedby="err-nombres"
            onChange={(e) => setF({ ...f, nombres: e.target.value })} />
          {err('nombres')}
        </Campo>
        <Campo etiqueta="Apellidos" id="fp-apellidos">
          <input id="fp-apellidos" className={input} value={f.apellidos} autoComplete="off" aria-invalid={!!errores.apellidos} aria-describedby="err-apellidos"
            onChange={(e) => setF({ ...f, apellidos: e.target.value })} />
          {err('apellidos')}
        </Campo>
        <Campo etiqueta="DNI" id="fp-dni">
          <input id="fp-dni" className={input} value={f.dni} inputMode="numeric" maxLength={8} aria-invalid={!!errores.dni} aria-describedby="err-dni"
            onChange={(e) => setF({ ...f, dni: e.target.value.replace(/\D/g, '') })} />
          {err('dni')}
        </Campo>
        <Campo etiqueta="Celular (WhatsApp)" id="fp-celular">
          <input id="fp-celular" className={input} value={f.celular} inputMode="tel" maxLength={9} placeholder="9XXXXXXXX" aria-invalid={!!errores.celular} aria-describedby="err-celular"
            onChange={(e) => setF({ ...f, celular: e.target.value.replace(/\D/g, '') })} />
          {err('celular')}
        </Campo>
        <Campo etiqueta="Correo (opcional)" id="fp-email" ayuda="Para enviarle los recordatorios automáticos de sus citas.">
          <input id="fp-email" type="email" className={input} value={f.email} autoComplete="off" aria-invalid={!!errores.email} aria-describedby="err-email"
            onChange={(e) => setF({ ...f, email: e.target.value })} />
          {err('email')}
        </Campo>
      </div>

      <fieldset>
        <legend className="mb-2 text-sm font-semibold text-stone-800">Alergias</legend>
        <div className="flex flex-wrap gap-2">
          {ALERGIAS.map((a) => (
            <button key={a} type="button" aria-pressed={alergias.includes(a)} onClick={() => alternar(alergias, setAlergias, a)}
              className={`min-h-11 rounded-full border px-4 text-sm font-medium ${alergias.includes(a) ? 'border-coral-700 bg-coral-50 text-coral-800' : 'border-bio-100 bg-white'}`}>
              {a}
            </button>
          ))}
        </div>
        <label htmlFor="fp-otras" className="mt-2 block text-sm text-stone-700">Otras alergias (separadas por coma)</label>
        <input id="fp-otras" className={`${input} mt-1`} value={f.otrasAlergias} onChange={(e) => setF({ ...f, otrasAlergias: e.target.value })} />
      </fieldset>

      <fieldset>
        <legend className="mb-2 text-sm font-semibold text-stone-800">Antecedentes</legend>
        <div className="flex flex-wrap gap-2">
          {ANTECEDENTES.map((a) => (
            <button key={a} type="button" aria-pressed={antecedentes.includes(a)} onClick={() => alternar(antecedentes, setAntecedentes, a)}
              className={`min-h-11 rounded-full border px-4 text-sm font-medium ${antecedentes.includes(a) ? 'border-coral-700 bg-coral-50 text-coral-800' : 'border-bio-100 bg-white'}`}>
              {a}
            </button>
          ))}
        </div>
      </fieldset>

      <div className={`rounded-xl border p-3 ${errores.consentimiento ? 'border-coral-600 bg-coral-50' : 'border-bio-100 bg-lienzo'}`}>
        <label className="flex cursor-pointer items-start gap-3">
          <input type="checkbox" checked={consentimiento} onChange={(e) => setConsentimiento(e.target.checked)}
            className="mt-1 size-5 shrink-0 accent-brand-700" aria-describedby="err-consentimiento" />
          <span className="text-sm text-stone-800">
            <span className="flex items-center gap-1.5 font-semibold"><ShieldCheck className="size-4 text-brand-700" aria-hidden="true" /> El paciente autoriza el tratamiento de sus datos personales</span>
            Conforme a la Ley N.º 29733, sus datos y su historia clínica se usan solo para su atención en {consultorio?.nombre ?? 'el consultorio'} y
            para recordarle sus citas. Puede pedir acceder, corregir o eliminar sus datos cuando quiera.
          </span>
        </label>
        {err('consentimiento')}
      </div>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        {onCancelar && <button type="button" className={btn.secundario} onClick={onCancelar}>Volver</button>}
        <button type="submit" className={btn.primario} disabled={guardando}>{guardando ? 'Guardando…' : textoBoton}</button>
      </div>
    </form>
  )
}
