# KiruOdonto — instrucciones del proyecto

## Contexto
Esta app es **el sistema propio del Centro Odontológico Bio Salud-Oral** (Juliaca, Puno): página pública del consultorio + gestión de citas e historia clínica, como app web progresiva (PWA). Doctor: **Dr. Javier** (seudónimo). Trabaja con una asistente.
**KiruOdonto** ("kiru" = diente en quechua) es quien desarrolla el sistema: solo aparece como firma "Sistema desarrollado por KiruOdonto" en el pie de página y en el acceso del personal. El código sigue preparado para varios consultorios (multi-tenant).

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
- Fuentes: **Outfit** (títulos) y **DM Sans** (texto) vía `@fontsource-variable`
- **Framer Motion** para animaciones (con `MotionGlobalConfig.skipAnimations` si el sistema pide reducir movimiento) y **Recharts** para gráficos (Hoy y Reportes)
- Playwright + `@axe-core/playwright` para auditoría y capturas: `npm run auditoria -- <URL>`
- Si está disponible la skill `frontend-design`, úsala para la dirección visual.

## Roles y acceso
- **Todo registro desde la web crea SIEMPRE un paciente.** Nadie puede darse rol de personal: se revocaron insert/update/delete sobre `perfiles` (salvo `nombre`) y el trigger `perfiles_proteger` impide cambiar `rol` o `consultorio_id` desde la app.
- **Paciente** (`/registro`, `/ingresar`, `/portal`):
  - Se registra con nombre, DNI, celular, correo, contraseña y consentimiento (Ley 29733), que viajan como metadatos de Auth. **Correo verificado obligatorio**: flujo PKCE, el enlace vuelve con `?code=` y se procesa en `main.tsx`.
  - Al entrar, `paciente_vincular()` crea su ficha o la une a la que ya registró el consultorio con el mismo DNI (si la ficha tiene celular, debe coincidir).
  - Las cuentas de paciente viven en `cuentas_paciente`, **no** en `perfiles`.
  - Solo ve sus datos mediante RPC `security definer`: `paciente_resumen`, `paciente_pedir_cita`, `paciente_confirmar`, `paciente_cancelar`, `paciente_reprogramar`, `paciente_horarios_libres`.
  - **Anti-abuso** en la base: máximo 1 cita futura pendiente, máximo 2 cancelaciones al mes, y `pacientes.bloqueado` (el doctor usa "Bloquear paciente" en la ficha).
  - Ya **no existe** el acceso por DNI + código ni el portal por token de cita.
- **Personal** (`/consultorio`, panel `/app/*`):
  - Doctor (rol dueño, `doctor`): se crea una sola vez a mano con `private.vincular_doctor(email, nombre)` (ver `docs/crear-cuenta-doctor.md`).
  - Asistentes: los invita el doctor en Ajustes → Equipo (Edge Function `invitar-asistente`, contraseña temporal que se cambia en `/consultorio/clave`).
- **Demo para evaluadores** en `/demo` (no enlazada): sesión anónima + `crear_consultorio_demo()`, que siembra 30 días de historia y estados de recordatorio de ejemplo. Banner "Modo demostración · datos ficticios". **Nunca se envían correos desde consultorios demo.**
- **Recordatorios automáticos**: el consultorio no envía nada a mano.
  - pg_cron (cada 15 min) llama a la Edge Function `enviar-recordatorios`, que usa `preparar_recordatorios()`: 24 h antes y la mañana de la cita (desde las 7:00, hora de Lima).
  - Envía un correo por **SMTP de Brevo** (secrets `BREVO_SMTP_USER`, `BREVO_SMTP_KEY`, `REMITENTE`; puerto 465) y un **Web Push** (claves VAPID en Supabase Vault; `public/sw-push.js`).
  - Los botones "Asistiré" / "No podré ir" llevan un **token de un solo uso** (`respuesta_tokens`) a `/respuesta/:token`, que pide un toque de confirmación. El estado queda en `recordatorios` y se ve en vivo en Confirmaciones.
  - Configuración: `docs/configurar-correo.md`. WhatsApp manual (con enlace de respuesta) es solo una opción secundaria.
