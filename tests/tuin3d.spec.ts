import { expect, test, type Page } from "@playwright/test"

// De 3D-tuin draait hier zonder grafische kaart, dus de tijd wordt met de hand vooruitgezet.
test.use({ launchOptions: { ...(process.env.CI ? {} : { executablePath: process.env.PLAYWRIGHT_CHROMIUM || "/opt/pw-browsers/chromium" }), args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] } })
test.describe.configure({ timeout: 90_000 })

type Vrij = { aan: boolean; m: number; x: number; z: number; richting: number }
type Proef = { stil: boolean; vrij: Vrij; net: { kan: (x: number, z: number) => boolean }; loopStap: (dt: number) => void; loopNaar: (g: number[]) => void; teken: (nu: number) => void
  beeld: { kar: { x: number; y: number; z: number; h: number }; keuze: Record<string, string>; hand: { k: number }; r: { render: () => void }; U: Record<"uGeen" | "uVal" | "uHout" | "uAvond", { value: number }>
    opPlant: (x: number, y: number) => { id: string; naam: string } | null; opScherm: (x: number, y: number, z: number) => { x: number; y: number; voor: boolean } } }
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
  await page.keyboard.down("w"); const c = await loop(page, 0.5); await page.keyboard.up("w")   // vooruit: achteruit staat hij bij de ingang al tegen de rand
  expect(Math.hypot(c.x - b.x, c.z - b.z)).toBeGreaterThan(0.3)
  await page.mouse.move(700, 300); await page.mouse.down(); await page.mouse.move(900, 300, { steps: 5 }); await page.mouse.up()
  expect((await loop(page, 0.1)).richting).not.toBeCloseTo(c.richting, 1)
  await page.click("#vrijknop"); expect((await loop(page, 6)).m).toBe(0)
  await expect(page.locator("#dock")).toBeHidden()
  expect(fouten).toEqual([])
})

for (const [w, h] of [[1440, 810], [390, 844]]) {
  test(`de kruiwagen rijdt voorop en is vast te pakken op ${w}px`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h })
    const fouten = await start(page)
    const bij = (u: number) => page.evaluate((u) => scrollTo(0, (document.documentElement.scrollHeight - innerHeight) * u / 20), u).then(() => verder(page)).then(() => page.evaluate(() => { const k = window.proef.beeld.kar; return { ...window.proef.beeld.opScherm(k.x, k.y + 0.45, k.z), kx: k.x, kz: k.z } }))
    for (const u of [4, 5, 6, 7, 8, 9, 10, 10.5, 14.3]) {
      const k = await bij(u)
      expect(k.voor && k.x > 0.05 && k.x < 0.95 && k.y > 0.1 && k.y < 0.95, `in beeld bij punt ${u}: ${k.x.toFixed(2)}, ${k.y.toFixed(2)}`).toBe(true)
    }
    const a = await bij(14.3); await verder(page)
    expect(await page.evaluate(() => { const k = window.proef.beeld.kar; return [k.x, k.z] }), "zonder scrollen staat hij stil").toEqual([a.kx, a.kz])
    await page.locator("#pak").click(); await loop(page, 4); await verder(page)
    await expect(page.locator("#dock")).toBeVisible()
    const b = await page.evaluate(() => { const k = window.proef.beeld.kar, s = window.proef.beeld.opScherm(k.x, k.y + 0.45, k.z); return { x: s.x * innerWidth, y: s.y * innerHeight } }), v = await loop(page, 0.1)
    await page.mouse.move(b.x, b.y); await page.mouse.down(); await page.mouse.move(b.x, b.y - 80, { steps: 3 })
    const c = await loop(page, 0.5); await page.mouse.up()
    expect(Math.hypot(c.x - v.x, c.z - v.z), "omhoog slepen is vooruit rijden").toBeGreaterThan(0.3); expect(c.mis).toBe(0)
    const d = await loop(page, 1), e = await loop(page, 1); expect(e, "loslaten is stilstaan").toEqual(d)
    expect(fouten).toEqual([])
  })
}

