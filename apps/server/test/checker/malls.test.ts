import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { resolveMall } from '../../src/malls'
const fixture = (name: string) =>
  readFileSync(new URL('../fixtures/' + name + '.html', import.meta.url), 'utf8')
const himart = 'https://www.e-himart.co.kr/app/goods/goodsDetail?goodsNo=0062582065'
const compuzone = 'https://www.compuzone.co.kr/product/product_detail.htm?ProductNo=1390955'

it('하이마트 상품 코드 앞자리와 JSON-LD 판매가를 보존한다', () => {
  const mall = resolveMall(himart)!
  expect(mall.productId).toBe('0062582065')
  expect(mall.parse(fixture('himart'))).toMatchObject({
    name: expect.stringContaining('I360'),
    price: 139000,
    inStock: true
  })
  expect(() => mall.parse(fixture('himart').replace('139,000', '119,000'))).toThrow()
})
it('컴퓨존 숨은 가격과 할인율을 무시한다', () => {
  const mall = resolveMall(compuzone)!
  expect(mall.productId).toBe('1390955')
  expect(mall.parse(fixture('compuzone'))).toMatchObject({
    name: expect.stringContaining('BQ395W'),
    price: 498000,
    inStock: true
  })
  expect(() => mall.parse(fixture('compuzone').replace('498,000', ''))).toThrow()
})
it('지원하지 않는 몰과 임의 경로는 읽지 않는다', () => {
  for (const url of [
    'invalid',
    himart.replace('.kr/', '.kr.example.org/'),
    compuzone.replace('1390955', 'x'),
    'http://127.0.0.1:5711/set'
  ])
    expect(resolveMall(url)).toBeNull()
})
it('모의 몰 두 형식의 품절과 이름을 읽는다', () => {
  const sample = { name: 'A & B', price: 12900, inStock: false }
  const mock = 'http://127.0.0.1:5711/'
  expect(
    resolveMall(mock + 'body')!.parse(
      '<h1>A &amp; B</h1><strong class="price">12,900원</strong><p class="stock">품절</p>'
    )
  ).toEqual(sample)
  expect(
    resolveMall(mock + 'jsonld')!.parse(
      '<script type="application/ld+json">{"@type":"Product","name":"A & B","offers":{"price":12900,"availability":"https://schema.org/OutOfStock"}}</script>'
    )
  ).toEqual(sample)
})
it('구매 버튼과 JSON-LD 재고가 다르면 판정을 중단한다', () => {
  expect(() =>
    resolveMall(himart.replace('0062582065', '0064594530'))!.parse(fixture('stock-conflict'))
  ).toThrow('재고 불일치')
})
