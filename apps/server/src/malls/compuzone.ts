import { load } from 'cheerio/slim'
import { clean, stock, won, type Product } from './common'
export const parseCompuzone = (html: string): Product => {
  const $ = load(html)
  $('[hidden], [style]')
    .filter(
      (_, node) =>
        $(node).is('[hidden]') ||
        /display\s*:\s*none|visibility\s*:\s*hidden/i.test($(node).attr('style') ?? '')
    )
    .remove()
  const name = clean($('.tit_p_name').first().text())
  if (!name) throw Error('상품명 없음')
  const price = won($('.price_real').first().text())
  const inStock = stock(clean($('a.buy, .soldout, .sold_out').first().text()))
  return { name, price, inStock }
}
