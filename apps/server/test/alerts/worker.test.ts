import { expect, it, vi } from 'vitest'

it('내용이 비어도 알림을 표시하고 상세 창을 이동하거나 새로 열어요', async () => {
  const showNotification = vi.fn()
  const focus = vi.fn()
  const navigate = vi.fn().mockResolvedValue({ focus })
  const openWindow = vi.fn()
  const matchAll = vi.fn().mockResolvedValueOnce([{ navigate }]).mockResolvedValue([])
  const listeners = new Map<string, (event: object) => void>()
  const listen = (name: string, handler: (event: object) => void) => listeners.set(name, handler)
  vi.stubGlobal('location', { origin: 'https://price.example' })
  vi.stubGlobal('addEventListener', listen)
  vi.stubGlobal('clients', { matchAll, openWindow })
  vi.stubGlobal('registration', { showNotification })
  try {
    await import('../../../web/src/sw')
    const waitUntil = vi.fn()
    const push = listeners.get('push')!
    push({ data: null, waitUntil })
    expect(showNotification).toHaveBeenCalledWith('그때살게', expect.anything())
    const json = () => ({ title: '니트', url: '/items/7' })
    push({ data: { json }, waitUntil })
    const { data } = showNotification.mock.calls[1][1]
    const notification = { data, close: vi.fn() }
    const click = listeners.get('notificationclick')!
    click({ notification, waitUntil })
    await waitUntil.mock.lastCall![0]
    expect(navigate).toHaveBeenCalledWith('https://price.example/items/7')
    expect(focus).toHaveBeenCalledOnce()
    expect(openWindow).not.toHaveBeenCalled()
    click({ notification, waitUntil })
    await waitUntil.mock.lastCall![0]
    expect(openWindow).toHaveBeenCalledWith('https://price.example/items/7')
  } finally {
    vi.unstubAllGlobals()
  }
})
