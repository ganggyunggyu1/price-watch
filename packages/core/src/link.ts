const DOMAINS: Record<string, string> = {
  'coupang.com': 'coupang',
  'smartstore.naver.com': 'naver',
  'brand.naver.com': 'naver',
  'shopping.naver.com': 'naver',
  '11st.co.kr': '11st',
  'gmarket.co.kr': 'gmarket',
  'auction.co.kr': 'auction',
  'ssg.com': 'ssg',
  'lotteon.com': 'lotteon',
  'e-himart.co.kr': 'himart',
  'compuzone.co.kr': 'compuzone',
  'musinsa.com': 'musinsa',
  'kurly.com': 'kurly',
  'oliveyoung.co.kr': 'oliveyoung',
  'danawa.com': 'danawa'
}
const QUERY: Record<string, [string, string]> = {
  gmarket: ['goodscode', 'item.gmarket.co.kr/Item'],
  auction: ['itemno', 'itempage3.auction.co.kr/DetailView.aspx'],
  ssg: ['itemId', 'www.ssg.com/item/itemView.ssg'],
  himart: ['goodsNo', 'www.e-himart.co.kr/app/goods/goodsDetail'],
  compuzone: ['ProductNo', 'www.compuzone.co.kr/product/product_detail.htm'],
  oliveyoung: ['goodsNo', 'www.oliveyoung.co.kr/store/goods/getGoodsDetail.do'],
  danawa: ['pcode', 'prod.danawa.com/info/']
}
const PATHS: Record<string, [RegExp, string]> = {
  coupang: [/^\/(?:vp|vm)\/products\/(\d+)/, 'www.coupang.com/vp/products/'],
  '11st': [/^\/products\/(?:m\/)?(\d+)/, 'www.11st.co.kr/products/'],
  lotteon: [/^\/p\/product\/([\w-]+)/, 'www.lotteon.com/p/product/'],
  musinsa: [/^\/(?:products|app\/goods|goods)\/(\d+)/, 'www.musinsa.com/products/'],
  kurly: [/^\/goods\/(\d+)/, 'www.kurly.com/goods/']
}
const normalize = ({ hostname, pathname, searchParams }: URL, mall: string) => {
  const param = (key: string) => [...searchParams].find(([k]) => k.toLowerCase() === key.toLowerCase())?.[1]
  const params = new URLSearchParams()
  for (const key of ['itemId', 'vendorItemId', 'optionId', 'sitmNo', 'salestrNo', 'itemDtlDivCd', 'optNo']) {
    const value = param(key)
    if (value && !(mall === 'ssg' && key === 'itemId')) params.set(key, value)
  }
  const result = (productId: string, path: string) => {
    const url = new URL('https://' + path)
    for (const [key, value] of params) url.searchParams.set(key, value)
    return { productId, url: url.href }
  }
  if (QUERY[mall]) {
    const [key, path] = QUERY[mall]
    const ids = [...searchParams].filter(([name]) => name.toLowerCase() === key.toLowerCase())
    if (ids.length !== 1) return null
    const [[, id]] = ids
    if ((mall === 'himart' || mall === 'compuzone') && !/^\d+$/.test(id)) return null
    if (id && /^[\w-]+$/.test(id)) return result(id, path + '?' + key + '=' + id)
  }
  if (PATHS[mall]) {
    const [pattern, path] = PATHS[mall]
    const id = pathname.match(pattern)?.[1]
    if (id) return result(id, path + id)
  }
  if (mall === 'naver') {
    const store = pathname.match(/^\/([\w-]+)\/products\/(\d+)/)
    if (store) return result(store[2], hostname.replace(/^m\./, '') + store[0])
    const id = pathname.match(/\/catalog\/(\d+)/)?.[1] ?? param('nvMid')
    if (id && /^\d+$/.test(id)) return result(id, 'search.shopping.naver.com/catalog/' + id)
  }
  return null
}
export const parseLink = (text: string) => {
  const raw = text.match(/https?:\/\/[^\s<>"“”]+/i)?.[0].replace(/[.,!;。)\]}]+$/, '')
  if (!raw || !URL.canParse(raw)) return null
  const link = new URL(raw)
  const { hostname, searchParams, username, password } = link
  if (username || password) return null
  const domain = Object.keys(DOMAINS).find((d) => hostname === d || hostname.endsWith('.' + d))
  const mall = domain ? DOMAINS[domain] : 'other'
  const title = text
    .replace(raw, '')
    .replace(/^\s*\[[^\]]{1,12}\]\s*/, '') // 앞에 붙는 [쿠팡] 같은 가게 이름표
    .replace(/[([{]\s*[)\]}]/g, '') // 주소를 감싸던 빈 괄호
    .replace(/^[\s.,!]+|[\s.,!]+$/g, '')
    .replace(/\s+/g, ' ')
  const short = hostname === 'link.coupang.com'
  const product = short ? null : normalize(link, mall)
  link.hash = ''
  for (const key of [...searchParams.keys()])
    if (/^(utm_|fbclid$|gclid$|napm$|n_media$|n_query$|ref$)/i.test(key)) searchParams.delete(key)
  searchParams.sort()
  const url = short ? raw : (product?.url ?? link.href)
  const auto = !!product && (mall === 'himart' || mall === 'compuzone')
  return { url, mall, productId: product?.productId ?? null, title, auto }
}
