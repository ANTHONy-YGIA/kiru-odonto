# NOTAS — decisiones tomadas durante la construcción

## Cambio de alcance: Supabase en lugar de localStorage (pedido del equipo, 17/12)
El CLAUDE.md original decía "sin backend" y "PIN 1234". Por instrucción posterior del equipo se usa **Supabase (PostgreSQL)**:
- Proyecto Supabase `kiru-odonto` (región sa-east-1, São Paulo, la más cercana a Puno).
- Migraciones en `supabase/migrations/` (esquema, RLS, seed + portal).
- **Multi-consultorio**: todas las tablas llevan `consultorio_id`; RLS con `private.mi_consultorio()` (security definer) → cada usuario solo ve su consultorio.
- **Login real**: Supabase Auth con correo + contraseña. Al crear cuenta se pide el registro del consultorio (`registrar_consultorio`).
- **Demo**: "Probar demo" = inicio de sesión **anónimo** + `crear_consultorio_demo()`, que clona el seed (`private.sembrar_demo`) en un consultorio propio. "Restablecer demo" (`restablecer_demo()`) borra y vuelve a sembrar. Esto reemplaza al PIN 1234.
- **Portal del paciente**: `/p/:token` con token único por cita (uuid). RPC `security definer` (`portal_cita`, `portal_confirmar`, `portal_horarios_libres`, `portal_reprogramar`) validan el token. Los cambios llegan a la agenda por **Realtime** (tabla `citas` en la publicación `supabase_realtime`).
- Acceso alternativo DNI + código de 4 dígitos (`portal_acceso`). Cada paciente tiene un código aleatorio.
- **Ley 29733**: el registro de paciente exige marcar el consentimiento; se guarda `consentimiento_datos` y `consentimiento_at`.
- Toda lectura/escritura pasa por `src/data/repository.ts`.

## Prevención de cruces en dos capas
- UI: los horarios ocupados/fuera de horario/pasados se muestran deshabilitados con candado.
- BD: restricción `EXCLUDE USING gist` sobre `tstzrange(inicio, fin)` por consultorio (ignora canceladas). `fin` lo calcula un trigger porque una expresión con `timestamptz + interval` no es IMMUTABLE.

## Otras decisiones
- Tailwind **v4**: los design tokens están en `src/index.css` (`@theme`) en lugar de `tailwind.config`.
- La plantilla de Vite trajo React 19 (no 18). Compatible con todo lo usado.
- Hora en formato 24 h ("16:30") en toda la app. Zona horaria del consultorio: America/Lima (el seed y las RPC la usan; el navegador se asume en Perú).
- **WhatsApp en la demo**: los celulares del seed son ficticios, así que en consultorios demo los enlaces `wa.me` se abren **sin número** (WhatsApp pide elegir el contacto). Así nunca se escribe a un desconocido. En consultorios reales se usa `wa.me/51<celular>`.
- Dirección de demo "Jr. Ilave 315" (Juliaca, Puno) es de ejemplo; cambiarla en Ajustes.
- HashRouter para Netlify sin redirecciones.

## Pendiente / riesgos
- **Habilitar inicio de sesión anónimo** en Supabase: Authentication → Sign In / Providers → "Allow anonymous sign-ins". Sin eso "Probar demo" falla.
- Para producción conviene activar CAPTCHA (Turnstile) en Auth para frenar la creación masiva de usuarios anónimos, y limpiar consultorios demo antiguos (p. ej. con pg_cron).
- El código de 4 dígitos del portal es fácil de adivinar por fuerza bruta: aceptable para demo; en producción, limitar intentos.

## Verificación hecha (17/12)
- RLS probado en SQL con dos usuarios: cada uno ve solo sus 25 pacientes; un UPDATE sobre datos ajenos afecta 0 filas.
- Portal como `anon`: `portal_cita`, `portal_confirmar` y `portal_reprogramar` funcionan; un insert que se cruza falla con 23P01.
- En el navegador (local): login, Hoy, Nueva cita en 3 pasos con candados, odontograma guardando en Supabase, portal del paciente.
- Advisors de Supabase: solo avisos esperados (funciones security definer ejecutables por anon/authenticated; las del portal son públicas por diseño y validan el token, las demás validan `auth.uid()`).
- Cuenta de prueba local (correo + contraseña) en `.env.test.local`, que no se sube a git.

