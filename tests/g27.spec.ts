import { expect, test } from "@playwright/test"

// De nieuwe site (docs/deployment/g27.md). Draait alleen met de schakelaar aan:
// G27_AAN=1 npm run build && G27_AAN=1 npx playwright test g27
test.skip(process.env.G27_AAN !== "1", "G27 staat uit")

test("nieuwe pagina's op de gewone adressen, met titel en canoniek adres, vindbaar voor Google", async ({ request }) => {
  for (const pad of ["/", "/werk", "/werk/vijverrenovatie", "/over", "/prijzen", "/journaal/vijver-bevroren", "/shop/inheemse", "/vijvers/aanleggen", "/kennismaken", "/voorwaarden"]) {
    const r = await request.get(pad)
    const t = await r.text()
    expect(r.status(), pad).toBe(200)
    expect(t, pad).toContain("/g27/basis.css")
    expect(t, pad).toContain(`<link rel="canonical" href="https://gronn.studio${pad === "/" ? "" : pad}">`)
    expect(t, pad).not.toContain("noindex")
  }
})

test("dashboard, kassa en cadeaubon blijven zoals ze zijn", async ({ request }) => {
  expect((await request.get("/dashboard", { maxRedirects: 0 })).status()).toBe(307)
  for (const pad of ["/tuinen/borderpakketten/bestellen?pakket=inheemse", "/tuinen/cadeaubon", "/moodboard", "/visitekaartje"]) {
    const r = await request.get(pad)
    expect(r.status(), pad).toBe(200)
    expect(await r.text(), pad).not.toContain("/g27/basis.css")
  }
})

test("oude adressen komen goed terecht", async ({ request }) => {
  for (const [van, naar] of [["/vijvers", "/vijvers/aanleggen"], ["/tuinen/borderpakketten", "/shop"], ["/nl/contact", "/kennismaken"], ["/services", "/prijzen"]])
    expect(new URL((await request.get(van)).url()).pathname, van).toBe(naar)
})

test("formulier: mail, kopie naar het dashboard en de bedankpagina", async ({ page }) => {
  let kopie: { naam: string } | undefined
  await page.route("**formsubmit.co/**", (r) => r.fulfill({ json: { success: "true" } }))
  await page.route("**/api/aanvraag", (r) => { kopie = r.request().postDataJSON(); return r.fulfill({ json: { ok: true } }) })
  await page.goto("/kennismaken")
  await page.fill("#naam", "Test")
  await page.fill("#email", "test@voorbeeld.nl")
  await page.fill("#bericht", "Proef")
  await page.locator('[name="budget"]').first().check({ force: true })
  await page.getByRole("button", { name: "Verstuur" }).click()
  await page.waitForURL("**/kennismaken/bedankt")
  expect(kopie?.naam).toBe("Test")
})
