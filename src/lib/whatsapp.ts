import type { Cita, Consultorio, Paciente } from '../types'
import { diaRelativo, hora } from './fechas'

/**
 * En la demo los celulares son ficticios: el enlace se abre sin número para que
 * WhatsApp pida elegir el contacto y nunca se escriba a un desconocido.
 */
export function enlaceWhatsApp(celular: string, texto: string, demo: boolean) {
  const numero = !demo && celular ? (celular.startsWith('51') ? celular : '51' + celular) : ''
  return `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`
}

export const enlaceRespuesta = (token: string) => `${window.location.origin}/#/respuesta/${token}`

/** Mensaje manual por WhatsApp (opción secundaria): enlace de respuesta de un solo uso, sin iniciar sesión. */
export function mensajeRecordatorio(c: Cita, consultorio: Consultorio, token?: string) {
  const nombre = c.paciente?.nombres.split(' ')[0] ?? ''
  return `Hola ${nombre}, le saluda ${consultorio.nombre}. Le recordamos su cita de ${c.motivo.toLowerCase()} ${diaRelativo(c.inicio)} a las ${hora(c.inicio)}.\n` +
    `Dirección: ${[consultorio.direccion, consultorio.ciudad].filter(Boolean).join(', ')}.\n` +
    (token ? `Confirme o avísenos si no podrá venir aquí: ${enlaceRespuesta(token)}\n` : '') +
    '¡Le esperamos!'
}

export function mensajeEspacioLibre(p: Pick<Paciente, 'nombres'>, inicio: Date, consultorio: Consultorio) {
  return `Hola ${p.nombres.split(' ')[0]}, le escribe ${consultorio.nombre}. Se liberó un espacio ${diaRelativo(inicio)} a las ${hora(inicio)}. ¿Le gustaría tomarlo? Responda a este mensaje y se lo reservamos.`
}

export function mensajeRecall(p: Pick<Paciente, 'nombres'>, consultorio: Consultorio) {
  return `Hola ${p.nombres.split(' ')[0]}, le saluda ${consultorio.nombre}. Ya pasaron más de 6 meses desde su último control dental. ¿Le gustaría agendar una cita? Responda este mensaje y le buscamos un horario.`
}

/** Enlace hacia el WhatsApp del consultorio (si aún no está configurado, WhatsApp pide elegir el contacto). */
export const enlaceConsultorio = (whatsapp: string, texto: string) => {
  const n = whatsapp.replace(/\D/g, '')
  return `https://wa.me/${n ? (n.startsWith('51') ? n : '51' + n) : ''}?text=${encodeURIComponent(texto)}`
}
