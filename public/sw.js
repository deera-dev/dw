const OPENED = 'dw-opened'
const OPENED_ADDRESS = '/opened-notification'
const MOST_ACTIONS = 2

self.addEventListener('push', (event) => {
  const { key, who, title, body, url, answers = [], answerUrl } = event.data.json()
  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      tag: key,
      icon: who ? `/notification-${who}.png` : '/icon-192.png',
      lang: 'id',
      data: { url, answers, answerUrl },
      actions: answers
        .slice(0, MOST_ACTIONS)
        .map(({ label }, index) => ({ action: String(index), title: label })),
    }),
  )
})

async function openPage(address) {
  const cache = await caches.open(OPENED)
  await cache.put(OPENED_ADDRESS, new Response(address))
  const windows = await self.clients.matchAll({ type: 'window' })
  const [open] = windows
  if (!open) return self.clients.openWindow(address)
  await open.focus()
  open.postMessage({ opened: true })
}

async function sendAnswer({ tag, icon, data }, { label, ...answer }) {
  const response = await fetch(data.answerUrl, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ answer }),
  }).catch(() => null)
  if (!response?.ok) return openPage(data.url)
  await self.registration.showNotification(`${label}, udah dicatat`, {
    tag,
    icon,
    lang: 'id',
    silent: true,
    data: { url: data.url, answers: [] },
  })
}

self.addEventListener('notificationclick', (event) => {
  const { notification, action } = event
  notification.close()
  const answer = action ? notification.data.answers[Number(action)] : undefined
  event.waitUntil(
    answer ? sendAnswer(notification, answer) : openPage(notification.data.url),
  )
})
