import { useEffect, useState } from 'react'
import { enablePush, pushState } from '../../push'
const labels: Record<string, string> = {
  on: '알림 켜짐',
  denied: '알림 차단됨',
  unsupported: '알림 미지원',
  busy: '연결 중',
  error: '알림 다시 켜기'
}
export const Notifications = () => {
  const [state, setState] = useState('off')
  const fail = () => setState('error')
  useEffect(() => {
    pushState().then(setState).catch(fail)
  }, [])
  const enable = async () => {
    setState('busy')
    try {
      setState(await enablePush())
    } catch {
      fail()
    }
  }
  return (
    <button disabled={!!labels[state] && state !== 'error'} onClick={enable}>
      {labels[state] ?? '알림 켜기'}
    </button>
  )
}
