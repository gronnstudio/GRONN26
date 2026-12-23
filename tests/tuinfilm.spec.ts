import { expect, test, type Page } from "@playwright/test"

// Proef "één film, één tuin" (Nick, 23 dec 2026): de film loopt achter de hele pagina door, van een
// potlood op papier tot de tuin in de avond.
const PAD = "/proef/tuinfilm"
const klaar = (page: Page) => expect(page.locator(".tf-film canvas")).toHaveAttribute("data-klaar", "", { timeout: 25_000 })
const helder = (page: Page) => page.locator(".tf-film canvas").evaluate((c: HTMLCanvasElement) => {
  const k = document.createElement("canvas")
  k.width = 16; k.height = 9
  const x = k.getContext("2d")!
  x.drawImage(c, 0, 0, 16, 9)
  const d = x.getImageData(0, 0, 16, 9).data
  return d.reduce((s, v, i) => (i % 4 === 3 ? s : s + v), 0) / (d.length * 0.75)
})
const naar = (page: Page, keuze: string) => page.locator(keuze).evaluate((d) => { const r = d.getBoundingClientRect(); scrollTo(0, scrollY + r.top + r.height / 2 - innerHeight / 2) })

for (const breedte of [320, 390, 820, 1440])
  test(`film achter de hele pagina, niets steekt uit op ${breedte}px`, async ({ page }) => {
    await page.setViewportSize({ width: breedte, height: 800 })
    await page.goto(PAD)
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/)
    await klaar(page)
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
    // het begin is licht papier, het einde de tuin in de avond
    await expect.poll(() => helder(page)).toBeGreaterThan(170)
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight))
    await expect(page.getByRole("heading", { name: /Vertel wat je buiten wilt/ })).toBeInViewport()
    await expect.poll(() => helder(page), { timeout: 15_000 }).toBeLessThan(70)
    const film = await page.locator(".tf-film").boundingBox()
    expect(film!.y).toBe(0)
    expect(film!.height).toBeGreaterThanOrEqual(800)
  })

test("op de tafel vallen de plantkaartjes met hun naam, en ze gaan weer weg", async ({ page }) => {
  await page.goto(PAD)
  await klaar(page)
  await expect(page.locator(".tf-planten")).not.toHaveAttribute("data-ligt", "")
  await naar(page, ".tf-tafel")
  await expect(page.locator(".tf-planten")).toHaveAttribute("data-ligt", "", { timeout: 10_000 })
  await expect(page.getByText("Vingerhoedskruid")).toBeVisible()
  await naar(page, ".tf-slot")
  await expect(page.locator(".tf-planten")).not.toHaveAttribute("data-ligt", "")
})

test("lampen aan maakt het avond", async ({ page }) => {
  await page.goto(PAD)
  await klaar(page)
  const knop = page.getByRole("button", { name: "Doe de lampen aan" })
  await naar(page, "section:has(> .tf-tekst > .tf-knop)")
  await page.waitForTimeout(1500)
  const dag = await helder(page)
  await knop.click()
  await expect.poll(() => helder(page), { timeout: 15_000 }).toBeLessThan(dag * 0.8)
})

test("een eigen foto staat in een lijst in de tuin, opent groot en sluit weer", async ({ page }) => {
  await page.goto(PAD)
  await klaar(page)
  await naar(page, ".tf-eigen >> nth=0")
  await expect(page.locator(".tf-lijst").first()).toHaveAttribute("data-staat", "", { timeout: 10_000 })
  await page.locator(".tf-lijst").first().click()
  await expect(page.locator("dialog.ds")).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(page.locator("dialog.ds")).toBeHidden()
})

test("geluid staat uit tot de bezoeker het aanzet", async ({ page }) => {
  const gehaald: string[] = []
  page.on("request", (r) => { if (r.url().includes("/geluid/")) gehaald.push(r.url()) })
  await page.goto(PAD)
  await klaar(page)
  expect(gehaald).toEqual([])
  await page.getByRole("button", { name: "Geluid aan" }).click()
  await expect(page.getByRole("button", { name: "Geluid uit" })).toHaveAttribute("aria-pressed", "true")
  await expect.poll(() => gehaald.length).toBe(5)
})

test("minder beweging: stille beelden, geen canvas", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto(PAD)
  await expect(page.locator(".tf-film canvas")).toHaveCount(0)
  await page.getByRole("heading", { name: /^Vijvers/ }).scrollIntoViewIfNeeded()
  await expect(page.locator(".tf-film img")).not.toHaveAttribute("src", /\/000\.webp/)
})

test("elke tekst heeft een link of actie die bestaat", async ({ page, request }) => {
  await page.goto(PAD)
  const paden = await page.locator(".tf a[href^='/']").evaluateAll((a) => [...new Set(a.map((l) => new URL((l as HTMLAnchorElement).href).pathname))])
  for (const p of paden) expect((await request.get(p)).status(), p).toBe(200)
})

for (const [breedte, hoogte] of [[390, 844], [1440, 810]])
  test(`elke fotolijst staat heel in beeld op ${breedte}px`, async ({ page }) => {
    await page.setViewportSize({ width: breedte, height: hoogte })
    await page.goto(PAD)
    await klaar(page)
    for (const i of [0, 1, 2, 3]) {
      await page.locator(".tf-eigen").nth(i).evaluate((d) => { const r = d.getBoundingClientRect(); scrollTo(0, scrollY + r.top + r.height / 2 - innerHeight / 2) })
      const lijst = page.locator(".tf-lijst").nth(i)
      await expect(lijst).toHaveAttribute("data-staat", "", { timeout: 10_000 })
      await page.waitForTimeout(1200)
      const f = (await lijst.locator(".tf-foto").boundingBox())!
      expect(f.x).toBeGreaterThanOrEqual(0)
      expect(f.x + f.width).toBeLessThanOrEqual(breedte)
      expect(f.y).toBeGreaterThanOrEqual(0)
      expect(f.y + f.height).toBeLessThanOrEqual(hoogte)
    }
  })

test("zonder scrollen of muis staat het beeld stil", async ({ page }) => {
  await page.goto(PAD)
  await klaar(page)
  await naar(page, "section:has(#tf-tuinen)")
  await page.waitForTimeout(4000)
  const beeld = () => page.locator(".tf-film canvas").evaluate((c: HTMLCanvasElement) => c.toDataURL("image/jpeg", 0.5))
  const eerst = await beeld()
  await page.waitForTimeout(2500)
  expect(await beeld() === eerst).toBe(true)
})
