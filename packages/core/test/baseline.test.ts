import { expect, it } from 'vitest'
import { baseline, DAY, dayStart, type Observation } from '../src'
const START = Date.UTC(2026, 11, 20, 15)
const point = (hour: number, price: number): Observation => ({
  at: START + hour * 3600000,
  price,
  shipping: 100,
  payment: 0,
  inStock: true,
  source: 'api'
})
it('한국 자정에 날짜를 바꾸고 같은 날 여러 번 유지된 시간을 더해요', () => {
  expect(dayStart(START - 1)).toBe(START - DAY)
  expect(dayStart(START)).toBe(START)
  const history = [
    point(-91 * 24, 1),
    point(0, 900),
    point(7, 500),
    point(17, 900),
    point(24, 1100),
    point(50, 10)
  ]
  expect(baseline(history, START + 2 * DAY)).toEqual({ days: 2, median: 1100, low: 600, high: 1200 })
})
it('자정부터 첫 확인까지 이어진 전날 가격도 유지 시간에 넣어요', () => {
  expect(baseline([point(22, 900), point(38, 1500)], START + 2 * DAY).median).toBe(1000)
})
