import { expect, test } from "@playwright/test"

// De voorpagina als 3D-reis (22 dec 2026): scrollen brengt je langs alle hoofdstukken,
// het water beweegt ook zonder scrollen, en bij minder beweging is er geen camera.
const KOPPEN = ["Natuurlijke tuinen", "meegroeit", "Vijvers & water", "Werk mét de natuur", "Tuinen & renovatie", "Ontwerp & advies", "Kennismaken"]

test("reis: elk hoofdstuk komt in beeld, een voor een", async ({ page }) => {
  test.slow() // de 3D wordt in de test door de processor getekend
  await page.setViewportSize({ width: 480, height: 640 })
  await page.goto("/")
  await expect(page.locator(".rs[data-klaar]")).toBeVisible({ timeout: 20_000 })
  const zichtbaar = page.locator(".rs-deel:not([data-weg])")
  for (const [i, plek] of [0, 2.4, 4.1, 5.7, 7.3, 9, 11.3].entries()) {
    await page.evaluate((p) => {
      // het vel en de voet liggen aan het eind over de avondtuin en tellen niet mee als scrollweg
      const hoog = (s: string) => document.querySelector(s)!.getBoundingClientRect().height
      const weg = document.querySelector(".rs")!.clientHeight - hoog(".nr") - hoog(".ls-voet")
      scrollTo({ top: (p * weg) / 12.3, behavior: "instant" })
    }, plek)
    await expect(zichtbaar).toHaveCount(1, { timeout: 15_000 })
    await expect(zichtbaar).toContainText(KOPPEN[i], { timeout: 15_000 })
  }
})

test("reis: met het toetsenbord kom je bij een link verderop, en die komt in beeld", async ({ page }) => {
  test.slow()
  await page.setViewportSize({ width: 480, height: 640 })
  await page.goto("/")
  await expect(page.locator(".rs[data-klaar]")).toBeVisible({ timeout: 20_000 })
  const link = page.getByRole("link", { name: "Bekijk tuinen" })
  await link.focus()
  await expect(page.locator(".rs-deel:not([data-weg])")).toContainText("Tuinen & renovatie", { timeout: 15_000 })
})

test("reis: afspelen loopt vanzelf en stopt als je zelf scrolt; een rondje brengt je naar het hoofdstuk", async ({ page }) => {
  test.slow()
  await page.setViewportSize({ width: 480, height: 640 })
  await page.goto("/")
  await expect(page.locator(".rs[data-klaar]")).toBeVisible({ timeout: 20_000 })
  await page.getByRole("button", { name: "Speel de reis af" }).click()
  await expect.poll(() => page.evaluate(() => scrollY), { timeout: 15_000 }).toBeGreaterThan(80)
  const pauze = page.getByRole("button", { name: "Pauze" })
  await expect(pauze).toBeVisible()
  await page.mouse.wheel(0, 20)
  await expect(pauze).toHaveCount(0)
  const rondje = page.getByRole("navigation", { name: "Hoofdstukken" }).getByRole("button", { name: "Tuinen & renovatie" })
  await rondje.click()
  await expect(page.locator(".rs-deel:not([data-weg])")).toContainText("Tuinen & renovatie", { timeout: 20_000 })
  await expect(rondje).toHaveAttribute("aria-current", "true")
})

test("reis: de avondtuin loopt door achter de voet", async ({ page }) => {
  test.slow()
  await page.setViewportSize({ width: 480, height: 640 })
  await page.goto("/")
  await expect(page.locator(".rs[data-klaar]")).toBeVisible({ timeout: 20_000 })
  await expect.poll(() => page.evaluate(() => {
    const reis = document.querySelector(".rs")!.getBoundingClientRect(), voet = document.querySelector(".ls-voet")!.getBoundingClientRect()
    return Math.round(Math.abs(reis.bottom - voet.bottom))
  })).toBeLessThanOrEqual(1)
  await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }))
  await expect(page.locator(".rs-doek")).toBeInViewport({ ratio: 0.99 })
  await expect(page.locator(".rs-deel:not([data-weg])")).toHaveCount(0, { timeout: 15_000 })
})

test("reis: minder beweging toont stille beelden onder elkaar", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/")
  await expect(page.locator(".rs-deel")).toHaveCount(KOPPEN.length)
  await expect(page.locator(".rs[data-aan]")).toHaveCount(0)
  await expect(page.locator(".rs-doek")).toBeHidden()
  await page.getByRole("heading", { name: "Ontwerp & advies" }).scrollIntoViewIfNeeded()
  await expect(page.getByRole("heading", { name: "Ontwerp & advies" })).toBeVisible()
})

test("na de reis: de projectstrook sleep je met de muis zonder door te klikken, een klik opent het project", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 700 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/")
  const strook = page.locator(".nr-strook")
  await strook.scrollIntoViewIfNeeded()
  await strook.evaluate((el) => el.scrollIntoView({ block: "center" }))
  const vak = (await strook.boundingBox())!
  const y = vak.y + 200
  await page.mouse.move(700, y)
  await page.mouse.down()
  await page.mouse.move(100, y, { steps: 8 })
  await page.mouse.up()
  await expect.poll(() => strook.evaluate((el) => el.scrollLeft)).toBeGreaterThan(300)
  await expect(page).toHaveURL(/\/$/)
  await strook.getByRole("link", { name: "Terras Geulle" }).click()
  await expect(page).toHaveURL(/terras-geulle/)
})

test("na de reis: het grote beeld wisselt mee met de dienst", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/")
  const lijst = page.locator(".nr-diensten")
  for (const [naam, beeld] of [["Tuinen & renovatie", "b14"], ["Zelf aan de slag", "b13"]]) {
    await lijst.getByRole("link", { name: naam }).focus()
    await expect(lijst.locator(".nr-plak img[data-nu]")).toHaveAttribute("src", new RegExp(beeld))
  }
})
