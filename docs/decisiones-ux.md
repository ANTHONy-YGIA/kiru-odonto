# Decisiones de diseño del sistema de Bio Salud-Oral (desarrollado por KiruOdonto) y su fundamento en IHC

Insumo para el informe del curso Interacción Humano Computador (UNAP).
Referencias: Norman, *The Design of Everyday Things* (2013); las 10 heurísticas de Nielsen (1994); WCAG 2.2 nivel AA (W3C, 2023).
Las capturas citadas están en [`docs/capturas/`](capturas/) (móvil 390×844 y escritorio 1440×900).

## 1. Prevención de errores y restricciones

| Decisión de diseño | Principio | Dónde se ve en la app |
|---|---|---|
| Los horarios ocupados, pasados o fuera de atención aparecen **deshabilitados y con candado**: no se puede elegir un horario que genere un cruce. | Norman: **restricciones**. Nielsen #5: **prevención de errores**. | Nueva cita, paso 3 (`*-07-nueva-cita-horario.png`). |
| La base de datos también rechaza dos citas activas que se superponen (restricción `EXCLUDE` de PostgreSQL). Si dos personas agendan a la vez, la segunda ve "Ese horario ya está ocupado. Elige otro horario libre." | Nielsen #5 (prevención) y #9 (**ayudar a reconocer y recuperarse de errores**). | Nueva cita; portal "Necesito reprogramar". |
| Cancelar una cita pide confirmación en el mismo lugar ("¿Cancelar esta cita?" con "Sí, cancelar cita" / "No, mantenerla"). Restablecer la demo también. | Nielsen #5 y #3 (**control y libertad del usuario**). | Detalle de cita; Ajustes (`*-17-ajustes.png`). |
| Los cambios de estado muestran un aviso con **"Deshacer"**. El odontograma tiene un botón **Deshacer** para el último cambio. | Nielsen #3: **salidas de emergencia**. | Detalle de cita, Confirmaciones, Odontograma. |
| El registro de un paciente no se guarda sin el **consentimiento de la Ley 29733**, y el mensaje explica por qué. | Nielsen #5; cumplimiento legal. | Registrar paciente (Pacientes, Nueva cita → "Paciente nuevo"). |
| El DNI y el celular solo aceptan dígitos y validan su longitud, con mensajes junto al campo ("El DNI tiene 8 dígitos."). | Nielsen #9 y WCAG 3.3.1/3.3.3 (**identificación de errores y sugerencias**). | Registrar paciente; acceso del paciente. |

## 2. Visibilidad del estado y retroalimentación

| Decisión de diseño | Principio | Dónde se ve en la app |
|---|---|---|
| Cada estado de cita combina **color, ícono y texto** (por confirmar, confirmada, atendida, cancelada tachada, no asistió). | Nielsen #1: **visibilidad del estado del sistema**. WCAG 1.4.1: **no usar solo el color**. | Hoy, Agenda (`*-03-hoy.png`, `*-04-agenda-dia.png`). |
| Tarjeta **"Siguiente paciente"** con la alerta médica visible e indicadores del día (confirmadas hoy, por confirmar mañana, inasistencias de la semana). | Nielsen #1; Norman: **visibilidad**. | Hoy. |
| Los bloques libres se dibujan con **borde punteado** y "Libre · toca para agendar"; tocarlos abre Nueva cita con la hora ya elegida. | Norman: **affordances y significantes**. | Agenda, vista día. |
| La agenda se actualiza **en tiempo real** cuando el paciente confirma o reprograma desde su portal (Supabase Realtime). | Nielsen #1. | Agenda/Hoy mientras el paciente usa `/p/:token`. |
| Mensajes breves (toasts) que nombran la acción ("Cita agendada: Rosa Quispe, vie 18 dic a las 16:00"), anunciados con `aria-live`. | Nielsen #1; WCAG 4.1.3: **mensajes de estado**. | Todas las acciones. |
| "Recordatorio enviado a las 20:15" queda escrito en la cita. | Nielsen #1 y #6 (**reconocer antes que recordar**). | Confirmaciones (`*-08-confirmaciones.png`). |

## 3. Coincidencia con el mundo real y lenguaje

