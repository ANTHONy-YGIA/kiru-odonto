// Se importa dentro del service worker generado por vite-plugin-pwa (workbox.importScripts).
// Muestra el recordatorio de cita con los botones "Asistiré" / "No podré ir".
self.addEventListener('push', (event) => {
  let d = {}
  try { d = event.data ? event.data.json() : {} } catch { d = { body: event.data && event.data.text() } }
  const opciones = {
    body: d.body || 'Tienes un recordatorio de tu cita.',
    icon: '/pwa-192x192.png',
    badge: '/pwa-64x64.png',
    lang: 'es-PE',
    data: d,
    actions: d.si ? [{ action: 'si', title: 'Asistiré' }, { action: 'no', title: 'No podré ir' }] : [],
  }
  event.waitUntil(self.registration.showNotification(d.title || 'Bio Salud-Oral', opciones))
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const d = event.notification.data || {}
  const url = event.action === 'si' ? d.si : event.action === 'no' ? d.no : d.url || '/'
  event.waitUntil(self.clients.openWindow(url))
})
