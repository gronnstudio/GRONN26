import { expect, test } from "@playwright/test"

// De openingsfilm (22 dec 2026): de tekst staat er aan het begin en op de tuin, en bij
// minder beweging laadt de film niet.
test("openingsfilm: kop, stille midden en slot", async ({ page }) => {
  await page.goto("/")
  const film = page.locator(".of")
  await expect(film).toHaveAttribute("data-fase", "begin")
  await expect(page.locator("#ls-titel")).toBeVisible()
  const naar = (deel: number) => page.evaluate((d) => {
    const r = document.querySelector(".of")!.getBoundingClientRect()
    scrollTo({ top: scrollY + r.top + (r.height - innerHeight * 1.8) * d, behavior: "instant" })
  }, deel)
  await naar(0.3)
  await expect(film).toHaveAttribute("data-fase", "midden")
  await expect(film.locator(".sz-over")).toBeHidden()
  await naar(0.6)
  await expect(film).toHaveAttribute("data-fase", "eind")
  await expect(film.locator(".sz-over")).toBeVisible()
  // het water stroomt door zonder te scrollen
  const beeld = () => page.evaluate(() => document.querySelector<HTMLCanvasElement>(".of canvas")!.toDataURL())
  await page.waitForLoadState("networkidle")
  const eerst = await beeld()
  await expect.poll(async () => (await beeld()) !== eerst).toBe(true)
  // daarna de vijver in, zonder tekst
  await naar(0.9)
  await expect(film).toHaveAttribute("data-fase", "midden")
  await expect(film.locator(".sz-over")).toBeHidden()
})

test("openingsfilm: minder beweging toont alleen de tuin", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  const beelden: string[] = []
  page.on("request", (r) => { if (/\/opening\/[dt]v?\d+/.test(r.url())) beelden.push(r.url()) })
  await page.goto("/")
  await expect(page.locator(".of-tuin")).toBeVisible()
  await expect(page.locator(".of canvas")).toBeHidden()
  await expect(page.locator(".of")).toHaveAttribute("data-fase", "eind")
  // hooguit het eerste beeld, dat al in de HTML staat
  expect(beelden.length).toBeLessThanOrEqual(1)
})
