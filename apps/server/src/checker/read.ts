import type { Mall } from '../malls'

export const readPage = async ({ url, key, parse }: Mall, signal: AbortSignal) => {
  const response = await fetch(url, {
    redirect: 'error',
    signal: AbortSignal.any([signal, AbortSignal.timeout(20000)])
  })
  if (!response.ok) throw Error('HTTP ' + response.status)
  const bytes = await response.arrayBuffer()
  return parse(new TextDecoder(key === 'compuzone' ? 'euc-kr' : 'utf-8').decode(bytes))
}
