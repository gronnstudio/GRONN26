import { expect, test, type Page } from "@playwright/test"

// De 3D-tuin draait hier zonder grafische kaart, dus de tijd wordt met de hand vooruitgezet.
test.use({ launchOptions: { ...(process.env.CI ? {} : { executablePath: process.env.PLAYWRIGHT_CHROMIUM || "/opt/pw-browsers/chromium" }), args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] } })
test.describe.configure({ timeout: 90_000 })

type Vrij = { aan: boolean; m: number; x: number; z: number; richting: number }
type Proef = { stil: boolean; vrij: Vrij; net: { kan: (x: number, z: number) => boolean }; loopStap: (dt: number) => void; loopNaar: (g: number[]) => void }
declare global { interface Window { proef: Proef } }

async function start(page: Page) {
  const fouten: string[] = []
  page.on("pageerror", (e) => fouten.push(e.message))
  await page.goto("/tuin3d/index.html")
  await page.waitForFunction(() => window.proef?.net, null, { timeout: 60_000 })
  await page.evaluate(() => { window.proef.stil = true })
  return fouten
}
const loop = (page: Page, s: number) => page.evaluate((s) => {
  const p = window.proef; let mis = 0
  for (let i = 0; i < s * 60; i++) { p.loopStap(1 / 60); if (!p.net.kan(p.vrij.x, p.vrij.z)) mis++ }
  return { x: p.vrij.x, z: p.vrij.z, m: p.vrij.m, richting: p.vrij.richting, mis }
}, s)

for (const [w, h] of [[1440, 810], [390, 844]]) {
  test(`elke plek in de 3D-tuin is te kiezen op ${w}px`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h })
    const fouten = await start(page)
    await page.click("#vrijknop")
    for (const naam of ["Plan", "Waterval", "Vijver", "Over mij", "Terras", "Bestrating", "Kennismaken"]) {
      await page.getByRole("button", { name: naam, exact: true }).click()
      const { mis } = await loop(page, 12)
      expect(mis, `${naam}: niet door water, muur of stenen`).toBeLessThanOrEqual(2)
      await expect(page.locator("#plekkaart")).toBeVisible()
      const vak = (await page.locator("#plekkaart").boundingBox())!, dock = (await page.locator("#dock").boundingBox())!
      expect(vak.x).toBeGreaterThanOrEqual(0); expect(vak.x + vak.width).toBeLessThanOrEqual(w); expect(vak.y + vak.height).toBeLessThanOrEqual(dock.y)
    }
    await expect(page.locator("#plekkaart a")).toHaveAttribute("href", "/kennismaken")
    await page.getByRole("button", { name: "Terras", exact: true }).click(); await loop(page, 12)
    await page.locator("#plekkaart button").click(); await expect(page.locator("dialog#groot")).toBeVisible(); await page.keyboard.press("Escape")
    await page.getByRole("button", { name: "Plan", exact: true }).click(); await loop(page, 12)
    await page.locator("#plekkaart button").click(); await expect(page.locator("dialog#lijst")).toBeVisible()
    expect(fouten).toEqual([])
  })
}

test("lopen met toetsen, slepen en stilstaan in de 3D-tuin", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 810 })
  const fouten = await start(page)
  await page.click("#vrijknop"); await page.evaluate(() => (document.activeElement as HTMLElement).blur())
  const a = await loop(page, 3), b = await loop(page, 2)
  expect(b, "zonder invoer beweegt er niets").toEqual(a)
  await page.keyboard.down("s"); const c = await loop(page, 0.5); await page.keyboard.up("s")
  expect(Math.hypot(c.x - b.x, c.z - b.z)).toBeGreaterThan(0.3)
  await page.mouse.move(700, 300); await page.mouse.down(); await page.mouse.move(900, 300, { steps: 5 }); await page.mouse.up()
  expect((await loop(page, 0.1)).richting).not.toBeCloseTo(c.richting, 1)
  await page.click("#vrijknop"); expect((await loop(page, 6)).m).toBe(0)
  await expect(page.locator("#dock")).toBeHidden()
  expect(fouten).toEqual([])
})
