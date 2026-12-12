import { expect, test } from '@playwright/test'

for (const [document, title] of [['privacy', 'Privacy Policy'], ['terms', 'Terms of Service']]) {
  test(`${document} and its legacy URLs open the English page`, async ({ page }) => {
    const path = `/${document}.html`
    for (const url of [path, `${path}#zh`, `${path}#en`, `/zh${path}`]) {
      await page.goto(url)
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(title)
      await expect(page.locator('html')).toHaveAttribute('lang', 'en')
      await expect(page.getByRole('link', { name: 'C2Tab home' })).toHaveAttribute('href', '/')
      await expect(page.getByRole('navigation', { name: 'Language' })).toHaveCount(0)
    }
  })
}

test('legal pages align with Settings', async ({ page }) => {
  for (const width of [320, 850, 1280]) {
    await page.setViewportSize({ width, height: 800 })
    await page.goto('/setting')
    const brand = page.locator('.brand-link img')
    const settingsLogo = await brand.boundingBox()
    const settingsHeader = await page.locator('.page-header').boundingBox()
    for (const path of ['/privacy.html', '/terms.html']) {
      await page.goto(path)
      expect(await brand.boundingBox()).toEqual(settingsLogo)
      expect(await page.locator('.page-header').boundingBox()).toEqual(settingsHeader)
    }
  }
})
