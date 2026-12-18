# KiruOdonto — instrucciones del proyecto

## Contexto
KiruOdonto ("kiru" = diente en quechua) es una app web progresiva (PWA) de gestión de citas e historia clínica para consultorios odontológicos pequeños del sur del Perú. Primer consultorio cliente: **Centro Odontológico Bio Salud-Oral** (Juliaca, Puno). Doctor: **Dr. Javier** (seudónimo). Trabaja con una ayudante.

Es el proyecto final del curso **Interacción Humano Computador (UNAP)**. La rúbrica evalúa: arquitectura de información, flujos de interacción, interfaces coherentes e intuitivas, prototipo interactivo funcional, accesibilidad y luego una evaluación SUS + UEQ-S con usuarios reales. Todo lo que construyas debe poder defenderse con principios de IHC (Norman, heurísticas de Nielsen, WCAG 2.2 AA).

**Desplegada en https://kiru-odonto.netlify.app** (deploy automático desde `main`; cada deploy consume créditos de Netlify: agrupa cambios y haz push una sola vez). Repositorio público: https://github.com/ANTHONy-YGIA/kiru-odonto. Decisiones y riesgos en `NOTAS.md`.

## Problema que resuelve (no inventes otros)
- Citas anotadas en un cuaderno; cruces de horario (dos pacientes a la misma hora).
- Historias clínicas en fichas de papel; buscarlas toma ~10 minutos.
- Sin recordatorios: los pacientes olvidan su cita y faltan sin avisar (ausentismo) → tiempo y material perdidos.
- Pacientes que deberían volver a control y nadie los llama.
- El doctor no tiene PC en el gabinete: usa el celular, a veces con una sola mano y entre pacientes.

## Decisiones cerradas
- **Sin pagos, cobros, precios ni facturación** en la plataforma. El cobro es presencial. No agregues montos en soles en ningún lado.
- **Backend: Supabase (PostgreSQL)**, proyecto `kiru-odonto` (ref `cximhhjurcbafanrjrdc`, región sa-east-1). Listo para varios consultorios:
  - Tablas: `consultorios`, `perfiles` (1:1 con `auth.users`, rol doctor/asistente), `pacientes`, `citas`, `odontograma_hallazgos`, `evoluciones`, `planes_tratamiento`, `plan_pasos`, `lista_espera`. IDs UUID, `consultorio_id` en todo, `created_at`/`updated_at`.
  - Migraciones en `supabase/migrations/` (aplicar también en el proyecto con cada cambio).
  - **RLS en todas las tablas** vía `private.mi_consultorio()`: cada usuario solo ve su consultorio.
  - Restricción `EXCLUDE` en `citas` (columna `fin` calculada por trigger): la BD rechaza citas cruzadas (código 23P01).
  - **Toda lectura/escritura pasa solo por `src/data/repository.ts`**; ninguna pantalla importa el cliente de Supabase.
  - Variables `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` en `.env` (ignorado por git) y en Netlify.
- **Consentimiento Ley 29733** obligatorio al registrar un paciente (`consentimiento_datos`, `consentimiento_at`).
- **WhatsApp real sin API de pago**: enlaces `https://wa.me/51XXXXXXXXX?text=...` con mensajes ya redactados. En consultorios demo el enlace va **sin número** (los celulares son ficticios).
- Idioma de la interfaz: **español (Perú)**. Fechas con `date-fns` locale `es`. Formato **24 h** ("16:30") en toda la app. Zona horaria America/Lima.
- Nunca uses datos de personas reales: pacientes ficticios.

## Stack
- React 19 + Vite 8 + TypeScript (strict) + Tailwind CSS v4 (tokens en `src/index.css` con `@theme`)
- React Router con **HashRouter** (Netlify sin redirecciones); páginas cargadas con `lazy()`
- `@supabase/supabase-js` (Auth, PostgREST, RPC, Realtime)
- Zustand (`src/store/session.ts`): sesión/consultorio (con `persist`) y toasts
- `vite-plugin-pwa` (manifest, íconos, instalable, funciona offline)
- `lucide-react` para íconos, `date-fns` para fechas
- Fuentes: **Plus Jakarta Sans** (títulos) e **Inter** (texto) vía `@fontsource`
- Si está disponible la skill `frontend-design`, úsala para la dirección visual.

