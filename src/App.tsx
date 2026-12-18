import { lazy, Suspense, useEffect } from 'react'
import { HashRouter, Navigate, Route, Routes, useLocation, useSearchParams } from 'react-router-dom'
import { AppLayout, Mas } from './components/AppLayout'
import { Cargando, Toasts } from './components/ui'
import { Inicio } from './pages/Inicio'

const Paciente = lazy(() => import('./pages/Paciente').then((m) => ({ default: m.Paciente })))
const Consultorio = lazy(() => import('./pages/Consultorio').then((m) => ({ default: m.Consultorio })))
const CambiarClave = lazy(() => import('./pages/Consultorio').then((m) => ({ default: m.CambiarClave })))
const Demo = lazy(() => import('./pages/Demo').then((m) => ({ default: m.Demo })))
const Hoy = lazy(() => import('./pages/Hoy').then((m) => ({ default: m.Hoy })))
const Agenda = lazy(() => import('./pages/Agenda').then((m) => ({ default: m.Agenda })))
const Pacientes = lazy(() => import('./pages/Pacientes').then((m) => ({ default: m.Pacientes })))
const Ficha = lazy(() => import('./pages/Ficha').then((m) => ({ default: m.Ficha })))
const Reportes = lazy(() => import('./pages/Reportes').then((m) => ({ default: m.Reportes })))
const Confirmaciones = lazy(() => import('./pages/Confirmaciones').then((m) => ({ default: m.Confirmaciones })))
const Espera = lazy(() => import('./pages/Espera').then((m) => ({ default: m.Espera })))
const Recall = lazy(() => import('./pages/Recall').then((m) => ({ default: m.Recall })))
const Ajustes = lazy(() => import('./pages/Ajustes').then((m) => ({ default: m.Ajustes })))
const Portal = lazy(() => import('./pages/Portal').then((m) => ({ default: m.Portal })))

function ScrollArriba() {
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return null
}

// Enlaces antiguos (/acceso y /acceso?rol=paciente) siguen funcionando.
function AccesoAntiguo() {
  const [p] = useSearchParams()
  return <Navigate to={p.get('rol') === 'paciente' ? '/paciente' : '/consultorio'} replace />
}

export default function App() {
  return (
    <HashRouter>
      <ScrollArriba />
      <Suspense fallback={<div className="mx-auto max-w-3xl p-6"><Cargando /></div>}>
        <Routes>
          <Route path="/" element={<Inicio />} />
          <Route path="/paciente" element={<Paciente />} />
          <Route path="/consultorio" element={<Consultorio />} />
          <Route path="/consultorio/clave" element={<CambiarClave />} />
          <Route path="/demo" element={<Demo />} />
          <Route path="/acceso" element={<AccesoAntiguo />} />
          <Route path="/p/:token" element={<Portal />} />
          <Route path="/app" element={<AppLayout />}>
            <Route index element={<Navigate to="hoy" replace />} />
            <Route path="hoy" element={<Hoy />} />
            <Route path="agenda" element={<Agenda />} />
            <Route path="reportes" element={<Reportes />} />
            <Route path="confirmaciones" element={<Confirmaciones />} />
            <Route path="espera" element={<Espera />} />
            <Route path="recall" element={<Recall />} />
            <Route path="pacientes" element={<Pacientes />} />
            <Route path="pacientes/:id" element={<Ficha />} />
            <Route path="ajustes" element={<Ajustes />} />
            <Route path="mas" element={<Mas />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
      <Toasts />
    </HashRouter>
  )
}
