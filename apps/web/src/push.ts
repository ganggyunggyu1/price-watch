/// <reference types="vite/client" />
import { api } from './shared'
const workerUrl = import.meta.env.PROD ? '/sw.js' : '/src/sw.ts'

export type PushStatus = 'unsupported' | 'denied' | 'off' | 'on'
const supported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
const registration = () => navigator.serviceWorker.getRegistration(new URL(workerUrl, location.href).href)
export const pushState = async (): Promise<PushStatus> => {
  if (!supported()) return 'unsupported'
  if (Notification.permission === 'denied') return 'denied'
  if (Notification.permission !== 'granted') return 'off'
  return (await (await registration())?.pushManager.getSubscription()) ? 'on' : 'off'
}
export const getPushStatus = pushState
const waitForActive = async (reg: ServiceWorkerRegistration) => {
  if (reg.active) return
  const worker = reg.installing ?? reg.waiting
  if (!worker) throw Error('알림을 준비하지 못했어요')
  await new Promise<void>((resolve, reject) => {
    const check = () => {
      if (worker.state === 'activated') resolve()
      else if (worker.state === 'redundant') reject(Error('알림을 준비하지 못했어요'))
      else return
      worker.removeEventListener('statechange', check)
    }
    worker.addEventListener('statechange', check)
    check()
  })
}
export const enablePush = async (): Promise<PushStatus> => {
  if (!supported()) return 'unsupported'
  const permission = await Notification.requestPermission()
  if (permission !== 'granted') return permission === 'denied' ? 'denied' : 'off'
  const reg = await navigator.serviceWorker.register(workerUrl, { type: 'module' })
  await waitForActive(reg)
  const {
    data: { publicKey }
  } = await api.get<{ publicKey: string }>('/push/key')
  const existing = await reg.pushManager.getSubscription()
  const subscription =
    existing ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: publicKey }))
  try {
    await api.post('/push/subscribe', subscription.toJSON())
  } catch (error) {
    if (!existing) await subscription.unsubscribe()
    throw error
  }
  return 'on'
}
export const disablePush = async (): Promise<PushStatus> => {
  if (!supported()) return 'unsupported'
  const subscription = await (await registration())?.pushManager.getSubscription()
  if (subscription) {
    await api.delete('/push/subscribe', { data: { endpoint: subscription.endpoint } })
    await subscription.unsubscribe()
  }
  return pushState()
}
export const testPush = async () => (await api.post<{ sent: number }>('/push/test')).data.sent
