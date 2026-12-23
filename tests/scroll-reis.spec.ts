import { expect, test } from "@playwright/test"

// De proefpagina's "scroll-reis" en "tuinvlucht" (Nick, 22 en 23 dec 2026): poort, zes hoofdstukken,
// balk en uitnodiging.
for (const PAD of ["/proef/scroll-reis", "/proef/tuinvlucht"]) test.describe(PAD, () => {
  test("de poort biedt geluid en stilte gelijkwaardig aan, en laat je daarna binnen", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.goto(PAD)
    const met = page.getByRole("button", { name: /Zet geluid aan/ }), zonder = page.getByRole("button", { name: "Zonder geluid" })
    const stijl = (e: Element) => { const s = getComputedStyle(e); return [s.backgroundColor, s.borderColor, s.color, s.fontSize].join() }
    expect(await met.evaluate(stijl)).toBe(await zonder.evaluate(stijl))
    await zonder.click()
    await expect(page.locator(".sr")).toHaveAttribute("data-poort", "open")
    await expect(page.getByRole("button", { name: "Geluid aan" })).toHaveAttribute("aria-pressed", "false")
  })

  test("zes hoofdstukken, een uitnodiging en geen index", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.goto(PAD)
    await page.getByRole("button", { name: "Zonder geluid" }).click()
    await expect(page.locator(".sr-hoofdstuk h2")).toHaveCount(6)
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/)
    await page.getByRole("navigation", { name: "Hoofdstukken" }).getByRole("button", { name: "07 Uitnodiging" }).click()
    await expect(page.getByRole("heading", { name: /Alles wat je net zag/ })).toBeInViewport()
    await expect(page.getByRole("link", { name: "Plan een gesprek" })).toHaveAttribute("href", "/kennismaken")
    await expect(page.getByRole("link", { name: "Stuur een WhatsApp" })).toHaveAttribute("href", /wa\.me/)
  })

  for (const breedte of [320, 390, 820, 1024, 1440])
    test(`geen zijwaarts scrollen en geen tekst over de werkfoto's op ${breedte}px`, async ({ page }) => {
      test.setTimeout(60_000)
      await page.setViewportSize({ width: breedte, height: breedte < 500 ? 780 : 820 })
      await page.goto(PAD)
      await page.getByRole("button", { name: "Zonder geluid" }).click()
      await expect(page.locator(".sr")).toHaveAttribute("data-poort", "open", { timeout: 40_000 })
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
      await page.evaluate(() => scrollTo(0, 7.3 * innerHeight))
      await expect(page.locator(".sr-foto").last()).toHaveCSS("opacity", "1", { timeout: 15_000 })
      const over = await page.evaluate(() => {
        const r = document.createRange()
        r.selectNodeContents(document.querySelector('[data-beeld="graven"] .sr-tekst')!)
        const tekst = [...r.getClientRects()].filter((t) => t.width > 0 && t.height < 90)
        return [...document.querySelectorAll(".sr-foto")].map((f) => f.getBoundingClientRect()).some((f) => tekst.some((t) => t.left < f.right && t.right > f.left && t.top < f.bottom && t.bottom > f.top))
      })
      expect(over).toBe(false)
    })
})
