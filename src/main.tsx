import { MotionConfig, MotionGlobalConfig } from 'framer-motion'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/dm-sans'
import '@fontsource-variable/outfit'
import './index.css'
import App from './App.tsx'
import { procesarRetornoAuth } from './data/repository'
import { capturarInstalacion } from './lib/push'

// Si el sistema pide reducir movimiento, Framer Motion omite TODAS las animaciones (entradas, contadores,
// cambios de estado): el contenido aparece directamente en su estado final. WCAG 2.3.3.
const reducir = window.matchMedia('(prefers-reduced-motion: reduce)')
MotionGlobalConfig.skipAnimations = reducir.matches
reducir.addEventListener('change', (e) => { MotionGlobalConfig.skipAnimations = e.matches })

capturarInstalacion()

function montar() {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <MotionConfig reducedMotion="user" transition={{ duration: 0.2, ease: [0.2, 0.8, 0.2, 1] }}>
        <App />
      </MotionConfig>
    </StrictMode>,
  )
}

// Vuelta desde el enlace de verificación del correo (?code=…): se procesa antes de mostrar las rutas.
procesarRetornoAuth().catch(() => null).finally(montar)
