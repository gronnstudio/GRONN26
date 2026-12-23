import { expect, test } from "@playwright/test"

// Proef "één film, één tuin" (Nick, 23 dec 2026): de film loopt achter de hele pagina door.
const PAD = "/proef/tuinfilm"

for (const breedte of [320, 390, 820, 1440])
  test(`film achter de hele pagina, niets steekt uit op ${breedte}px`, async ({ page }) => {
    await page.setViewportSize({ width: breedte, height: 800 })
    await page.goto(PAD)
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/)
    await expect(page.locator(".tf-film canvas")).toHaveAttribute("data-klaar", "", { timeout: 20_000 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
    const beeld = () => page.locator(".tf-film canvas").evaluate((c: HTMLCanvasElement) => {
      const k = document.createElement("canvas")
      k.width = 16; k.height = 9
      const x = k.getContext("2d")!
      x.drawImage(c, 0, 0, 16, 9)
      return [...x.getImageData(0, 0, 16, 9).data]
    })
    const begin = await beeld()
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight))
    await expect(page.getByRole("heading", { name: /Vertel wat je buiten wilt/ })).toBeInViewport()
    // het laatste beeld is de avondtuin: duidelijk iets anders dan de kale grond
    await expect.poll(async () => { const nu = await beeld(); return nu.reduce((s, v, i) => s + Math.abs(v - begin[i]), 0) / nu.length }, { timeout: 15_000 }).toBeGreaterThan(8)
    const film = await page.locator(".tf-film").boundingBox()
    expect(film!.y).toBe(0)
    expect(film!.height).toBeGreaterThanOrEqual(800)
  })

test("minder beweging: stille beelden, geen canvas", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto(PAD)
  await expect(page.locator(".tf-film canvas")).toHaveCount(0)
  await page.getByRole("heading", { name: /^Vijvers/ }).scrollIntoViewIfNeeded()
  await expect(page.locator(".tf-film img")).not.toHaveAttribute("src", /000\.webp/)
})

test("elke tekst heeft een link of actie die bestaat", async ({ page, request }) => {
  await page.goto(PAD)
  const paden = await page.locator(".tf a[href^='/']").evaluateAll((a) => [...new Set(a.map((l) => new URL((l as HTMLAnchorElement).href).pathname))])
  for (const p of paden) expect((await request.get(p)).status(), p).toBe(200)
})