// een paar tellen verder in beeld: de tuin verandert geleidelijk
const verder = (page: Page) => page.evaluate(() => { const { r, U } = window.proef.beeld, render = r.render; r.render = () => {}; let t = performance.now() + 1e6; for (let i = 0; i < 40; i++) window.proef.teken((t += 100)); r.render = render; return { geen: U.uGeen.value, val: U.uVal.value, hout: U.uHout.value, avond: U.uAvond.value, hand: window.proef.beeld.hand.k } })

for (const [w, h] of [[1440, 810], [390, 844]]) {
  test(`stel je tuin samen, dag en avond en het water op ${w}px`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h })
    const fouten = await start(page)
    await page.click("#vrijknop"); await page.click("#kiesknop"); await loop(page, 4); await verder(page)
    const vak = (await page.locator("#kiezer").boundingBox())!
    expect(vak.x).toBeGreaterThanOrEqual(0); expect(vak.x + vak.width).toBeLessThanOrEqual(w); expect(vak.y).toBeGreaterThan(0); expect(vak.y + vak.height).toBeLessThanOrEqual(h)
    const water = await page.evaluate(() => window.proef.beeld.opScherm(0.6, -0.2, -0.4))
    await page.mouse.click(water.x * w, water.y * h)
    expect((await verder(page)).hand, "vissen komen kijken").toBeGreaterThan(0.9)
    await page.getByRole("radio", { name: "Stil water" }).check({ force: true }); expect(await verder(page)).toMatchObject({ val: 0, geen: 0 })
    await page.getByRole("radio", { name: "Geen vijver" }).check({ force: true }); await page.getByRole("radio", { name: "Hout" }).check({ force: true }); await page.getByRole("radio", { name: "Paars en roze" }).check({ force: true })
    expect(await verder(page)).toMatchObject({ geen: 1, hout: 1, avond: 0 })
    await expect(page.locator("#meenemen")).toHaveAttribute("href", "/kennismaken?dienst=aanleg&tuin=geen-hout-paars")
    await page.click("#lichtknop"); expect((await verder(page)).avond).toBe(1)
    await page.click("#lichtknop"); expect((await verder(page)).avond).toBe(0)
    await page.click("#kiesklaar"); await expect(page.locator("#kiezer")).toBeHidden()
    // verder scrollen toont weer de route zoals die bedoeld is
    await page.click("#vrijknop"); await loop(page, 6); expect(await verder(page)).toMatchObject({ geen: 0, val: 1, hout: 0 })
    expect(fouten).toEqual([])
  })
}

test("een plant aanklikken toont naam en foto", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 810 })
  const fouten = await start(page)
  await page.click("#vrijknop"); await loop(page, 4); await verder(page)
  const raak = await page.evaluate(() => {
    for (let y = 0.8; y > 0.35; y -= 0.05) for (let x = 0.2; x < 0.8; x += 0.05) {
      const o = window.proef.beeld.opPlant(x * 2 - 1, 1 - y * 2)
      if (o && document.elementFromPoint(x * innerWidth, y * innerHeight)?.id === "doek") return { x: x * innerWidth, y: y * innerHeight, naam: o.naam }
    }
    return null
  })
  expect(raak).not.toBeNull()
  await page.mouse.click(raak!.x, raak!.y)
  await expect(page.locator("#plantkaart b")).toHaveText(raak!.naam); await expect(page.locator("#plantkaart img")).toBeVisible()
  await page.keyboard.press("Escape"); await expect(page.locator("#plantkaart")).toBeHidden()
  expect(fouten).toEqual([])
})

test("de gekozen tuin staat klaar in het formulier", async ({ page }) => {
  await page.goto("/kennismaken?dienst=aanleg&tuin=geen-hout-paars")
  await expect(page.locator("textarea[name=bericht]")).toHaveValue(/geen vijver, een houten terras en paarse en roze beplanting/)
  await page.goto("/kennismaken?tuin=iets-anders-hier"); await expect(page.locator("textarea[name=bericht]")).toHaveValue("")
})
