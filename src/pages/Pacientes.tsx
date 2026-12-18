import { ChevronRight, Search, UserPlus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { FormPaciente } from '../components/FormPaciente'
import { Ilustracion } from '../components/Ilustraciones'
import { AlertaMedica, btn, Cargando, Dialogo, EncabezadoPagina, input, Vacio } from '../components/ui'
import { listarCitas, listarPacientes, pacientesEnTratamiento } from '../data/repository'
import { useDatos } from '../lib/useDatos'
import { addDays } from 'date-fns'

type Filtro = 'todos' | 'proxima' | 'tratamiento' | 'alerta'

export function Pacientes() {
  const navigate = useNavigate()
  const { datos, error } = useDatos(async () => {
    const [pacientes, citas, enTratamiento] = await Promise.all([
      listarPacientes(), listarCitas(new Date(), addDays(new Date(), 60)), pacientesEnTratamiento()])
    return { pacientes, enTratamiento, conCita: new Set(citas.filter((c) => c.estado !== 'cancelada').map((c) => c.paciente_id)) }
  }, [])
  const [q, setQ] = useState('')
  const [filtro, setFiltro] = useState<Filtro>('todos')
  const [registrar, setRegistrar] = useState(false)

  const lista = useMemo(() => {
    if (!datos) return []
    const t = q.trim().toLowerCase()
    return datos.pacientes.filter((p) => {
      if (t && !`${p.nombres} ${p.apellidos} ${p.dni}`.toLowerCase().includes(t)) return false
      if (filtro === 'proxima') return datos.conCita.has(p.id)
      if (filtro === 'alerta') return p.alergias.length > 0 || p.antecedentes.length > 0
      if (filtro === 'tratamiento') return datos.enTratamiento.has(p.id)
      return true
    })
  }, [datos, q, filtro])

  const filtros: [Filtro, string][] = [['todos', 'Todos'], ['proxima', 'Con cita próxima'], ['tratamiento', 'En tratamiento'], ['alerta', 'Con alerta']]

  return (
    <div>
      <EncabezadoPagina titulo="Pacientes" subtitulo={datos ? `${datos.pacientes.length} registrados` : undefined}
        accion={<button type="button" className={btn.secundario} onClick={() => setRegistrar(true)}><UserPlus className="size-5" aria-hidden="true" /> Registrar</button>} />

      <label htmlFor="buscar" className="sr-only">Buscar por DNI o nombre</label>
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-stone-600" aria-hidden="true" />
        <input id="buscar" type="search" className={`${input} pl-11`} placeholder="Buscar por DNI o nombre" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" />
      </div>
      <div role="group" aria-label="Filtrar pacientes" className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1">
        {filtros.map(([v, t]) => (
          <button key={v} type="button" aria-pressed={filtro === v} onClick={() => setFiltro(v)}
            className={`min-h-11 shrink-0 rounded-full border px-4 text-sm font-semibold ${filtro === v ? 'border-brand-700 bg-brand-700 text-white' : 'border-bio-100 bg-white text-stone-800'}`}>
            {t}
          </button>
        ))}
      </div>

      <p className="sr-only" aria-live="polite">{datos ? `${lista.length} pacientes encontrados` : ''}</p>
      {error && <p role="alert" className="mt-4 text-coral-700">{error}</p>}
      {!datos ? <Cargando /> : lista.length === 0 ? (
        <div className="mt-6">
          <Vacio icono={<Ilustracion nombre="pacientes" />} titulo="Sin resultados" texto={q ? `Nadie coincide con “${q}”. Revisa el DNI o regístralo.` : 'No hay pacientes en este filtro.'}>
            <button type="button" className={`${btn.primario} mt-2`} onClick={() => setRegistrar(true)}>Registrar paciente</button>
          </Vacio>
        </div>
      ) : (
        <ul className="mt-4 divide-y divide-stone-200 overflow-hidden rounded-2xl border border-bio-100 bg-white">
          {lista.map((p) => (
            <li key={p.id}>
              <Link to={`/app/pacientes/${p.id}`} className="flex min-h-16 items-center gap-3 px-4 py-3 hover:bg-lienzo">
                <span className="grid size-11 shrink-0 place-items-center rounded-full bg-brand-100 font-display font-bold text-brand-800" aria-hidden="true">
                  {p.nombres[0]}{p.apellidos[0]}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold text-tinta">{p.nombres} {p.apellidos}</span>
                  <span className="flex flex-wrap items-center gap-2 text-sm text-stone-600">DNI {p.dni}
                    <AlertaMedica alergias={p.alergias} antecedentes={p.antecedentes} compacta /></span>
                </span>
                <ChevronRight className="size-5 shrink-0 text-stone-400" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      )}

      <Dialogo abierto={registrar} onCerrar={() => setRegistrar(false)} titulo="Registrar paciente">
        <FormPaciente inicial={{ dni: /^\d+$/.test(q) ? q : '' }} onCancelar={() => setRegistrar(false)}
          onGuardado={(p) => { setRegistrar(false); navigate(`/app/pacientes/${p.id}`) }} />
      </Dialogo>
    </div>
  )
}
