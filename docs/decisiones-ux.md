# Decisiones de diseño de KiruOdonto y su fundamento en IHC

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

### Resultados de las auditorías (17/12/2026)
- **axe-core** (`scripts/auditoria.mjs`, etiquetas WCAG 2.0/2.1/2.2 A y AA) sobre 17 pantallas × 2 tamaños = 34 estados: **0 violaciones**. La primera pasada encontró 3 tipos de problema serio (contraste en la maqueta de la landing, y nombre accesible distinto del texto visible en los bloques libres y en la vista semana), ya corregidos. Detalle en `docs/axe-resultados.json`.
- **Lighthouse 13** (móvil, build final en local): landing 100 / 100 / 100 / 100 y portal 96 / 100 / 100 / 100 (rendimiento / accesibilidad / buenas prácticas / SEO). Sobre el despliegue anterior en Netlify: 97 / 96 / 100 / 100; el 96 se debía al contraste ya corregido. Informes en `docs/lighthouse/`.
- **PWA**: el manifest tiene íconos de 192, 512 y maskable, y Chrome no reporta errores de instalabilidad. El service worker se activa y la app abre sin conexión (probado en Netlify y en local). Lighthouse 13 ya no tiene la categoría PWA.