## Roles y acceso
- **Consultorio (login real)**: Supabase Auth con correo + contraseña. Tras crear la cuenta se registra el consultorio con la RPC `registrar_consultorio` (rol doctor o asistente).
- **Probar demo**: inicio de sesión **anónimo** de Supabase + RPC `crear_consultorio_demo()`, que clona el seed (`private.sembrar_demo`) en un consultorio demo propio ("Bio Salud-Oral", Dr. Javier). Cada evaluador tiene datos aislados. **"Restablecer demo"** (Ajustes) llama a `restablecer_demo()`, que borra y vuelve a sembrar con fechas relativas a hoy.
- **Paciente (sin cuenta)**: entra por enlace con el **token único de su cita** (`/p/:token`) o con DNI + código de 4 dígitos (`portal_acceso`). Confirmar y reprogramar son RPC `security definer` que validan el token (`portal_cita`, `portal_confirmar`, `portal_horarios_libres`, `portal_reprogramar`); el cambio llega a la agenda por **Supabase Realtime**. También se abre WhatsApp hacia el consultorio.

## Estados de cita (siempre color + ícono + texto, nunca solo color)
| Estado | Color | Significado |
|---|---|---|
| Por confirmar | ámbar | Agendada, el paciente no respondió |
| Confirmada | verde | El paciente confirmó |
| Atendida | azul | Consulta realizada |
| Cancelada | gris, tachado | El horario queda libre al instante |
| No asistió | rojo | Faltó sin avisar (alimenta el indicador de ausentismo) |
| Bloque libre | borde punteado | Toque = agendar en ese horario |

## Mapa de rutas (arquitectura de información)
```
/                     Landing de KiruOdonto (vender + "Probar demo")
/acceso               Consultorio (Probar demo | correo + contraseña) | Paciente (DNI + código)
/app/hoy              Inicio del consultorio
/app/agenda           Agenda día / semana
/app/confirmaciones   Citas de mañana para confirmar por WhatsApp
/app/espera           Lista de espera
/app/recall           Pacientes que deben volver a control
/app/pacientes        Directorio + buscador
/app/pacientes/:id    Ficha: [Odontograma] [Evolución] [Plan de tratamiento] [Datos y alertas]
/app/ajustes          Datos del consultorio, horario de atención, Restablecer demo
/p/:token             Portal del paciente: [Mi cita] [Mi tratamiento] [Indicaciones]
```
Navegación consultorio: **barra inferior en móvil** (Hoy, Agenda, Pacientes, Más) y **barra lateral en ≥1024 px**. Botón flotante "+ Nueva cita" en la zona del pulgar.

## Módulos (construir en este orden)

### Fase 1 — Base y despliegue (hacer primero)
1. Proyecto Vite + Tailwind + router + store + PWA + design tokens.
2. Datos de demo (función SQL `private.sembrar_demo` en `supabase/migrations/`): consultorio Bio Salud-Oral (Juliaca), horario L–S 9:00–13:00 y 15:00–19:00, bloques de 30 min; ~25 pacientes ficticios con DNI, celular, fecha de nacimiento, alergias/antecedentes (varios con alerta: penicilina, lidocaína, hipertensión, diabetes); citas en los 14 días alrededor de "hoy" (fechas relativas a la fecha actual, no fijas) con todos los estados; odontogramas con hallazgos; 3 en lista de espera; 5 en recall.
3. Layout, navegación, landing y acceso.
4. Repositorio en GitHub + push. Netlify ya está conectado a la cuenta del usuario: confirma con él cómo enlazar el repositorio y despliega desde ya, para tener la URL temprano.

### Fase 2 — Núcleo (obligatorio)
5. **Hoy**: saludo, tarjeta "Siguiente paciente" (con alerta médica si tiene), timeline del día, 3 indicadores (confirmadas hoy, por confirmar mañana, inasistencias de la semana).
6. **Agenda**: vista día (timeline con bloques libres) y semana. **Nueva cita en ≤3 pasos**: paciente (buscador o "nuevo rápido") → motivo (chips: Evaluación, Limpieza, Curación/resina, Endodoncia, Extracción, Control, Ortodoncia, Urgencia) → horario. Duración 30/45/60. **Los horarios ocupados o fuera de horario aparecen deshabilitados con candado**: es imposible crear un cruce (restricción de Norman, prevención de errores). Cambiar estado de una cita desde su detalle. Cancelar pide confirmación y ofrece "Avisar a lista de espera".
7. **Pacientes**: buscador por DNI o nombre (filtra al escribir), chips de filtro (Todos, Con cita próxima, En tratamiento, Con alerta), registro rápido (nombre, DNI, celular, alergias). Las alertas médicas son siempre visibles en rojo con ícono.
8. **Ficha / Historia clínica**:
   - Banner de alerta médica arriba si corresponde.
   - **Odontograma FDI interactivo** (componente estrella, en SVG): arcada superior 18–11 | 21–28, inferior 48–41 | 31–38. Cada pieza con 5 caras (vestibular, lingual/palatina, mesial, distal, oclusal/incisal). Herramienta: primero se elige el hallazgo en una paleta y luego se toca la cara o la pieza. Hallazgos por cara: caries (rojo), restauración (azul). Por pieza: ausente (X azul), extracción indicada (X roja), corona (círculo), endodoncia (línea vertical), sellante. Convención: **rojo = por tratar, azul = realizado**. Leyenda visible. Deshacer el último cambio. Cada pieza es un `button` con `aria-label` descriptivo ("Pieza 36: caries oclusal") y se puede usar con el teclado. Responsive: en móvil se puede desplazar horizontalmente o alternar entre arcada superior e inferior.
   - **Evolución**: lista cronológica de sesiones (fecha, procedimiento, piezas, nota) + "Agregar nota de sesión".
   - **Plan de tratamiento**: pasos (procedimiento, piezas, sesión estimada, estado pendiente/en curso/hecho) con barra de progreso. **Sin precios.**
   - Botón verde **"Recordar cita por WhatsApp"** si tiene cita próxima.

