import { expect, test } from "./fixtures"

// Geen straat, huisnummer of postcode op de openbare site (eigenaar, 11 nov
// 2026: "haal openlijke adresgegevens van de website, ivm stalking"). Het
// adres zelf staat bewust niet in deze test: de repo is openbaar. We zoeken
// naar de vorm van een Nederlandse postcode en naar een straatadres in JSON-LD.
// Na de twee letters geen derde letter: "© 2026 GRØNN" in hoofdletters is geen postcode.
const POSTCODE = /\b\d{4} ?[A-Z]{2}(?!\p{L})/u
const PAGINAS = ["/", "/kennismaken", "/colofon", "/privacy", "/voorwaarden", "/herroeping", "/drukwerk/voorwaarden", "/drukwerk/herroeping", "/drukwerk/privacy"]

for (const pad of PAGINAS) {
  test(`${pad}: geen postcode of straatadres`, async ({ page }) => {
    await page.addInitScript(() => sessionStorage.setItem("gronn-intro", "1"))
    await page.goto(pad)
    expect(await page.locator("body").innerText()).not.toMatch(POSTCODE)
    const ld = await page.locator('script[type="application/ld+json"]').allTextContents()
    expect(ld.join("")).not.toMatch(/streetAddress|postalCode/)
  })
}

test("visitekaartje (vCard) zonder straat of postcode", async ({ request }) => {
  const vcf = await (await request.get("/contact.vcf")).text()
  expect(vcf).toMatch(/ADR;TYPE=WORK:;;;Stein;/)
  expect(vcf).not.toMatch(POSTCODE)
})

// Het deelbare visitekaartje (11 dec 2026): foto in de vCard, knop op de pagina, WhatsApp-voorbeeld.
test("visitekaartje: pagina met contactknop, vCard met foto", async ({ page, request }) => {
  const vcf = await (await request.get("/contact.vcf")).text()
  expect(vcf).toMatch(/\r\nPHOTO;ENCODING=b;TYPE=JPEG:\/9j\//)
  expect(vcf.split("\r\n").every((r) => r.length <= 75)).toBe(true)
  await page.goto("/visitekaartje")
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Nick Peters")
  await expect(page.getByRole("link", { name: "Zet in je contacten" })).toHaveAttribute("href", "/contact.vcf")
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", /contactfoto\.jpg$/)
  expect(await page.locator("body").innerText()).not.toMatch(POSTCODE)
})

// Nick, 21 dec 2026: de juridische papieren vrij te downloaden op /voorwaarden.
// De PDF's zelf zijn de versie zonder straatadres.
test("/voorwaarden: alle formulieren als PDF te downloaden", async ({ page, request }) => {
  await page.addInitScript(() => sessionStorage.setItem("gronn-intro", "1"))
  await page.goto("/voorwaarden")
  const links = page.getByRole("list", { name: "Downloaden" }).getByRole("link")
  await expect(links).toHaveCount(4)
  for (const href of await links.evaluateAll((as) => as.map((a) => a.getAttribute("href")))) {
    const res = await request.get(href!)
    expect(res.status()).toBe(200)
    expect(res.headers()["content-type"]).toContain("pdf")
  }
})