- **Página pública** (`/`): datos reales del consultorio `bio-salud-oral` (Jr. Santa Rosa esq. Jr. Paso Alegre, Juliaca; WhatsApp 51948873381; mapa `-15.481975,-70.116665`) vía `consultorio_publico(slug)`.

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
/                     Página pública de Bio Salud-Oral: hero, horarios libres en vivo, servicios, horario, mapa, "Pedir cita por WhatsApp", "Ver mi cita"
/ingresar · /registro Cuenta del paciente (vuelve a ?volver= tras iniciar sesión). Verificación de correo obligatoria
/portal               Portal del paciente: [Mis citas] /portal/pedir [Pedir cita] /portal/salud [Mi salud]
/respuesta/:token     Respuesta al recordatorio ("Asistiré" / "No podré ir"), sin sesión, token de un solo uso
/consultorio          Acceso del personal (correo + contraseña). /consultorio/clave: cambiar contraseña temporal
/demo                 Demo anónima para evaluadores (no enlazada)
/evaluacion           Evaluación con usuarios: consentimiento anónimo, 4 tareas + SEQ, SUS, UEQ-S, 3 preguntas abiertas (no enlazada)
/app/hoy              Inicio del consultorio (siguiente paciente, indicadores, mini gráfico, agenda del día)
/app/reportes         Citas por día, asistencia vs. inasistencia, ocupación, motivos (7 o 30 días)
/app/agenda           Agenda día / semana
/app/confirmaciones   Citas de mañana para confirmar por WhatsApp
/app/espera           Lista de espera
/app/recall           Pacientes que deben volver a control
/app/pacientes        Directorio + buscador
/app/pacientes/:id    Ficha: [Odontograma] [Evolución] [Plan de tratamiento] [Datos y alertas]
/app/ajustes          Datos del consultorio (dirección, WhatsApp, mapa), horario, Equipo, Restablecer demo
/app/confirmaciones   (estado automático de cada recordatorio: enviado, confirmado, sin respuesta)
```
Navegación consultorio: **barra inferior flotante en móvil** (Hoy, Agenda, Pacientes, Más) y **barra superior en píldoras en ≥1024 px** (Reportes y Confirmaciones visibles desde 1280 px). Botón flotante "+ Nueva cita" en la zona del pulgar.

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

### Etapa 2 — Evaluación con usuarios reales (en curso)
24. `/evaluacion` (sin enlace): página por pasos con barra de progreso y borrador local. Guarda en `evaluaciones`: insert anónimo validado por checks y límite de 30 por minuto; lectura solo para el doctor real (`private.es_doctor_real()`).
25. Análisis: `npm run evaluacion` (`scripts/analisis-evaluacion.mjs`) → `docs/evaluacion/resultados.md`, `respuestas.csv` y gráficos PNG. Calcula SUS con Bangor y percentil, UEQ-S con benchmark, y éxito y SEQ por tarea. Detalle en `docs/evaluacion/README.md`.

### Fase 6 — Flujo real paciente ↔ consultorio (hecha)
22. Cuentas de paciente, portal, anti-abuso, bloqueo, recordatorios automáticos (correo + push) y panel con confirmaciones en vivo.
23. Prueba E2E: `node scripts/e2e-flujo.mjs` (necesita `.env.test.local` con cuentas de prueba; ver el encabezado del script).

### Fase 5 — Sistema propio de Bio Salud-Oral (hecha)
18. Rebranding a Bio Salud-Oral con el logo definitivo; KiruOdonto solo como firma.
19. Entrada por rol: `/`, `/paciente`, `/consultorio`, `/demo` (no enlazada). Sin registro público; invitación de asistentes desde Ajustes.
20. Framer Motion, Recharts (Hoy + Reportes), odontograma anatómico con vista ampliada de 5 caras, ilustraciones y skeletons.
21. Capturas en `docs/capturas/` con horario de atención simulado (reloj a las 10:40, hora de Lima) para que se vea "Siguiente paciente".

## Dirección visual: Opción 3 "Bio" (design tokens en `src/index.css`, `@theme`)
- Elegida entre 3 propuestas (`docs/propuestas/`, ver README): fresca y cercana, tipo Doctolib o One Medical. Formas redondas, botones en píldora, tarjetas flotantes, navegación superior en píldoras en escritorio y barra inferior flotante + botón "+" en móvil.
- Paleta del logo: `bio-*` de #12A37F (menta) a #0B4D3B (verde oscuro), lienzo #F1F7F4, tinta #0D2B26. `brand-*` es un alias de `bio-*`. Brillo amarillo `sol-*` solo como acento (nunca texto sobre blanco). **Coral solo para alertas médicas y peligro.** Texto gris mínimo `stone-600` (contraste AA sobre el lienzo).
- **Logo**: `src/components/Logo.tsx` es el único origen (variantes `principal`, `horizontal`, `isotipo`). Es el redibujo de `docs/logo/logo-referencia.png` (arriba a la izquierda): diente de trazo continuo con degradado, sonrisa y brillo amarillo. El isotipo (`public/isotipo.svg`) se usa para el favicon, los íconos de la PWA y la barra superior en móvil.
- Ilustraciones SVG propias (`src/components/Ilustraciones.tsx`) para servicios, estados vacíos y pasos del paciente. Skeletons de carga (`Esqueleto`).
- Animaciones con propósito (150–350 ms): transiciones de página, cascadas, contadores, cambio de estado, toasts y modales. Todas se omiten con `prefers-reduced-motion`.

## Calidad
- `npm run build` sin errores ni warnings de TypeScript antes de cada push.
- Componentes pequeños en `src/components`, pantallas en `src/pages`, tipos en `src/types.ts`.
- Commits pequeños con mensajes claros en español.
- Al terminar cada fase: despliega, comparte la URL y un resumen breve de lo hecho y lo pendiente.

## Fuera de alcance ahora
Pagos/precios, facturación, radiografías e imágenes, recuperación de contraseña desde la web (por ahora desde Supabase), WhatsApp por API, el informe (se hace después, en otra etapa). No inventes resultados de la evaluación: `docs/evaluacion/resultados.md` solo se genera con respuestas reales.
