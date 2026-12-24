import { test, expect } from '@playwright/test'
for (const [width, height] of [
  [320, 568],
  [844, 390],
  [1366, 768],
  [360, 800],
  [390, 844],
  [430, 932],
  [768, 1024],
  [1440, 900],
])
  test('Bản Mây ' + width, async ({ page }) => {
    let errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.url())
    })
    await page.clock.install()
    await page.setViewportSize({ width, height })
    await page.goto('/')
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    const click = async (name: string) => button(name).click()
    await page.waitForTimeout(900)
    await page.screenshot({ path: 'test-results/menu' + width + '.png' })
    await click('Cài đặt')
    await click('Giảm chuyển động ○')
    await click('Đóng')
    await expect(page.locator('.resume-label')).toHaveCount(0)
    await click('Bắt đầu câu chuyện')
    await click('Tạo nhân vật')
    await click(width === 390 ? 'Nữ' : 'Nam')
    const input = page.getByPlaceholder('Tên của bạn')
    const warning = page.getByRole('alert')
    await page.waitForTimeout(350)
    await page.screenshot({ path: `test-results/create-${width}.png` })
    expect(
      await page.locator('aside').evaluate((e) => e.scrollWidth - e.clientWidth),
    ).toBeLessThanOrEqual(1)
    await expect(warning).toHaveText('Vui lòng nhập tên nhân vật để tiếp tục.')
    await expect(button('Tiếp tục')).toBeDisabled()
    await input.fill('   ')
    await expect(warning).toBeVisible()
    await expect(button('Tiếp tục')).toBeDisabled()
    await input.fill('Mây')
    await expect(warning).toHaveCount(0)
    await expect(button('Tiếp tục')).toBeEnabled()
    await click('Tiếp tục')
    await expect(page.locator('.opening')).toHaveCount(4)
    await expect(button('Tùy duyên')).toBeVisible()
    await page.screenshot({ path: 'test-results/opening-' + width + '.png' })
    if (width === 320) {
      await click('Sửa nhân vật')
      await expect(input).toHaveValue('Mây')
      await page.locator('summary').click()
      await expect(page.locator('select')).toHaveCount(2)
      await click('Tiếp tục')
    }
    await page
      .locator('.opening')
      .nth(width === 320 ? 3 : width === 360 ? 1 : width % 4)
      .click()
    const talk = page.locator('.talk')
    await expect(talk).toBeVisible()
    await page.screenshot({ path: 'test-results/story' + width + '.png' })
    if (width === 390) {
      // A simulated address bar can obscure the page without firing a resize.
      await page.evaluate(() => {
        const bar = document.createElement('div')
        bar.id = 'browser-bar'
        bar.style.cssText =
          'position:fixed;bottom:0;inset-inline:0;height:104px;background:#222;z-index:99'
        document.body.append(bar)
      })
      const dialog = await page.locator('.dialog').boundingBox()
      expect(dialog!.y + dialog!.height).toBeLessThanOrEqual(height - 104)
      for (const action of ['Nhật ký', 'Tự động', 'Tiếp theo']) {
        await button(action).click({ trial: true })
      }
      await page.screenshot({ path: 'test-results/mobile-toolbar.png' })
      await page.locator('#browser-bar').evaluate((bar) => bar.remove())
      // Simulate browser controls reducing the visible area while CSS height stays fixed.
      for (const visibleHeight of [700, height]) {
        await page.evaluate((value) => {
          const viewport = window.visualViewport!
          Object.defineProperty(viewport, 'height', { configurable: true, value })
          viewport.dispatchEvent(new Event('resize'))
        }, visibleHeight)
        if (visibleHeight === 700) {
          const box = await page.locator('.dialog').boundingBox()
          expect(box!.y + box!.height).toBeCloseTo(visibleHeight - 12, 0)
        }
        const footer = await page.locator('footer').boundingBox()
        expect(footer!.y + footer!.height).toBeLessThanOrEqual(visibleHeight - 12)
        expect(await page.locator('main').evaluate((el) => el.clientHeight)).toBe(visibleHeight)
      }
      await page.evaluate(() => Reflect.deleteProperty(window.visualViewport!, 'height'))
    }
    const readNext = async () => {
      await page.clock.fastForward(200)
      const button = page.locator('.dialog>button:enabled,.interlude,.finish .gold').first()
      await button.waitFor()
      const kind = await button.evaluate((node) =>
        node.classList.contains('interlude')
          ? 'chapter'
          : node.closest('.finish')
            ? 'end'
            : node.classList.contains('talk')
              ? 'read'
              : 'choose',
      )
      if (kind === 'chapter' && width === 390) {
        await page.clock.fastForward(1100)
      } else if (kind !== 'end') await button.evaluate((b) => (b as HTMLButtonElement).click())
      return kind
    }
    for (let i = 0; i < 2; i++) expect(await readNext()).toBe('read')
    await expect(page.locator('.dialog > button')).toHaveCount(4)
    await expect(button('Tiếp theo')).toBeDisabled()
    await expect(button('Tự động')).toBeDisabled()
    expect(await readNext()).toBe('choose')
    for (let i = 0; i < 2; i++) expect(await readNext()).toBe('read')
    expect(await readNext()).toBe('choose')
    await expect(talk).toContainText('nhóm lửa')
    await click('Điện thoại')
    await click('Danh bạ')
    await click('Đóng')
    await click('Quan hệ')
    await expect(page.getByRole('button', { name: /^My / }).first()).toBeVisible()
    await click('Đóng')
    await page.reload()
    await expect(page.locator('.resume-label')).toContainText('Mây · Chương 1')
    await click('Chơi mới')
    await expect(page.getByRole('dialog')).not.toContainText('lưu')
    await click('Tạo nhân vật')
    await input.fill('An')
    await click('Tiếp tục')
    await click('Đóng')
    await page.reload()
    await click('Tiếp tục Mây · Chương 1')
    await expect(talk).toContainText('nhóm lửa')
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    for (let i = 0; i < 25 && !(await page.locator('.stage img').count()); i++) await readNext()
    const sprite = page.locator('.stage img').last()
    await expect(sprite).toBeVisible()
    await sprite.evaluate((img: HTMLImageElement) => img.decode())
    const rect = await sprite.boundingBox()
    expect(rect?.height).toBeGreaterThan(70)
    await page.screenshot({ path: 'test-results/scene-' + width + '.png' })
    if (width === 360 || width === 390) {
      let chapters = 0
      for (let j = 0; j < 800; j++) {
        const kind = await readNext()
        if (kind === 'end') break
        if (kind === 'chapter') {
          chapters++
          if (chapters === 1) {
            await expect(talk).toContainText('Sáng mồng Một')
            await click('Nhật ký')
            await page.getByLabel('Đọc lại chương').selectOption('0')
            await expect(page.locator('.journal')).toContainText('Con về ăn với bố mẹ')
            await click('Toàn văn')
            await expect(page.locator('.journal')).toContainText('cánh đào')
            await click('Đóng')
            await click('Điện thoại')
            await page.locator('section button').first().click()
            await click('Ừ, mình sẽ ra.')
            await click('Đóng')
          }
        }
      }
      expect(chapters).toBe(15)
      await expect(page.locator('.finish')).toContainText('/ 30')
      await page.reload()
      await click('Tiếp tục Mây · Đã hoàn thành')
      await click('Chơi lượt mới')
      await click('Tạo nhân vật')
      await page.getByPlaceholder('Tên của bạn').fill('Xuân')
      await click('Tiếp tục')
      await click('Tùy duyên')
      await expect(talk).toContainText('Bản Mây')
      await page.reload()
      await expect(page.locator('.resume-label')).toContainText('Xuân · Chương 1')
    }
    expect(errors).toEqual([])
  })

