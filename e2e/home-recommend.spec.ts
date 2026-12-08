import { test, expect, type Page } from '@playwright/test'

/** 首页「今日推荐」模块：以 region 语义定位，避免与菜单页商品卡混淆。 */
function recommendRegion(page: Page) {
  return page.getByRole('region', { name: '今日推荐' })
}

/** 打开首页并等待推荐模块渲染完成。 */
async function openHome(page: Page) {
  await page.goto('/')
  await expect(recommendRegion(page)).toBeVisible()
}

/** 页面级横向溢出检查（REQ-002.3 / REQ-004.4）。 */
async function expectNoHorizontalOverflow(page: Page) {
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth)
}

test.describe('首页首屏推荐菜 - E2E 验收测试', () => {
  test('REQ-001: 首屏展示 3 道推荐菜及图片/菜名/价格/徽章', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await openHome(page)

    const region = recommendRegion(page)
    const cards = region.getByRole('button')
    await expect(cards).toHaveCount(3)

    // 选品顺序：人气 No.1 → 招牌 → 主厨推荐；可访问名称含菜名、价格与「进入点餐」语义
    await expect(cards.nth(0)).toHaveAccessibleName(/鎏金番茄鸳鸯锅 ¥68\.00 起 进入点餐/)
    await expect(cards.nth(1)).toHaveAccessibleName(/牛油麻辣锅 ¥59\.00 起 进入点餐/)
    await expect(cards.nth(2)).toHaveAccessibleName(/琥珀嫩牛肉 ¥42\.00 起 进入点餐/)

    await expect(region.getByRole('img')).toHaveCount(3)
    await expect(region.getByRole('img').first()).toHaveAttribute('alt', '鎏金番茄鸳鸯锅')
    await expect(region.getByText('人气 No.1')).toBeVisible()
    await expect(region.getByText('招牌')).toBeVisible()
    await expect(region.getByText('主厨推荐')).toBeVisible()
    await expect(region.getByText('¥68.00')).toBeVisible()
    await expect(region.getByText('¥59.00')).toBeVisible()
    await expect(region.getByText('¥42.00')).toBeVisible()
  })

  const viewports = [
    { width: 1440, height: 900 },
    { width: 1280, height: 800 },
    { width: 1024, height: 768 },
    { width: 390, height: 844 },
    { width: 375, height: 667 },
  ]

  for (const viewport of viewports) {
    test(`REQ-002.1: ${viewport.width}x${viewport.height} 首屏可见推荐模块且无横向滚动`, async ({ page }) => {
      await page.setViewportSize(viewport)
      await openHome(page)

      const box = await recommendRegion(page).boundingBox()
      expect(box).not.toBeNull()
      expect(box!.y).toBeGreaterThanOrEqual(-1)
      expect(box!.y + box!.height).toBeLessThanOrEqual(viewport.height + 1)
      expect(box!.x + box!.width).toBeLessThanOrEqual(viewport.width + 1)
      await expectNoHorizontalOverflow(page)
    })
  }

  test('REQ-002.3: 移动端推荐优先于特性标签与桌台绑定卡，卡片行可横向滑动', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 })
    await openHome(page)

    const region = recommendRegion(page)
    const regionBox = await region.boundingBox()
    const featureBox = await page.getByText('多人同步点餐').boundingBox()
    const tableBox = await page.getByRole('button', { name: /A08 · 大厅/ }).boundingBox()

    expect(regionBox).not.toBeNull()
    expect(featureBox).not.toBeNull()
    expect(tableBox).not.toBeNull()
    // 视觉顺序：推荐模块 → 特性标签 → 桌台绑定卡
    expect(regionBox!.width).toBeLessThanOrEqual(375)
    expect(regionBox!.y + regionBox!.height).toBeLessThanOrEqual(featureBox!.y + 1)
    expect(featureBox!.y).toBeLessThan(tableBox!.y)

    const scroller = region.locator('div.overflow-x-auto').first()
    const { overflowX, scrollWidth, clientWidth } = await scroller.evaluate((el) => ({
      overflowX: window.getComputedStyle(el).overflowX,
      scrollWidth: el.scrollWidth,
      clientWidth: el.clientWidth,
    }))
    expect(overflowX).toBe('auto')
    expect(scrollWidth).toBeGreaterThan(clientWidth)
    await expectNoHorizontalOverflow(page)
  })

  test('REQ-004.1: 桌面端两栏布局且既有桌台入口不受影响', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await openHome(page)

    const regionBox = await recommendRegion(page).boundingBox()
    const tableBox = await page.getByRole('button', { name: /A08 · 大厅/ }).boundingBox()
    expect(regionBox).not.toBeNull()
    expect(tableBox).not.toBeNull()
    // 推荐模块位于左栏，不与右栏桌台卡重叠
    expect(regionBox!.x + regionBox!.width).toBeLessThanOrEqual(tableBox!.x + 1)

    for (const code of ['A08', 'B12', 'C06', 'D03']) {
      await expect(page.getByRole('button', { name: new RegExp(`${code} ·`) })).toBeVisible()
    }

    await page.getByRole('button', { name: /A08 · 大厅/ }).click()
    await expect(page).toHaveURL(/#\/welcome$/)
  })

  // REQ-004.4：Spec 要求 320px–1920px 全区间无横向滚动，补充首屏五视口之外的宽度抽样。
  const widthSweep = [
    { width: 320, height: 568 },
    { width: 768, height: 1024 },
    { width: 1920, height: 1080 },
  ]

  for (const viewport of widthSweep) {
    test(`REQ-004.4: ${viewport.width}px 宽度下无页面横向滚动且推荐模块不越界`, async ({ page }) => {
      await page.setViewportSize(viewport)
      await openHome(page)

      await expectNoHorizontalOverflow(page)
      const box = await recommendRegion(page).boundingBox()
      expect(box).not.toBeNull()
      expect(box!.x).toBeGreaterThanOrEqual(-1)
      expect(box!.x + box!.width).toBeLessThanOrEqual(viewport.width + 1)
    })
  }

  test('REQ-004.3: 首页二维码提示与快速进入 A08 入口保持可用', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await openHome(page)

    await expect(page.getByText('已识别桌台二维码')).toBeVisible()
    await expect(page.getByText('请选择桌台，模拟扫码绑定')).toBeVisible()

    await page.getByRole('button', { name: /快速进入 A08 桌/ }).click()
    await expect(page).toHaveURL(/#\/welcome$/)
  })

  test('EDGE-001 (Spec 5.4): 图片加载失败时菜名/价格仍可读且卡片可点击', async ({ page }) => {
    // 阻断全部图片请求，模拟图片加载失败：容器保留、alt 生效、名称/价格/点击能力不受影响。
    await page.route('**/*.{jpg,jpeg,png}', (route) => route.abort())
    await page.setViewportSize({ width: 1280, height: 800 })
    await openHome(page)

    const region = recommendRegion(page)
    await expect(region.getByText('琥珀嫩牛肉')).toBeVisible()
    await expect(region.getByText('¥42.00')).toBeVisible()

    await region.getByRole('button', { name: /琥珀嫩牛肉/ }).click()
    await expect(page).toHaveURL(/#\/menu$/)
  })

  test('REQ-003.1: 未绑定桌台点击推荐菜进入点餐页且不写购物车', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await openHome(page)

    await page.getByRole('button', { name: /琥珀嫩牛肉/ }).click()
    await expect(page).toHaveURL(/#\/menu$/)
    await expect(page.getByRole('heading', { name: '琥珀嫩牛肉' })).toBeVisible()
    await expect(page.getByText('A08 · 大厅')).toBeVisible()
    await expect(page.getByRole('button', { name: '推荐', exact: true })).toHaveClass(/bg-chili-500/)
    await expect(page.getByText('这一锅，还差点心动')).toBeVisible()
  })

  test('REQ-003.2: 已绑定桌台时点击推荐菜保留原桌台', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: /B12 · 卡座/ }).click()
    await expect(page).toHaveURL(/#\/welcome$/)
    await page.goBack()
    await expect(page).toHaveURL(/#\/home$/)

    await page.getByRole('button', { name: /琥珀嫩牛肉/ }).click()
    await expect(page).toHaveURL(/#\/menu$/)
    await expect(page.getByText('B12 · 卡座')).toBeVisible()
  })

  test('REQ-003.4: 推荐卡支持键盘 Enter/Space 且焦点样式可见', async ({ page }) => {
    await openHome(page)

    const firstCard = recommendRegion(page).getByRole('button', { name: /鎏金番茄鸳鸯锅/ })
    await expect(firstCard).toHaveClass(/focus-visible:ring-2/)
    await firstCard.focus()
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(/#\/menu$/)

    await page.goto('/')
    const secondCard = recommendRegion(page).getByRole('button', { name: /牛油麻辣锅/ })
    await secondCard.focus()
    await page.keyboard.press('Space')
    await expect(page).toHaveURL(/#\/menu$/)
  })

  test('REQ-001.5: 英文界面下推荐模块文案与价格正确', async ({ page }) => {
    await page.addInitScript(() => {
      try {
        localStorage.setItem('i18nextLng', 'en')
      } catch {
        // localStorage 不可用时保持默认语言
      }
    })
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/')

    const region = page.getByRole('region', { name: "Today's Picks" })
    await expect(region).toBeVisible()
    await expect(region.getByText('Top Pick')).toBeVisible()
    await expect(region.getByText('Signature')).toBeVisible()
    await expect(region.getByText("Chef's Choice")).toBeVisible()
    await expect(region.getByText('¥68.00')).toBeVisible()
    await expect(region.getByRole('button').first()).toHaveAccessibleName(/Golden Tomato Dual-Flavor Pot ¥68\.00 from Start ordering/)
  })

  test('REQ-002.3: 老人模式下推荐卡文字可读不溢出且可点击', async ({ page }) => {
    await page.addInitScript(() => {
      try {
        localStorage.setItem('elderly-mode', 'true')
      } catch {
        // localStorage 不可用时保持常规模式
      }
    })
    await page.setViewportSize({ width: 375, height: 667 })
    await page.goto('/')
    await expect(page.locator('html')).toHaveClass(/elderly/)

    const region = recommendRegion(page)
    await expect(region).toBeVisible()
    const cards = region.getByRole('button')
    await expect(cards).toHaveCount(3)
    for (const card of await cards.all()) {
      await expect(card).toBeVisible()
      const fits = await card.evaluate((el) => el.scrollWidth <= el.clientWidth)
      expect(fits).toBe(true)
    }
    await expectNoHorizontalOverflow(page)

    await cards.first().click()
    await expect(page).toHaveURL(/#\/menu$/)
  })
})