## Verificación en producción y Fase 4 (17/12, noche)
- En https://kiru-odonto.netlify.app: "Probar demo" crea y siembra el consultorio en ~3 s.
- Portal en dos pestañas: **confirmar** y **reprogramar** (09:30 → 16:00) se ven en la agenda de la otra pestaña sin recargar (Realtime).
- El **login con correo** en la URL publicada no lo probó Claude (no escribe contraseñas en sitios publicados); se probó en local contra el mismo Supabase. Falta que el equipo lo pruebe en Netlify.
- Dirección de la demo corregida: "Jr. Ilave 315" + ciudad "Juliaca, Puno" (antes salía "Juliaca, Juliaca").
- axe (WCAG 2.2 A/AA): 0 violaciones en 34 estados (17 pantallas × 2 tamaños). Script reutilizable: `npm run auditoria -- <URL>` (por defecto `http://localhost:4173` con `npx vite preview`). **Cada ejecución crea 2 consultorios demo anónimos** en Supabase.
- Lighthouse 13 (móvil, build final en local): landing 100/100/100/100; portal 96/100/100/100. Informes en `docs/lighthouse/` (`netlify-antes-*` corresponde al despliegue anterior a las correcciones).
- PWA: instalable (sin errores de instalabilidad en Chrome), el service worker se activa y la app abre sin conexión. El precache solo incluye las fuentes latinas.
- Las capturas de `docs/capturas/` se tomaron de noche: en "Hoy" no aparece la tarjeta "Siguiente paciente" porque ya no quedan citas. Para el informe conviene repetirlas en horario de atención: `npm run auditoria -- https://kiru-odonto.netlify.app`.
- Limpieza pendiente: los usuarios anónimos y consultorios demo se acumulan en Supabase. Conviene una tarea programada (pg_cron) que borre los demo de más de 7 días.

## Fase 5 — Sistema propio de Bio Salud-Oral (18/12)
- **Diseño elegido**: Opción 3 "Bio", con el logo definitivo de `docs/logo/logo-referencia.png` redibujado en SVG (`src/components/Logo.tsx`, `public/isotipo.svg`). Ver `docs/propuestas/README.md`.
- **Consultorio real creado** en Supabase (slug `bio-salud-oral`, `es_demo = false`) **con dirección y WhatsApp vacíos** a propósito: no se publica un dato inventado de un negocio real. Mientras estén vacíos:
  - la portada muestra "Dirección por confirmar" y un mapa de Juliaca;
  - "Pedir cita por WhatsApp" abre WhatsApp sin número (pide elegir el contacto).
  
  El doctor los completa en Ajustes al crear su cuenta (`docs/crear-cuenta-doctor.md`).
- **Sin registro público**: se eliminó la RPC `registrar_consultorio`. Supabase Auth sigue aceptando altas por API (lo exige el inicio anónimo de la demo), pero una cuenta sin perfil no ve nada (RLS) y la app le muestra "Tu cuenta aún no está vinculada".
- **Invitar asistente** con contraseña temporal (Edge Function `invitar-asistente`, `verify_jwt = false` porque valida el token por su cuenta). Se eligió esto en lugar de un correo de invitación: el correo incluido en Supabase solo envía a miembros del equipo del proyecto, así que la invitación por correo no llegaría sin un SMTP propio.
- **Demo** movida a `/demo` (no enlazada) con banner fijo. Si había una sesión real abierta, `iniciarDemo` la cierra antes de entrar como anónimo.
- **Seed** ampliado a 30 días hacia atrás y 7 hacia adelante, con motivos de consulta ponderados, para que Reportes tenga datos útiles.
- El recordatorio de WhatsApp incluye el **código de 4 dígitos** del paciente para "Ver mi cita".
- **Reducir movimiento**: `MotionGlobalConfig.skipAnimations` y Recharts sin animación. Además de cumplir WCAG 2.3.3, esto hace estables las capturas automáticas.
- **Capturas** (`npm run auditoria`) con horario simulado: el reloj del navegador se fija hoy a las 10:40 (hora de Lima) y las citas de hoy desde las 10:30 se ponen como confirmadas o por confirmar con la propia sesión demo. En móvil, las pantallas de la app se capturan al tamaño del teléfono.
- El mapa embebido de Google no aparece en las capturas automáticas (el navegador sin interfaz no lo carga a tiempo); en un navegador normal sí carga.
- Bundle: Recharts (~460 kB) y Framer Motion van en chunks separados que solo cargan las pantallas que los usan.
