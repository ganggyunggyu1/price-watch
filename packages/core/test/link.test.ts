import { expect, it } from 'vitest'
import { parseLink } from '../src'

const examples = [
  ['www.coupang.com/vp/products/123?itemId=42&src=ad', 'coupang', '123'],
  ['m.coupang.com/vm/products/123?sourceType=share', 'coupang', '123'],
  ['link.coupang.com/a/Ab9?s=1', 'coupang', null],
  ['smartstore.naver.com/shop/products/111?NaPm=abc', 'naver', '111'],
  ['m.brand.naver.com/shop/products/222', 'naver', '222'],
  ['search.shopping.naver.com/catalog/333', 'naver', '333'],
  ['m.11st.co.kr/products/m/444', '11st', '444'],
  ['www.11st.co.kr/products/444', '11st', '444'],
  ['item.gmarket.co.kr/Item?goodscode=555', 'gmarket', '555'],
  ['m.gmarket.co.kr/Item?goodsCode=555', 'gmarket', '555'],
  ['itempage3.auction.co.kr/DetailView.aspx?itemno=A123', 'auction', 'A123'],
  ['www.ssg.com/item/itemView.ssg?itemId=006', 'ssg', '006'],
  ['www.lotteon.com/p/product/LO77', 'lotteon', 'LO77'],
  ['www.e-himart.co.kr/app/goods/goodsDetail?goodsNo=0062582065', 'himart', '0062582065'],
  ['m.e-himart.co.kr/app/goods/goodsDetail?goodsNo=123', 'himart', '123'],
  ['www.compuzone.co.kr/product/product_detail.htm?ProductNo=1390955', 'compuzone', '1390955'],
  ['m.compuzone.co.kr/product/product_detail.htm?productno=76', 'compuzone', '76'],
  ['www.musinsa.com/products/888', 'musinsa', '888'],
  ['www.kurly.com/goods/999', 'kurly', '999'],
  ['www.oliveyoung.co.kr/store/goods/getGoodsDetail.do?goodsNo=A12', 'oliveyoung', 'A12'],
  ['prod.danawa.com/info/?pcode=333', 'danawa', '333'],
  ['compuzone.co.kr.example.org/?ProductNo=5', 'other', null]
] as const
it.each(examples)('%s 공유 글을 읽어요', (address, mall, productId) => {
  expect(parseLink('모니터\nhttps://' + address)).toMatchObject({
    mall,
    productId,
    title: '모니터',
    auto: ['himart', 'compuzone'].includes(mall)
  })
})
it('짧은 주소와 옵션을 보존하고 추적값을 지워요', () => {
  const short = 'https://link.coupang.com/a/Ab9?s=1'
  expect(parseLink(short)?.url).toBe(short)
  expect(parseLink('https://www.coupang.com/vp/products/123?src=ad&itemId=42')?.url).toBe(
    'https://www.coupang.com/vp/products/123?itemId=42'
  )
  expect(parseLink('(https://example.org/item?id=1&utm_source=share#section)')?.url).toBe(
    'https://example.org/item?id=1'
  )
  expect(parseLink('주소 없음')).toBeNull()
})
it('자동 확인기가 읽지 못하는 상품 번호는 직접 입력으로 남겨요', () => {
  expect(parseLink('https://www.e-himart.co.kr/app/goods/goodsDetail?goodsNo=abc')?.auto).toBe(false)
  expect(
    parseLink('https://www.compuzone.co.kr/product/product_detail.htm?ProductNo=1&ProductNo=2')?.auto
  ).toBe(false)
})
it('앞에 붙은 가게 이름표는 떼고 이름만 남겨요', () => {
  expect(parseLink('[쿠팡] 로지텍 MX Keys S https://link.coupang.com/a/abc123')?.title).toBe(
    '로지텍 MX Keys S'
  )
  expect(parseLink('로지텍 MX Keys S [블랙] https://link.coupang.com/a/abc123')?.title).toBe(
    '로지텍 MX Keys S [블랙]'
  )
})
