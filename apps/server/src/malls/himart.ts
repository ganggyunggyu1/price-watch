import { load } from 'cheerio/slim'
import { clean, stock, won, type Product } from './common'
export const parseHimart = (html: string, productId?: string): Product => {
  const $ = load(html)
  for (const script of $('script[type="application/ld+json"]').toArray()) {
    const data = JSON.parse($(script).text())
    if (data['@type'] !== 'Product') continue
    const { offers, sku, name } = data
    if (productId && sku && sku !== productId) throw Error('상품 번호 불일치')
    if (typeof name !== 'string' || !clean(name) || (offers.priceCurrency && offers.priceCurrency !== 'KRW'))
      throw Error('상품 정보 오류')
    const price = won(offers.price)
    const displayed = $('#disPrice').first().text() || $('#totalPrice').first().text()
    if (displayed && won(displayed) !== price) throw Error('화면 판매가 불일치')
    const inStock = stock(offers.availability.split('/').pop())
    const button = clean($('.hm-purchase-tool__launcher').first().text())
    if (button && stock(button) !== inStock) throw Error('재고 불일치')
    const title = clean($('.hm-goods-name').first().text())
    return { name: title.endsWith(clean(name)) ? title : clean(name), price, inStock }
  }
  throw Error('상품 JSON-LD 없음')
}
