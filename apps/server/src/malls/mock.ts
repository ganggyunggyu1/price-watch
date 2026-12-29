import { load } from 'cheerio/slim'
import { stock, won, type Product } from './common'
export const parseBody = (html: string): Product => {
  const $ = load(html)
  const name = $('h1').text().trim()
  if (!name) throw Error('상품명 없음')
  return { name, price: won($('.price').text()), inStock: stock($('.stock').text().trim()) }
}
