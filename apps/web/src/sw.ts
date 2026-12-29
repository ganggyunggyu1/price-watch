/// <reference lib="webworker" />
const worker = globalThis as unknown as ServiceWorkerGlobalScope
const readNotice = (data: PushMessageData | null) => {
  try {
    const { title, body, url, tag } = data?.json()
    if (typeof title === 'string' && title.trim())
      return {
        title,
        body: typeof body === 'string' ? body : '',
        tag: typeof tag === 'string' ? tag : undefined,
        url: typeof url === 'string' && /^[/]items[/]\d+$/.test(url) ? url : '/'
      }
  } catch {}
  return { title: '그때살게', body: '새 알림이 있어요', url: '/', tag: undefined }
}
const handlePush = (event: PushEvent) => {
  const { title, body, url, tag } = readNotice(event.data)
  event.waitUntil(worker.registration.showNotification(title, { body, data: { url }, tag }))
}
const openItem = async (path: string) => {
  const url = new URL(path, worker.location.origin)
  if (url.origin !== worker.location.origin) return
  const windows = await worker.clients.matchAll({ type: 'window', includeUncontrolled: true })
  for (const client of windows) {
    try {
      const target = client.url === url.href ? client : await client.navigate(url.href)
      if (target) return await target.focus()
    } catch {
      continue
    }
  }
  return worker.clients.openWindow(url.href)
}
const handleClick = (event: NotificationEvent) => {
  event.notification.close()
  event.waitUntil(openItem(event.notification.data?.url ?? '/'))
}
worker.addEventListener('push', handlePush)
worker.addEventListener('notificationclick', handleClick)
export {}
