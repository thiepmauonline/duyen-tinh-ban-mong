import { test, expect } from '@playwright/test'

for (const [width, height] of [
  [320, 568],
  [390, 844],
  [844, 390],
  [1366, 768],
]) {
  test('Thư viện và lượt chơi ngắn ' + width, async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    const click = (name: string) => page.getByRole('button', { name, exact: true }).click()
    await page.setViewportSize({ width, height })
    await page.goto('/')
    await page.waitForTimeout(800)
    await expect(page.locator('.cover-card')).toHaveCount(12)
    await page.screenshot({ path: 'test-results/library' + width + '.png' })
    expect(await page.locator('.library').evaluate((e) => e.scrollWidth - e.clientWidth)).toBe(0)
    await click('Bí mật')
    await expect(page.locator('.cover-card')).toHaveCount(2)
    await expect(page.locator('.covers')).toContainText('Chiếc áo chàm của ai?')
    await click('Tất cả')
    await page.locator('.cover-card').first().click()
    await click('Nữ')
    await expect(
      page.locator('form').filter({ has: page.getByPlaceholder('Tên của bạn') }),
    ).not.toContainText(/\d+ tuổi/)
    await page.getByPlaceholder('Tên của bạn').fill('Sương')
    await click('Vào truyện')
    const answers = page.locator('.answer')
    await expect(page.locator('.verse h2')).toContainText('Sương')
    await answers.nth(1).click()
    await answers.first().click()
    await expect(page.locator('.verse h2')).toContainText('gửi nhầm thư')
    await page.screenshot({ path: 'test-results/short' + width + '.png' })
    await page.reload()
    await click('Tiếp tục truyện')
    await expect(page.locator('.verse h2')).toContainText('gửi nhầm thư')
    await click('Nhật ký')
    await expect(page.locator('.memory')).toHaveCount(2)
    await click('Đóng')
    await click('Về thư viện')
    await click('Tùy duyên')
    await answers.first().click()
    await click('Về thư viện')
    await click('Đang chơi')
    await expect(page.locator('.cover-card')).toHaveCount(2)
    await page.locator('.cover-card').first().click()
    for (const i of [0, 0, 0, 0, 1, 3]) await answers.nth(i).click()
    await expect(page.locator('.verse h2')).toHaveText('Đi về phía nhau')
    await click('Chơi lại')
    for (let i = 0; i < 8; i++) await answers.first().click()
    await expect(page.locator('.verse')).toContainText('2/4 kết thúc')
    await page.reload()
    await click('Đã đọc')
    await expect(page.locator('.cover-card')).toHaveCount(1)
    await page.locator('.cover-card').first().click()
    await expect(page.locator('.verse')).toContainText('2/4 kết thúc')
    expect(errors).toEqual([])
  })
}

test('Tùy duyên cho người mới, chơi đủ bộ trên điện thoại và lưu độc lập', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  const click = (name: string) => page.getByRole('button', { name, exact: true }).click()
  await click('Tùy duyên')
  await page.getByPlaceholder('Tên của bạn').fill('Hà')
  await click('Vào truyện')
  const heading = page.locator('.reader-bar strong')
  const titles = new Set<string>()
  for (let i = 0; i < 12; i++) {
    titles.add(await heading.innerText())
    for (let j = 0; j < 8; j++) {
      const options = page.locator('.verse .answer')
      const count = await options.count()
      expect(count).toBeGreaterThanOrEqual(2)
      expect(count).toBeLessThanOrEqual(4)
      await options.nth((i + j) % count).click()
    }
    await expect(page.locator('.verse')).toContainText('1/4 kết thúc')
    if (i === 0) {
      await page.waitForTimeout(300)
      await expect(page.getByRole('button', { name: 'Nhật ký' })).toBeInViewport({ ratio: 1 })
      await page.screenshot({ path: 'test-results/short-ending.png' })
    }
    if (i < 11) await click('Truyện ngẫu nhiên')
  }
  expect(titles.size).toBe(12)
  await page.reload()
  await expect(page.locator('.catalog-top')).toContainText('12/48')
  await expect(page.locator('.splash')).toHaveCount(0)
  await page
    .locator('.cover-card')
    .nth(3)
    .evaluate((el) => el.scrollIntoView({ block: 'center' }))
  await page.waitForTimeout(250)
  await page.screenshot({ path: 'test-results/collection.png' })
  expect(await page.evaluate(() => localStorage.getItem('may.auto'))).toBeNull()
})

test('Yêu nhầm bạn thân đổi cảnh, nhớ nhánh sau tải lại và mở đúng kết thúc', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await page.goto('/')
  const click = (name: string) => page.getByRole('button', { name, exact: true }).click()
  await page.locator('.cover-card').filter({ hasText: 'Yêu nhầm bạn thân' }).click()
  await page.getByPlaceholder('Tên của bạn').fill('Mây')
  await click('Vào truyện')
  await click('Đề nghị đổi vai')
  await click('Tớ thích cậu thật đấy')
  await page.reload()
  await click('Tiếp tục truyện')
  await expect(page.locator('.verse h2')).toContainText('học may')
  await click('Nhật ký')
  await click('Chơi lại từ đầu')
  await click('Chơi lại')
  await click('Đóng vai thật nhập tâm')
  await expect(page.locator('.verse h2')).toContainText('ném pao')
  for (let i = 1; i < 8; i++) await page.locator('.answer').first().click()
  await expect(page.locator('.verse')).toContainText('Kết thúc 4 / 4')
  await expect(page.locator('.verse h2')).toHaveText('Hết tập rồi')
  await click('Chơi lại')
  await click('Hỏi sao dùng tên mình')
  await expect(page.locator('.verse h2')).toContainText('Điện thoại')
})

for (const [route, lead, other, id] of [
  ['Nam', 'Sua', 'Mai', 2],
  ['Nữ', 'A Tủa', 'A Dế', 6],
] as const) {
  test('Hiện đúng người nói khi nhắc tên người khác · ' + route, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 })
    await page.goto('/')
    const click = (name: string) => page.getByRole('button', { name, exact: true }).click()
    await page.locator('.cover-card').filter({ hasText: 'Yêu nhầm bạn thân' }).click()
    await click(route)
    await page.getByPlaceholder('Tên của bạn').fill('Mây')
    await click('Vào truyện')
    const check = async (name: string, face: number) => {
      const sprite = page.locator('.portrait-space img')
      await expect(sprite).toHaveAttribute('alt', name)
      await expect(sprite).toHaveAttribute('src', '/s' + face + '.webp')
      await expect(sprite).toBeInViewport()
      await expect(page.locator('.verse > .voice')).toHaveText(name)
      await expect(page.locator('.verse > .voice img')).toHaveAttribute('src', '/p' + face + '.webp')
    }
    await check(lead, id)
    await click('Hỏi sao dùng tên mình')
    await check(other, id + 1)
    await expect(page.locator('.echo .voice')).toHaveText(lead)
    await page.screenshot({ path: 'test-results/speaker-' + id + '.png' })
    await page.reload()
    await click('Tiếp tục truyện')
    await check(other, id + 1)
    await page.locator('.answer').first().click()
    await check(lead, id)
    await expect(page.locator('.verse h2')).toContainText(other)
    await click('Về thư viện')
    await page.locator('.cover-card').filter({ hasText: 'Hai người cùng thương' }).click()
    await expect(page.locator('.portrait-space img')).toHaveCount(0)
    await expect(page.locator('.verse > .voice')).toHaveText('Mây · Bạn')
  })
}