| Decisión de diseño | Principio | Dónde se ve en la app |
|---|---|---|
| **Odontograma con notación FDI** (18–11 \| 21–28, 48–41 \| 31–38), cinco caras por pieza y la convención clínica **rojo = por tratar, azul = realizado**, con leyenda visible. | Nielsen #2: **coincidencia entre el sistema y el mundo real**; Norman: **modelo conceptual / mapeo**. | Ficha → Odontograma (`*-10-ficha-odontograma.png`). |
| En el odontograma las caras se nombran según la pieza: "palatina" en la arcada superior, "lingual" en la inferior, "incisal" en anteriores, y mesial/distal según el cuadrante. | Nielsen #2; Norman: **mapeo natural**. | Etiqueta accesible de cada pieza ("Pieza 36: caries oclusal"). |
| El portal habla en **lenguaje simple** ("Tratamiento de conducto (limpiar el interior del diente)", "Sacar la pieza dental") y nunca muestra precios. | Nielsen #2; WCAG 3.1.5 (**nivel de lectura**). | Portal → Mi tratamiento (`*-16-portal-tratamiento.png`). |
| Español del Perú, fechas largas ("Viernes 18 de diciembre") y **hora en 24 h** en toda la app. | Nielsen #4: **consistencia y estándares**. | Toda la app. |
| WhatsApp como canal de recordatorio, porque es el que ya usan el consultorio y los pacientes. | Nielsen #2; adecuación al contexto de uso. | Confirmaciones, Lista de espera, Recall, Ficha, Portal. |

## 4. Eficiencia y uso con una mano

| Decisión de diseño | Principio | Dónde se ve en la app |
|---|---|---|
| **Nueva cita en 3 pasos** (paciente → motivo → horario) con indicador "Paso 2 de 3" y botón Atrás. | Nielsen #7: **flexibilidad y eficiencia**; #1. | Nueva cita (`*-06`, `*-07`). |
| Botón flotante **"+ Nueva cita"** y **barra de navegación inferior** en la zona del pulgar en el celular; barra lateral en pantallas de 1024 px o más. | Ley de Fitts; uso con una mano entre pacientes. | Todas las pantallas del consultorio. |
| Búsqueda de pacientes **por DNI o nombre que filtra al escribir**, con chips (Con cita próxima, En tratamiento, Con alerta). Sustituye los ~10 minutos de buscar una ficha de papel. | Nielsen #7 y #6. | Pacientes (`*-09-pacientes.png`). |
| Motivos y duraciones como **chips** en lugar de texto libre. | Nielsen #6: **reconocer antes que recordar**. | Nueva cita, paso 2. |
| La lista de espera sugiere sola el primer hueco libre de hoy o mañana: "Hay un espacio mañana a las 09:00: avisa a Rosa Quispe". | Nielsen #7; Norman: **visibilidad**. | Lista de espera (`*-12-lista-espera.png`), al cancelar una cita. |
| Recall con mensaje de WhatsApp ya redactado y "Marcar contactado". | Nielsen #7. | Recall (`*-13-recall.png`). |

## 5. Seguridad del paciente y honestidad

| Decisión de diseño | Principio | Dónde se ve en la app |
|---|---|---|
| Las **alertas médicas** (alergias, hipertensión, diabetes) aparecen siempre en rojo con ícono: en la tarjeta del siguiente paciente, en la agenda, en las listas y como banner en la ficha. | Nielsen #1 y #5; prevención de errores clínicos. | Hoy, Agenda, Pacientes, Ficha. |
| El portal explica qué pasa al confirmar: se guarda en la agenda **y** se abre WhatsApp con un mensaje listo para enviar. | Nielsen #1; transparencia. | Portal → Mi cita (`*-15-portal-mi-cita.png`). |
| Las indicaciones posteriores al tratamiento son generales y terminan con "Ante cualquier molestia, comunícate con el consultorio". | Prudencia clínica; Nielsen #10 (**ayuda y documentación**). | Portal → Indicaciones. |
| La demo trabaja con **datos ficticios aislados** por evaluador, y WhatsApp se abre sin número para no escribir a desconocidos. | Privacidad; Nielsen #3. | "Probar demo". |

## 6. Estética, consistencia e identidad

