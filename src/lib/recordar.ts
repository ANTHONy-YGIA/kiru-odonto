import { tokenRespuestaManual } from '../data/repository'
import type { Cita, Consultorio } from '../types'
import { enlaceWhatsApp, mensajeRecordatorio } from './whatsapp'

/**
 * Recordatorio manual por WhatsApp (opción secundaria; los automáticos van por correo y push).
 * Incluye un enlace de respuesta de un solo uso. La ventana se abre dentro del gesto del usuario
 * para que el navegador no la bloquee, y luego se le asigna la dirección.
 */
export async function recordarPorWhatsApp(c: Cita, consultorio: Consultorio) {
  const ventana = window.open('', '_blank')
  try {
    const token = consultorio.es_demo ? undefined : await tokenRespuestaManual(c.id)
    const url = enlaceWhatsApp(c.paciente?.celular ?? '', mensajeRecordatorio(c, consultorio, token), consultorio.es_demo)
    if (ventana) ventana.location.href = url
    else window.location.href = url
  } catch (e) {
    ventana?.close()
    throw e
  }
}
