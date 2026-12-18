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

### Resultados de las auditorías
- **Fase 5 (18/12/2026)**: axe-core con etiquetas WCAG 2.0/2.1/2.2 A y AA (`npm run auditoria`) sobre 19 pantallas × 2 tamaños = 38 estados: **0 violaciones**. Detalle en `docs/axe-resultados.json`.
  - Problemas encontrados y corregidos en el rediseño:
    - Texto gris sobre el fondo verde claro con contraste 4.41:1 (se subió a gris 600).
    - Gráficos de Recharts con elementos enfocables dentro de una zona oculta a lectores de pantalla.
    - Enlaces del logo cuyo nombre accesible no incluía el texto visible.
    - Un `fieldset` que ensanchaba la página en móvil.
  - Las capturas simulan el horario de atención: reloj del navegador a las 10:40 (hora de Lima), para que se vea "Siguiente paciente".
- **Fase 4 (17/12/2026)**: 0 violaciones en 34 estados. Lighthouse móvil en el sitio publicado: accesibilidad 100, buenas prácticas 100, SEO 100, rendimiento 91.
- **PWA**: el manifest usa el isotipo de Bio Salud-Oral (192, 512 y maskable). El service worker deja abrir la app sin conexión.
