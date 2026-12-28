self.addEventListener('push', (event) => {
  const { key, who, title, body, url } = event.data.json()
  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      tag: key,
      icon: who ? `/notification-${who}.png` : '/icon-192.png',
      lang: 'id',
      data: { url },
    }),
  )
})

async function openPage(address) {
  const windows = await self.clients.matchAll({ type: 'window' })
  const [open] = windows
  if (!open) return self.clients.openWindow(address)
  await open.focus()
  open.postMessage({ open: address })
}

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil(openPage(event.notification.data.url))
})