test('Chạm hiện cả câu, chọn một lần và khôi phục ô lưu', async ({ page }) => {
  await page.goto('/')
  const click = async (name: string) => page.getByRole('button', { name, exact: true }).click()
  await click('Bắt đầu câu chuyện')
  await click('Tạo nhân vật')
  await page.getByPlaceholder('Tên của bạn').fill('Dũng')
  await click('Tiếp tục')
  await page.locator('.opening').first().click()
  const talk = page.locator('.talk')
  await click('Tiếp theo')
  await page.waitForTimeout(350)
  await expect(talk).toContainText('cánh đào')
  for (let i = 0; i < 2; i++) {
    await click('Tiếp theo')
    await page.waitForTimeout(190)
    if (i !== 1) await talk.click()
  }
  await click('Để con tự nói tối nay')
  await page.waitForTimeout(190)
  await talk.click()
  for (let i = 0; i < 2; i++) {
    await talk.click()
    await page.waitForTimeout(190)
    if (i !== 1) await talk.click()
  }
  await page.getByRole('button', { name: /Con muốn đi vòng/ }).click()
  await expect(talk).toBeVisible()
  await click('Tạm dừng')
  await click('Cài đặt')
  await click('Sao lưu và khôi phục')
  await page.getByRole('button', { name: 'Lưu', exact: true }).first().click()
  await click('Đóng')
  await page.waitForTimeout(200)
  await talk.click()
  await talk.click()
  await expect(talk).toContainText('Dưới chân cầu')
  await click('Tạm dừng')
  await click('Cài đặt')
  await click('Sao lưu và khôi phục')
  await page.getByRole('button', { name: 'Tải', exact: true }).first().click()
  await expect(talk).toContainText('Mẹ im mấy giây')
})
