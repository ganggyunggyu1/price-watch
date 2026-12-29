import { chromium, type Page } from 'playwright-core'
import axe from 'axe-core'
import assert from 'node:assert/strict'
import { fixture } from './fixture'

// 크롬 자리를 따로 정하려면 CHROME_PATH 에 적는다. 없으면 설치된 크롬을 쓴다.
const executablePath = process.env.CHROME_PATH
const browser = await chromium.launch({ ...(executablePath ? { executablePath } : { channel: 'chrome' }), headless: true })
const check = async (page: Page) => {
  await page.addScriptTag({ content: axe.source })
  const result = await page.evaluate(async () => {
    const { violations, incomplete } = await (window as typeof window & { axe: typeof axe }).axe.run({
      runOnly: ['color-contrast']
    })
    return {
      overflow: document.documentElement.scrollWidth - innerWidth,
      errors: violations.concat(incomplete).flatMap((v) => v.nodes.map((n) => n.target))
    }
  })
  assert.deepEqual(result, { overflow: 0, errors: [] })
}
try {
  for (const days of [0, 5, 90]) {
    const { baseURL, close } = await fixture(days)
    const page = await browser.newPage({ baseURL, viewport: { width: 375, height: 812 }, hasTouch: true })
    page.setDefaultTimeout(4000)
    const shot = async (name: string) => {
      await check(page)
      await page.screenshot({ path: 'shots/' + name + '-' + days + '.png' })
    }
    try {
      await page.goto('/')
      await page.waitForFunction(async () => !!(await navigator.serviceWorker.getRegistration())?.active)
      await page.getByText(/소니/).waitFor()
      if (days) assert.match(await page.locator('article').first().innerText(), /LG/)
      if (days === 5) await page.getByText('목표까지 24,000원').waitFor()
      await shot('list')
      await page.getByText(/소니/).click()
      await page.reload()
      await page.getByText('목표가 고치기').waitFor()
      if (days === 5) await page.getByText('기록 5일째', { exact: true }).waitFor()
      await shot('item')
      if (days) {
        await page.locator('svg[role=img]').tap()
        await page
          .locator('section')
          .getByText(/· .*원/)
          .waitFor()
        await page.getByText('1개월', { exact: true }).click()
      }
      await page.goto('/add')
      if (days) {
        await page
          .getByLabel('상품 주소')
          .fill('https://www.compuzone.co.kr/product/product_detail.htm?ProductNo=123')
        await page.getByText('주소 확인').click()
        await page.getByText('상품 번호 123').waitFor()
      }
      if (days === 90) await page.getByLabel('묶을 물건').selectOption('1')
      await shot('add')
      if (!days) {
        await page.getByLabel('상품 주소').fill('https://example.org/new')
        await page.getByText('주소 확인').click()
        await page.getByLabel('물건 이름').fill('헤드폰')
        await page.getByLabel('지금 가격').fill('85000')
        await page.getByLabel('목표가').fill('90000')
        await page.getByRole('button', { name: '담기', exact: true }).click()
        await page.getByText('헤드폰').click()
        await page.getByText('85,000원', { exact: true }).first().waitFor()
        await check(page)
        await page.getByText('목표가 고치기').click()
        await page.getByLabel('목표가').fill('81000')
        await page.getByText('저장').click()
        await page.getByText('목표까지 4,000원').waitFor()
        await page.getByText('다시 받기').click()
        await page.getByText('다시 켰어요').waitFor()
        await page.goto('/perks')
        await page.locator('[name=discount]').fill('5000')
        await page.getByText('혜택 추가').click()
        await page.getByText(/카드 · 5,000원/).waitFor()
        await check(page)
      }
      console.log(days, 'days OK')
    } finally {
      await page.close()
      close()
    }
  }
} finally {
  await browser.close()
}