| Decisión de diseño | Principio | Dónde se ve en la app |
|---|---|---|
| Paleta reducida: **teal** como color primario y **coral solo para alertas y peligro**; neutros cálidos; mucho espacio en blanco. | Nielsen #8: **diseño estético y minimalista**; #4. | Toda la app. |
| Identidad andina discreta: isotipo de diente con una **chakana** y una **banda textil** como único elemento decorativo, repetido en cabeceras. | Identidad local sin perder claridad clínica (Nielsen #8). | Logo, cabeceras, tarjeta "Siguiente paciente". |
| Los mismos componentes (botones, chips, tarjetas, diálogos) en todas las pantallas; una acción conserva su nombre en todo el flujo ("Agendar" → "Cita agendada"). | Nielsen #4: **consistencia y estándares**. | Toda la app. |

## 7. Accesibilidad (WCAG 2.2 AA)

| Decisión | Criterio WCAG | Dónde / evidencia |
|---|---|---|
| `lang="es"`, landmarks (`main`, `nav`) y títulos jerárquicos en todas las páginas; enlace "Saltar al contenido" en la app del consultorio. | 3.1.1, 1.3.1, 2.4.1 | Todas las páginas. |
| Foco visible de 3 px en teal en todos los controles; los diálogos usan `<dialog>` nativo (foco atrapado y Escape para cerrar). | 2.4.7, 2.4.11, 2.1.2 | Nueva cita, Detalle de cita. |
| Cada pieza del odontograma es un `button` con `aria-label` descriptivo; con el teclado se aplica el hallazgo a la cara elegida en "Cara al usar el teclado". | 2.1.1, 4.1.2 | Ficha → Odontograma. |
| Objetivos táctiles de **44–48 px** o más (botones, chips, navegación). | 2.5.8 (mínimo 24 px; se supera) | Toda la app. |
| Contraste AA en texto y componentes; el nombre accesible incluye el texto visible. | 1.4.3, 1.4.11, 2.5.3 | Corregido tras la auditoría axe. |
| Etiquetas en todos los campos, errores asociados con `aria-describedby`, `aria-pressed` en chips y `role="tab"` en las pestañas. | 1.3.1, 3.3.2, 4.1.2 | Formularios y filtros. |
| `aria-live` en los toasts y en el contador de resultados de búsqueda. | 4.1.3 | Toasts, Pacientes. |
| Se respeta `prefers-reduced-motion`; las transiciones duran 150–200 ms. | 2.3.3 | `src/index.css`. |

## 8. Fase 5: sistema propio de Bio Salud-Oral

| Decisión de diseño | Principio | Dónde se ve en la app |
|---|---|---|
| El sistema se presenta como **el sistema del consultorio**, con su logo y nombre. "KiruOdonto" aparece solo como firma ("Sistema desarrollado por KiruOdonto") al pie y en el acceso del personal. | Nielsen #2 (coincidencia con el mundo real: el paciente busca a *su* consultorio, no un software); confianza. | Toda la app (`*-01-inicio`, `*-03-acceso-personal`). |
| **Arquitectura de entrada por rol**: `/` página pública, `/paciente` "Ver mi cita", `/consultorio` acceso del personal. El modo demostración vive en `/demo`, sin enlaces, con un **banner fijo** "Modo demostración · datos ficticios". | Arquitectura de información: cada público tiene su puerta. Nielsen #1 (el banner deja claro que los datos no son reales). | `*-01`, `*-02`, `*-03`, banner amarillo en todas las pantallas de la demo. |
| **Sin registro público**: el doctor se crea desde Supabase y él agrega a su asistente en Ajustes, con una contraseña temporal que se cambia en el primer ingreso. | Seguridad de datos de salud (Ley 29733); Nielsen #5 (evita cuentas sueltas sin consultorio). | Ajustes → Equipo (`*-17-ajustes`); `docs/crear-cuenta-doctor.md`. |
| "Ver mi cita" explica el acceso con **3 pasos ilustrados** (recordatorio → DNI y código → tu cita). El código llega en el recordatorio de WhatsApp. | Nielsen #10 (ayuda en el momento) y #6 (reconocer antes que recordar). Norman: modelo conceptual. | `*-02-acceso-paciente`. |
| La portada muestra los **próximos horarios libres en vivo**, sacados de la agenda real. Cada uno abre WhatsApp con ese horario ya escrito. | Nielsen #1 (estado real del sistema), #7 (eficiencia: pedir cita en un toque). | `*-01-inicio`. |
| El horario y el estado "Abierto ahora · cierra a las 13:00" se calculan del **horario configurado** del consultorio: nunca se contradicen con la agenda. | Nielsen #4 (consistencia entre lo que se promete y lo que se agenda). | Portada (pastilla del hero y tarjeta "Horario de atención"). |
| Mapa embebido con la **dirección configurable** y botón "Cómo llegar". | Nielsen #2; utilidad para el paciente que no conoce el local. | Portada → Ubicación. |
| **Logo** redibujado en SVG desde la referencia elegida. El isotipo funciona solo en favicon, íconos de la PWA y la barra móvil. Un único componente `Logo.tsx`. | Consistencia de marca (Nielsen #4); nitidez a cualquier tamaño. | Todas las pantallas. |

### Animación con propósito (Framer Motion)
| Decisión | Principio | Dónde |
|---|---|---|
| Transiciones cortas entre páginas (160 ms) y listas que entran en cascada. | Norman: **retroalimentación**. Ayuda a percibir qué cambió. | Navegación, agenda, servicios. |
| El **cambio de estado** de una cita anima la etiqueta (pequeño rebote): se nota sin leer. | Nielsen #1. | Detalle de cita, Confirmaciones. |
| **Contadores** y anillos de progreso que se llenan al aparecer. | Visibilidad del estado; jerarquía. | Hoy, Reportes. |
| Toasts y diálogos que entran y salen animados; la "píldora" activa del menú se desliza a la opción elegida. | Norman: retroalimentación y mapeo. | Toasts, Nueva cita, menú. |
| Si el sistema pide **reducir movimiento**, se omiten todas las animaciones (Framer Motion y Recharts) y el contenido aparece directamente. | **WCAG 2.3.3**; respeto a la preferencia del usuario. | `src/main.tsx` (`MotionGlobalConfig.skipAnimations`). |

### Reportes (Recharts)
| Decisión | Principio | Dónde |
|---|---|---|
| Sección **Reportes** con citas por día, asistencia vs. inasistencia, ocupación de la agenda y motivos más frecuentes, con periodo de 7 o 30 días. Mini gráfico semanal en "Hoy". | Hace visible el problema del ausentismo, que el sistema busca reducir (Nielsen #1). | `*-09`, `*-10`, `*-04-hoy`. |
| Cada gráfico tiene un **resumen en texto** para lectores de pantalla; la parte gráfica se oculta a la tecnología asistiva. | WCAG 1.1.1 (alternativa textual). | Todos los gráficos. |
| Colores con significado constante: verde = atendidas, amarillo = por atender, rojo = inasistencias. Siempre hay leyenda visible. | Nielsen #4; WCAG 1.4.1 (la leyenda y el texto no dependen solo del color). | Hoy, Reportes. |

### Odontograma más realista
| Decisión | Principio | Dónde |
|---|---|---|
| Dientes con **forma anatómica** según el tipo (incisivo, canino, premolar, molar con dos raíces). En la arcada superior las raíces van hacia arriba. | Nielsen #2; Norman: **mapeo natural** con la boca real. | `*-13-ficha-odontograma`. |
| **Vista ampliada** de la pieza elegida, con sus 5 caras rotuladas (vestibular, palatina/lingual, mesial, distal, oclusal/incisal) como botones accesibles con teclado, y la lista de sus hallazgos con botón para quitar cada uno. | Ley de Fitts (objetivos más grandes que en la cuadrícula); WCAG 2.1.1; Nielsen #3 (deshacer granular). | Panel "Pieza 26". |
| **Animación al marcar**: la pieza hace un pequeño rebote, la cara cambia de color con transición y la X o los conductos se dibujan. | Norman: retroalimentación inmediata. | Odontograma. |

### Ilustraciones y carga
| Decisión | Principio | Dónde |
|---|---|---|
| Ilustraciones SVG propias (servicios, estados vacíos, pasos del paciente), con la paleta del logo y sin fotos de stock. | Nielsen #8; identidad. Un estado vacío invita a actuar. | Portada, "Ver mi cita", estados vacíos. |
| **Skeletons** con la forma del contenido que viene, en lugar de un spinner genérico. | Nielsen #1 (el usuario ve que algo carga y qué forma tendrá). | Hoy, Reportes, portada (horarios libres). |

## 9. Fase 6: flujo real paciente ↔ consultorio

### Entrada y cuenta del paciente
| Decisión de diseño | Principio | Dónde se ve en la app |
|---|---|---|
| Un solo sitio conectado. "Pedir cita" lleva a iniciar sesión si hace falta y **vuelve directo a elegir horario** (también si se toca un horario libre de la portada, que queda preseleccionado). | Nielsen #7 (eficiencia) y #3 (control). Norman: el camino no se rompe al autenticarse. | Portada → `/ingresar?volver=/portal/pedir` (`*-01`, `*-02`). |
| La cabecera cambia según la sesión: "Iniciar sesión" / "Crear cuenta", o "Mi portal". El acceso del personal queda como enlace discreto al pie. | Nielsen #1 (estado del sistema); arquitectura de información por rol. | Portada. |
| Ejemplos genéricos, sin nombres ni códigos reales ("Hola, te recordamos tu cita de mañana…"). | Privacidad; Nielsen #2. | Portada. |
| Registro con validación junto a cada campo ("El DNI tiene 8 dígitos."). Al enviar, el foco va al primer campo con error. Consentimiento de la Ley 29733 obligatorio, con texto en lenguaje simple. | **Prevención de errores** (Nielsen #5); **errores claros** (#9; WCAG 3.3.1, 3.3.3); WCAG 3.3.2 (etiquetas e instrucciones). | `/registro` (`*-02b-crear-cuenta`). |
| Correo verificado obligatorio antes de pedir citas: pantalla "Revisa tu correo" con reenvío (espera de 60 s visible) y aviso de revisar spam. | Nielsen #1 y #9. Seguridad: evita cuentas falsas. | Registro → verificación. |
| Mostrar u ocultar la contraseña con un botón de 44 px que anuncia su estado (`aria-pressed`). | WCAG 3.3.8 (autenticación accesible: se puede pegar y ver lo escrito); 2.5.8. | Iniciar sesión, Crear cuenta. |

### Portal del paciente
| Decisión de diseño | Principio | Dónde se ve en la app |
|---|---|---|
| Tres secciones claras: **Mis citas**, **Pedir cita**, **Mi salud**, en pestañas de 48 px. | Arquitectura de información; Nielsen #6; WCAG 2.5.8. | `/portal` (`*-18`, `*-19`, `*-20`). |
| Pedir cita: motivo en chips → día → **solo horarios libres reales** (los ocupados no aparecen) → **"Revisa y confirma"** antes de enviar. Queda "Por confirmar". | **Prevención de errores** (Nielsen #5; Norman: restricciones); **confirmación antes de acciones importantes**. | `*-18-portal-pedir-cita`. |
| Si un día no tiene horarios, el selector salta solo al siguiente día con espacio (hasta que el paciente elige un día a mano). | Nielsen #7; evita el "callejón sin salida" (lo detectó la prueba E2E de noche). | Pedir cita, Cambiar horario. |
| Cancelar pide confirmación y dice cuántas cancelaciones quedan en el mes. Si ya no quedan, ofrece escribir al consultorio. | Nielsen #5 y #9; transparencia de las reglas. | Mis citas → Cancelar cita. |
| **Anti-abuso con reglas visibles**: una sola cita pendiente ("Ya tienes una cita pendiente… puedes cambiarla o cancelarla") y un máximo de 2 cancelaciones al mes. Ambas se validan en la base de datos, no solo en la pantalla. | Nielsen #9 (mensaje que dice qué hacer); seguridad. | Pedir cita, Cancelar. |
| **Mi salud** en lenguaje simple: "Muela de abajo, lado izquierdo (pieza 36): Caries (una picadura) en la parte de arriba. Hay que curarla", con el dibujo de la pieza. Plan con barra de progreso e indicaciones. | Nielsen #2; WCAG 3.1.5 (nivel de lectura). | `*-20-portal-mi-salud`. |
| Invitación a **instalar la app** y **activar avisos** solo donde el navegador lo permite, con instrucciones para iPhone y para avisos bloqueados. | Nielsen #10 (ayuda en contexto). | Mis citas. |

### Recordatorios automáticos
| Decisión de diseño | Principio | Dónde se ve en la app |
|---|---|---|
| El consultorio **no envía nada a mano**: 24 h antes y la mañana de la cita sale un correo (y una notificación push si la app está instalada) con **"Asistiré" / "No podré ir"**. | Reduce el olvido, que es la causa del ausentismo; Nielsen #7. | Correo y notificación. |
| El botón del correo abre una página que **pide un toque de confirmación** (no responde solo al abrir el enlace). Así los antivirus de correo que abren enlaces no pueden confirmar ni cancelar por el paciente. Token de **un solo uso**. | Prevención de errores; seguridad. | `/respuesta/:token` (`*-21-respuesta-recordatorio`). |
| "No podré ir" **libera el horario al instante** y lo dice ("el horario se liberó para otra persona"). | Nielsen #1. | Respuesta. |
| WhatsApp queda como **opción secundaria** (botón fantasma "WhatsApp (opcional)"), con un enlace de respuesta de un solo uso. | Jerarquía visual (Nielsen #8). | Confirmaciones. |

### Panel del consultorio
| Decisión de diseño | Principio | Dónde se ve en la app |
|---|---|---|
| **Confirmaciones** muestra el estado automático de cada cita: chips por canal ("Correo (24 h antes): enviado 21:30", "no enviado: el paciente no tiene correo") y la respuesta ("Respondió 'Asistiré' a las 22:30" / "Sin respuesta todavía"), más un resumen con contadores. | Nielsen #1 (visibilidad del estado); color + ícono + texto (WCAG 1.4.1). | `*-11-confirmaciones`. |
| La respuesta del paciente aparece **en vivo** (Supabase Realtime) en Confirmaciones y en la Agenda, sin recargar. | Nielsen #1. | Verificado en la prueba E2E (`docs/capturas/e2e/5-…`). |
| "No podrá venir" pide confirmación; "Confirmó por teléfono" ofrece **Deshacer**. | Nielsen #3 y #5. | Confirmaciones. |
| **Cita por llamada o mensaje**: botón visible en la Agenda que abre el mismo flujo de 3 pasos, con la pista "¿Te llamó o escribió?…". El registro rápido acepta correo para los recordatorios. | Nielsen #7; consistencia (#4). | Agenda, Nueva cita. |
| **Bloquear paciente**: diálogo de confirmación que explica las consecuencias ("no podrá pedir, cambiar ni confirmar citas desde la web; sus citas actuales se mantienen"), con motivo opcional y "Desbloquear" a un toque. | Confirmación antes de acciones importantes; Nielsen #3. | Ficha → Datos y alertas. |
| La ficha indica si el paciente tiene cuenta y cómo se vincula ("si la crea con este mismo DNI y celular, se vincula a esta ficha"). | Nielsen #1 y #10. | Ficha → Datos y alertas. |

### Seguridad que también es usabilidad
- **Roles**: todo registro web es de paciente. El personal no puede cambiar su propio rol: se revocaron los permisos de escritura sobre `perfiles` y un trigger lo impide. Un paciente solo ve sus datos, siempre a través de funciones que validan su cuenta.
- **Vinculación por DNI sin suplantación**: si la ficha ya tiene celular, debe coincidir. Si no coincide, el mensaje lo explica y dice qué hacer ("Comunícate con el consultorio para vincularla").

### Resultados de las auditorías
- **Fase 6 (18/12/2026)**: axe-core (WCAG 2.0/2.1/2.2 A y AA) sobre 23 pantallas × 2 tamaños, incluidas iniciar sesión, crear cuenta, portal (pedir cita, mis citas, mi salud) y respuesta al recordatorio: **0 violaciones**. Todos los objetivos táctiles nuevos miden 44–56 px.
  - **Prueba E2E** (`scripts/e2e-flujo.mjs`, contra Supabase real): portada → "Pedir cita" → iniciar sesión → vuelve a elegir horario → cita "Por confirmar" → la Edge Function genera el recordatorio de 24 h → "Sí, asistiré" desde el enlace, sin sesión → el panel del doctor muestra "Respondió 'Asistiré'" **sin recargar** → el enlace no se puede reutilizar → agenda y portal muestran "Confirmada". Capturas en `docs/capturas/e2e/`.
- **Fase 5 (18/12/2026)**: axe-core con etiquetas WCAG 2.0/2.1/2.2 A y AA (`npm run auditoria`) sobre 19 pantallas × 2 tamaños = 38 estados: **0 violaciones**. Detalle en `docs/axe-resultados.json`.
  - Problemas encontrados y corregidos en el rediseño:
    - Texto gris sobre el fondo verde claro con contraste 4.41:1 (se subió a gris 600).
    - Gráficos de Recharts con elementos enfocables dentro de una zona oculta a lectores de pantalla.
    - Enlaces del logo cuyo nombre accesible no incluía el texto visible.
    - Un `fieldset` que ensanchaba la página en móvil.
  - Las capturas simulan el horario de atención: reloj del navegador a las 10:40 (hora de Lima), para que se vea "Siguiente paciente".
- **Fase 4 (17/12/2026)**: 0 violaciones en 34 estados. Lighthouse móvil en el sitio publicado: accesibilidad 100, buenas prácticas 100, SEO 100, rendimiento 91.
- **PWA**: el manifest usa el isotipo de Bio Salud-Oral (192, 512 y maskable). El service worker deja abrir la app sin conexión.

## 10. Ajustes finales de IHC

| Decisión de diseño | Principio | Dónde se ve en la app |
|---|---|---|
| El **saludo cambia con la hora**: "Buenos días" (5–12), "Buenas tardes" (12–19), "Buenas noches" (19–5). Una sola función (`saludo()` en `src/lib/fechas.ts`) para que el texto sea igual en todas partes. | Nielsen #2 (coincidencia con el mundo real); consistencia (#4). | Panel → Hoy; portal del paciente; respuesta al recordatorio. |
| **Indicadores sin datos**: si no hay citas en el periodo, se escribe "Sin datos aún" en vez de un 0 % o 100 % que no significa nada. Así pasa con asistencia, ocupación, confirmadas e inasistencias. Los gráficos vacíos se reemplazan por una frase que explica por qué ("todavía no hay citas en este periodo"). Los conteos que sí son ciertos con cero citas, como "0 por confirmar mañana" o "Citas en el periodo: 0", se mantienen. | Nielsen #1 (visibilidad del estado: no mostrar un estado falso); Norman (modelo conceptual correcto). | Hoy (tarjetas de indicadores y "Esta semana"); Reportes (resumen, asistencia, motivos, ocupación). |
| **Contraseña de mínimo 8 caracteres anunciada antes de escribir**: bajo "Contraseña" hay una lista de requisitos (mínimo 8 caracteres, una letra, un número) que se marca con ✓ al cumplirse. Al salir del campo, lo que falta se pinta en rojo con ✕. Si se envía igual, aparece el mensaje "La contraseña debe tener mínimo 8 caracteres, con al menos una letra y un número" junto al campo. Si Supabase Auth rechaza la contraseña (débil o filtrada), el error se muestra en el mismo lugar y el foco vuelve al campo. | Prevención de errores (Nielsen #5); reconocer antes que recordar (#6); ayudar a reconocer y corregir errores (#9); WCAG 3.3.1, 3.3.2 y 3.3.3. | Crear cuenta. |
| Al salir del campo de contraseña, la validación **no agrega líneas nuevas**, porque las agregadas desplazaban el botón "Crear cuenta". En la prueba con Playwright, el toque caía fuera del botón y el formulario no se enviaba. Ahora solo cambia el color de la lista, que ya estaba visible. | WCAG 3.2.2 (cambios inesperados al interactuar); estabilidad del diseño. | Crear cuenta. |
| **Citas cuyo horario ya pasó**: el portal nunca muestra como "Tu cita es hoy" una cita que ya empezó. Pasa a "Citas anteriores" con la etiqueta "Ya pasó" (reloj + texto), no "Confirmada". La pantalla actualiza la hora cada 30 s y al volver a la pestaña, así que no se queda con una hora vieja. | Nielsen #1 y #2. | Portal → Mis citas. |
| **No se pueden pedir horarios pasados**: la base de datos solo ofrece y acepta horarios futuros (`t > now()`). Además, el portal oculta los horarios que pasan mientras la pantalla está abierta y deselecciona uno que haya pasado. Ignora el horario de un enlace viejo de la portada, y si hoy ya no quedan horarios, lo dice ("Ya no quedan horarios libres hoy. Prueba con otro día"). | Prevención de errores (Nielsen #5); restricciones (Norman). | Portal → Pedir cita y Cambiar horario. |

- **Verificación (18/12/2026, 00:45 en Lima)**: axe-core (WCAG 2.0/2.1/2.2 A y AA) sobre 8 estados × 2 tamaños = 16 capturas: crear cuenta (vacío y con errores), Hoy y Reportes (con datos y sin citas), Mis citas con una cita pasada de hoy y Pedir cita. Resultado: **0 violaciones**.
  - Comprobado además:
    - Saludo "Buenas noches" en el panel y en el portal.
    - "Sin datos aún" en 4 indicadores de Hoy y 8 lugares de Reportes, sin ningún "100 %".
    - La cita de las 00:00 aparece como "Ya pasó" y no como "Tu cita es hoy".
    - Un horario pasado en el enlace no queda preseleccionado.
    - Al enviar con errores, el foco va al primer campo con error.

## 11. Etapa 2: evaluación con usuarios (`/evaluacion`)

| Decisión de diseño | Principio | Dónde se ve en la app |
|---|---|---|
| Un paso por pantalla, con **barra de progreso nativa** (`<progress>` con etiqueta "Paso X de 10" y nombre del paso). | Nielsen #1 (visibilidad del estado); reduce la carga cognitiva. | Arriba de cada paso. |
| **Consentimiento breve y anónimo** antes de empezar: qué se guarda, para qué y que se puede dejar. Sin nombre, correo ni teléfono. | Ética de la evaluación; Ley 29733 (minimización de datos). | Paso 1. |
| La demo se abre **en otra pestaña** (aviso visible y para lectores de pantalla). El **borrador se guarda en el equipo**, así que cambiar de pestaña o recargar no pierde respuestas. | Prevención de errores (Nielsen #5); control y libertad (#3). | Pasos 3 a 7. |
| Cada tarea se lee junto a sus preguntas. "Si te toma más de 2 minutos, déjala" quita la presión y hace que fallar también sea un dato útil. | Nielsen #10 (ayuda); reducir la ansiedad del participante. | Pasos 4 a 7. |
| Las escalas (SEQ, SUS y UEQ-S) usan **radios nativos** dentro de `fieldset`/`legend`, dibujados como botones de 48 px de alto (≥ 44 px de ancho en móvil). Se manejan con las flechas del teclado. Los extremos ("Muy difícil" / "Muy fácil", "obstructivo" / "impulsor") forman parte del nombre accesible de los puntos 1 y 7. | WCAG 1.3.1, 2.5.8 (tamaño del objetivo), 4.1.2; Fitts. | Pasos 4 a 9. |
| **No se avanza con preguntas sin responder**. Aparece un resumen de errores que recibe el foco, con enlaces a cada pregunta que falta, y un mensaje junto a cada grupo. Al avanzar, el foco va al título del nuevo paso. | WCAG 3.3.1, 3.3.3, 2.4.3; Nielsen #9. | Todos los pasos. |
| Las preguntas abiertas son **opcionales** y lo dicen. El botón final dice lo que hace: "Enviar respuestas". | Nielsen #2 y #5. | Paso 10. |
| La base valida cada valor (rangos, longitudes, consentimiento) y limita los envíos masivos. Si falla la red, el mensaje dice que las respuestas siguen guardadas y qué hacer. | Prevención y recuperación de errores (Nielsen #9). | Envío. |

- **Verificación (18/12/2026)**:
  - axe-core (WCAG 2.0/2.1/2.2 A y AA) sobre 8 pasos en móvil y 9 en escritorio, incluidos los estados con error y la pantalla de agradecimiento: **0 violaciones**.
  - Comprobado:
    - el foco va al resumen de errores y al título de cada paso;
    - la barra de progreso avanza;
    - al recargar se conservan el paso y las respuestas;
    - las opciones miden 45×48 px (UEQ-S en móvil) y 64×48 px (SUS en móvil);
    - un envío anónimo real se guardó (y luego se borró).
  - Permisos (transacción revertida): anónimo inserta, pero no lee ni edita; valores fuera de rango, rechazados; otro usuario ve 0 filas; el doctor ve las respuestas.

