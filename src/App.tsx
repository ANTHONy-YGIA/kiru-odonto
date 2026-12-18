import { useEffect } from 'react'
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AppLayout, Mas } from './components/AppLayout'
import { Toasts } from './components/ui'
import { Acceso } from './pages/Acceso'
import { Landing } from './pages/Landing'
import { EnConstruccion } from './pages/EnConstruccion'
import { Hoy } from './pages/Hoy'
import { Agenda } from './pages/Agenda'
import { Pacientes } from './pages/Pacientes'
import { Ficha } from './pages/Ficha'

function ScrollArriba() {
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return null
}

export default function App() {
  return (
    <HashRouter>
      <ScrollArriba />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/acceso" element={<Acceso />} />
        <Route path="/p/:token" element={<EnConstruccion titulo="Mi cita" />} />
        <Route path="/app" element={<AppLayout />}>
          <Route index element={<Navigate to="hoy" replace />} />
          <Route path="hoy" element={<Hoy />} />
          <Route path="agenda" element={<Agenda />} />
          <Route path="confirmaciones" element={<EnConstruccion titulo="Confirmaciones" />} />
          <Route path="espera" element={<EnConstruccion titulo="Lista de espera" />} />
          <Route path="recall" element={<EnConstruccion titulo="Recall" />} />
          <Route path="pacientes" element={<Pacientes />} />
          <Route path="pacientes/:id" element={<Ficha />} />
          <Route path="ajustes" element={<EnConstruccion titulo="Ajustes" />} />
          <Route path="mas" element={<Mas />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Toasts />
    </HashRouter>
  )
}
