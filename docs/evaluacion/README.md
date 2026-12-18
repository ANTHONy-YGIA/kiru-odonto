# Evaluación con usuarios (Etapa 2)

## Qué es
`https://kiru-odonto.netlify.app/#/evaluacion` es una página pública **sin enlace desde el sitio**. Cada participante:

1. Acepta un consentimiento breve y anónimo (mayor de 18 años; sin nombre, correo ni teléfono).
2. Indica su rango de edad, su perfil (estudiante / paciente / trabajador de salud / otro) y cuánto usa el celular.
3. Abre la demo (`/#/demo`) en otra pestaña y hace 4 tareas. Después de cada una responde si la completó (sí / con dificultad / no) y la **SEQ**, una escala de 1 a 7:
   1. Agendar una cita en un horario libre.
   2. Encontrar a un paciente con alergia a la penicilina y abrir su ficha.
   3. Marcar una caries en una pieza del odontograma.
   4. Ver los reportes (asistencia de los últimos 7 días).
4. Responde el **SUS** (10 afirmaciones, 1–5, adaptado a "Bio Salud-Oral").
5. Responde el **UEQ-S** (8 pares de palabras, 1–7, versión oficial en español).
6. Contesta 3 preguntas abiertas y opcionales: qué le gustó, qué le confundió y qué mejoraría.

Mientras tanto, las respuestas se guardan como borrador en el equipo del participante, así que no se pierden al cambiar de pestaña. Al enviar, se guardan en la tabla `evaluaciones` de Supabase (migración `20261218000010_evaluaciones.sql`):
- **Escritura:** cualquiera puede **insertar**, incluso sin iniciar sesión. La base valida cada valor y admite como máximo 30 respuestas por minuto.
- **Lectura:** solo el **doctor** de un consultorio real puede leerlas. Nadie puede editarlas ni borrarlas desde la app.

## Cómo ver los resultados (cuando quieras)

```powershell
npm run evaluacion
```

El script pide el correo y la contraseña de tu **cuenta de doctor**, descarga las respuestas y genera en esta carpeta:

- `resultados.md`: resumen con interpretación, tablas, gráficos y respuestas abiertas.
- `respuestas.csv`: datos en bruto, una fila por participante y sin datos personales.
- Gráficos: `sus-participantes.png`, `sus-bangor.png`, `ueq-escalas.png`, `ueq-items.png`, `tareas-exito.png` y `tareas-seq.png`.

Para no escribir la contraseña cada vez, crea `.env.local` (git lo ignora) con `EVAL_EMAIL=...` y `EVAL_PASSWORD=...`.
Sin conexión: `node scripts/analisis-evaluacion.mjs --archivo respuestas.json`.

## Qué calcula
- **SUS** por participante: ítems impares (respuesta − 1) e ítems pares (5 − respuesta), sumados y multiplicados por 2,5. Promedio con IC 95 %. Para interpretarlo:
  - adjetivo de **Bangor et al. (2009)**;
  - aceptabilidad (Bangor et al., 2008);
  - nota y percentil aproximado frente a la referencia de Sauro (media 68).
- **UEQ-S**: escalas pragmática (pares 1–4), hedónica (pares 5–8) y global, de −3 a +3. Incluye IC 95 %, α de Cronbach y la categoría del benchmark de Schrepp et al. (2017).
- **Tareas**: tasa de éxito ("sí" + "con dificultad"), con intervalo de Wald ajustado, y SEQ promedio con IC 95 %.
