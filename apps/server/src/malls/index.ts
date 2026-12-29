import { parseHimart } from './himart'
import { parseCompuzone } from './compuzone'
import { parseBody } from './mock'
import type { Product } from './common'
export type Mall = { key: string; productId: string; url: string; parse: (html: string) => Product }
export const resolveMall = (input: string): Mall | null => {
  const url = URL.parse(input)
  if (!url || url.username || url.password) return null
  const { hostname, port, pathname, searchParams, protocol } = url
  if (
    ['localhost', '127.0.0.1'].includes(hostname) &&
    port === '5711' &&
    protocol === 'http:' &&
    ['/body', '/jsonld'].includes(pathname)
  )
    return {
      key: 'mock',
      productId: pathname.slice(1),
      url: 'http://127.0.0.1:5711' + pathname,
      parse: pathname === '/body' ? parseBody : parseHimart
    }
  if (port || !['http:', 'https:'].includes(protocol)) return null
  const himart =
    ['www.e-himart.co.kr', 'e-himart.co.kr'].includes(hostname) && pathname === '/app/goods/goodsDetail'
  const compuzone =
    ['www.compuzone.co.kr', 'compuzone.co.kr'].includes(hostname) &&
    pathname === '/product/product_detail.htm'
  if (!himart && !compuzone) return null
  const param = himart ? 'goodsNo' : 'ProductNo'
  const productId = searchParams.get(param)
  if (!productId || !/^\d+$/.test(productId) || searchParams.getAll(param).length !== 1) return null
  const domain = himart ? 'www.e-himart.co.kr' : 'www.compuzone.co.kr'
  return {
    key: himart ? 'himart' : 'compuzone',
    productId,
    url: 'https://' + domain + pathname + '?' + param + '=' + productId,
    parse: himart ? (html) => parseHimart(html, productId) : parseCompuzone
  }
}