### Fase 3 — Diferenciadores (hacer si la fase 2 está estable)
9. **Confirmaciones**: lista de citas de mañana "por confirmar". Cada una con "Enviar por WhatsApp" (abre wa.me con el mensaje: saludo, fecha, hora, dirección, enlace al portal `…/#/p/<token>`) y botones "Confirmó" / "No podrá venir". Marca "Recordatorio enviado" con la hora.
10. **Lista de espera**: pacientes que quieren una cita antes. Cuando se cancela una cita o hay un bloque libre hoy/mañana, se sugiere: "Hay un espacio a las 16:00: avisar a Rosa Quispe" → WhatsApp.
11. **Recall**: pacientes con su último control hace más de 6 meses → "Invitar a control" por WhatsApp; se puede marcar como contactado.
12. **Portal del paciente** (`/p/:token`): tarjeta con la próxima cita (fecha grande, cuenta regresiva, dirección), botón **"Confirmar asistencia"** y **"Necesito reprogramar"** (muestra horarios libres y elige uno). Cada acción se guarda con una RPC que valida el token (se ve en la agenda en tiempo real) y **también abre WhatsApp hacia el consultorio** con un mensaje prellenado ("Confirmo mi cita del …" / "Solicito cambiar mi cita al …"). Explica esto con honestidad en un texto pequeño. "Mi tratamiento" (pasos y progreso, en lenguaje simple, sin jerga) e "Indicaciones" (cuidados después de una extracción, endodoncia, limpieza; texto genérico y prudente, terminando con "ante cualquier molestia, comunícate con el consultorio").

### Fase 4 — Pulido y evidencias
13. Estados vacíos, carga, confirmaciones (toasts con "Deshacer" cuando aplique), mensajes de error en lenguaje humano.
14. Auditoría de accesibilidad: revisa con `@axe-core/cli` o Playwright + axe y corrige hasta 0 violaciones serias. Contraste AA, foco visible, `lang="es"`, etiquetas en todos los inputs, `aria-live` para toasts, objetivos táctiles ≥ 44–48 px, respeta `prefers-reduced-motion`.
15. Lighthouse (PWA, accesibilidad, rendimiento) en el despliegue.
16. **Capturas para el informe** con Playwright en `docs/capturas/` (móvil 390×844 y escritorio 1440×900) de: landing, acceso, hoy, agenda (con horario bloqueado visible), nueva cita, pacientes, ficha con odontograma, confirmaciones, lista de espera, recall, portal del paciente.
17. `docs/decisiones-ux.md`: tabla "Decisión de diseño → principio (Norman/Nielsen/WCAG) → dónde se ve en la app". Será insumo del informe.

## Dirección visual (design tokens en `tailwind.config`)
- Identidad: moderna, cálida y clínica sin verse de hospital genérico. Nada de degradados morados ni plantillas genéricas.
- Primario: teal profundo (~`#0F766E`; variantes 50–900). Acento: coral (~`#F2545B`) solo para alertas y peligro. Éxito verde, advertencia ámbar, información azul. Neutros cálidos (stone).
- Radios 12–16 px, sombras suaves, mucho espacio en blanco, jerarquía tipográfica clara.
- Logo de KiruOdonto: isotipo de un diente estilizado con un detalle de inspiración andina (chakana o líneas tipo textil) en SVG; también se usa como ícono de la PWA. Dentro de la app se muestra "Bio Salud-Oral" como consultorio.
- Microinteracciones discretas (transiciones de 150–200 ms).

## Calidad
- `npm run build` sin errores ni warnings de TypeScript antes de cada push.
- Componentes pequeños en `src/components`, pantallas en `src/pages`, tipos en `src/types.ts`.
- Commits pequeños con mensajes claros en español.
- Al terminar cada fase: despliega, comparte la URL y un resumen breve de lo hecho y lo pendiente.

## Fuera de alcance ahora
Pagos/precios, facturación, notificaciones push, radiografías e imágenes, invitar a varios usuarios a un mismo consultorio desde la app, el informe (se hace después, en otra etapa).
