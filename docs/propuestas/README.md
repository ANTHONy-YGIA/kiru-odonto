# Propuestas visuales · Bio Salud-Oral (Fase 5)

Tres direcciones para el sistema propio del Centro Odontológico Bio Salud-Oral. Cada archivo muestra la **página pública**, la pantalla **Hoy** y la **ficha con odontograma**, en escritorio (1280 px) y móvil (390 px).

| Opción | Archivo | Idea | Color | Tipografía | Logo |
|---|---|---|---|---|---|
| 1 · Consulta precisa | `opcion-1.html` | Sobria y exacta, tipo Linear o Cal.com. La portada muestra los próximos horarios libres. | Azul cobalto, aqua, grises fríos | Geist | Diente de una sola línea continua con curva de sonrisa |
| 2 · Pallay | `opcion-2.html` | Cálida y andina: color baya de los tejidos, sol azafrán y banda textil (pallay). Barra lateral oscura. | Baya, azafrán, verde hoja | Bricolage Grotesque + Figtree | Diente con las montañas del altiplano en espacio negativo y sol |
| 3 · Bio | `opcion-3.html` | Fresca y cercana, tipo Doctolib o One Medical. Navegación en píldoras, tarjetas que flotan. | Menta, verde tinta, limón | Outfit + DM Sans | Dos hojas que forman un diente; el espacio entre ellas es la raíz |

## Cómo verlas
Abre cualquier `opcion-N.html` en el navegador: se ve el tablero con las 6 vistas. Para ver una pantalla sola, a tamaño real y adaptable, agrega `?v=publica`, `?v=hoy` o `?v=ficha` a la URL.

Las capturas están en `capturas/` (tablero completo y cada pantalla). Para regenerarlas:

```
python -m http.server 4300 --directory docs/propuestas
node scripts/capturar-propuestas.mjs http://127.0.0.1:4300 1 2 3
```

## Común a las tres
- Odontograma con **dientes de forma anatómica** según el tipo (incisivo, canino, premolar, molar), raíces hacia arriba en la arcada superior y diagrama circular de 5 caras. Se mantiene la convención rojo = por tratar y azul = realizado.
- **Vista ampliada de la pieza** con sus 5 caras rotuladas (vestibular, palatina o lingual, mesial, distal y oclusal).
- Ilustraciones propias en SVG para los servicios (no son fotos de stock).
- Estados de cita siempre con color, ícono y texto.
- Pie de página: "Sistema desarrollado por KiruOdonto".
- Mapa ilustrado de muestra. En la implementación se usará un mapa embebido con la dirección configurable.

Los logos son propuestas originales. Si Bio Salud-Oral ya tiene un logo registrado, conviene usar el suyo o validar la propuesta con el consultorio.

---

## Elección (17/12/2026)

Se eligió la **Opción 3 · Bio** como base del rediseño, con tres ajustes del equipo:

1. **Logo definitivo**: el de `docs/logo/logo-referencia.png` (variante de arriba a la izquierda), redibujado como SVG vectorial limpio.
   - Diente de trazo continuo con degradado de verde #12A37F a verde oscuro #0B4D3B, curva de sonrisa y brillo amarillo.
   - Logo principal: diente + barra vertical + "Bio" / "Salud-Oral" / "Centro odontológico".
   - Solo el diente (isotipo) para el favicon, los íconos de la PWA (192, 512 y maskable) y la barra superior en móvil.
   - Todo sale de un único componente: `src/components/Logo.tsx` (más `public/isotipo.svg` para los íconos).
   - Se descartó el logo de las dos hojas y la paleta de la Opción 3 se ajustó a los verdes del logo.
2. **Portada**: se sumó la tarjeta "Próximos horarios libres" de la Opción 1, en vivo desde la agenda, junto a la tarjeta de ejemplo de la cita y el mensaje de WhatsApp. El horario de la portada sale del horario configurado del consultorio.
3. Se implementó toda la Fase 5 con este diseño.

### Por qué la Opción 3 (insumo para el informe)
- **Usuarios y contexto**: pacientes del sur del Perú que entran desde el celular y un doctor que usa la app con una mano entre pacientes. La Opción 3 tiene los objetivos táctiles más grandes (botones en píldora de 48–56 px), una barra inferior flotante en la zona del pulgar y un botón "+" circular. Reduce el esfuerzo motor (ley de Fitts).
- **Confianza y cercanía**: un consultorio de barrio necesita verse cercano, no corporativo. El verde menta y las formas redondas transmiten salud y calma sin el frío de un hospital. La Opción 1, más sobria, se sentía como software de oficina; la Opción 2, más expresiva, competía con la información clínica.
- **Coherencia con la marca**: el nombre "Bio" y el logo elegido son verdes, así que la paleta de la Opción 3 se adapta sin forzar.
- **Jerarquía clara**: la tarjeta "Siguiente paciente" a color, con la hora muy grande, cumple el objetivo principal de "Hoy" (Nielsen #1, visibilidad del estado). El resto queda en superficies blancas neutras (Nielsen #8, diseño minimalista).
- **Lo mejor de la Opción 1**: los "Próximos horarios libres" en vivo dan a la portada una función útil y verificable (el paciente ve que hay espacio antes de escribir), no solo decorativa.
