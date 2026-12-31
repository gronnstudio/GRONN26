import { readFileSync } from "node:fs"
import { expect, test } from "@playwright/test"

// Loopt altijd mee, ook zonder G27_AAN: op 28 dec 2026 vielen de titels voor Google weg zonder dat een test het zag.
test("Google: elke pagina heeft een titel en omschrijving, Home ook de bedrijfsgegevens", () => {
  const lees = (naam: string) => readFileSync(`public/g27/${naam}.html`, "utf8")
  for (const naam of ["index", "werk", "prijzen", "over", "shop", "vijvers/aanleggen", "journaal/vijver-bevroren", "en/index", "en/werk", "de/index", "de/werk"]) {
    const t = lees(naam)
    expect(t.match(/<title>(.*?)<\/title>/)?.[1], naam).toMatch(/.+ · GRØNN Studio$/)
    expect(t.match(/<meta name="description" content="(.*?)"/)?.[1]?.length ?? 0, naam).toBeGreaterThan(50)
  }
  expect(lees("index")).toContain("<title>Hovenier in Stein")
  expect(lees("index")).toContain('"@type":"ProfessionalService"')
})

test("oude adressen van diensten gaan naar de prijzen", async ({ request }) => {
  for (const van of ["/diensten", "/nl/diensten", "/diensten/vijvers"]) {
    const r = await request.get(van, { maxRedirects: 0 })
    expect(r.status(), van).toBe(308)
    expect(r.headers()["location"], van).toMatch(/\/prijzen$/)
  }
})

test("voorpagina op de computer: de film laadt pas als je gaat scrollen", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  let film = 0
  page.on("request", (r) => { if (r.url().includes("/film/")) film++ })
  await page.goto("/g27/index.html", { waitUntil: "networkidle" })
  expect(film).toBe(0)
  await page.mouse.move(640, 400)
  await page.mouse.wheel(0, 400)
  await expect.poll(() => film).toBeGreaterThan(5)
})
