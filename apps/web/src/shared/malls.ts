export const MALLS: Record<string, string> = {
  coupang: '쿠팡',
  naver: '네이버',
  '11st': '11번가',
  gmarket: 'G마켓',
  auction: '옥션',
  ssg: 'SSG',
  lotteon: '롯데온',
  himart: '하이마트',
  compuzone: '컴퓨존',
  musinsa: '무신사',
  kurly: '컬리',
  oliveyoung: '올리브영',
  danawa: '다나와'
}
export const mallName = (key: string) => MALLS[key] ?? key
