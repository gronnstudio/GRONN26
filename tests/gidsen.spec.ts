import { expect, test } from "@playwright/test"
import { PDFDocument } from "pdf-lib"
import { GIDSEN } from "../src/lib/data/gidsen"
import { gidsenAan, stempel } from "../src/lib/stempel"

// Digitale gidsen in de shop (eigenaar, 31 dec 2026). Kopen via Mollie, downloaden
// alleen met de privélink van een betaalde bestelling, elk exemplaar met naam.

test("/tuinen/gidsen: alle gidsen en de bundel, de keuze uit de shop staat aan", async ({ page }) => {
  await page.goto("/tuinen/gidsen?g=voedselbos")
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Digitale gidsen")
  await expect(page.getByRole("radio")).toHaveCount(GIDSEN.length + 1)
  await expect(page.getByRole("radio", { name: /Voedselbos in je achtertuin/ })).toBeChecked()
  await expect(page.getByRole("checkbox", { name: /herroepingsrecht/ })).toBeVisible()
})

test("/api/gids: zonder geldige bestelling geen PDF", async ({ request }) => {
  for (const pad of ["/api/gids", "/api/gids?b=x&g=voedselbos", `/api/gids?b=${crypto.randomUUID()}&g=voedselbos`, `/api/gids?b=${crypto.randomUUID()}&g=geheim`]) {
    const r = await request.get(pad)
    expect(r.status(), pad).toBe(404)
    expect(r.headers()["content-type"]).not.toContain("pdf")
  }
})

test("de stempel zet de koper op elke pagina", async () => {
  test.skip(!gidsenAan(), "zonder GIDSEN_SLEUTEL zijn de gidsen niet te openen")
  const pdf = await PDFDocument.load(await stempel(GIDSEN[0], { naam: "Test Koper", email: "test@voorbeeld.nl", bestelling: "abcdef12-0000-0000-0000-000000000000" }))
  expect(pdf.getPageCount()).toBe(GIDSEN[0].paginas)
  expect(pdf.getSubject()).toBe("Persoonlijk exemplaar voor Test Koper")
})

test("/shop: de gidsen staan erin met een link naar de kassa", async ({ page }) => {
  await page.goto("/g27/shop.html")
  const blok = page.locator("#gidsen")
  await expect(blok.getByRole("link", { name: /Kopen/ })).toHaveCount(GIDSEN.length + 1)
  await expect(blok.getByRole("link", { name: /Kopen Alle acht gidsen/ })).toHaveAttribute("href", "/tuinen/gidsen?g=bundel")
})

test("de mail na betalen linkt naar de downloadpagina en ontsmet de naam", async () => {
  const { gidsMail } = await import("../src/lib/bevestiging")
  const m = gidsMail({ id: "abc", datum: "", gidsen: ["voedselbos"], bundel: false, bedrag: 3, naam: '<b>Jan</b> de Vries', email: "jan@voorbeeld.nl", status: "betaald" })
  expect(m.onderwerp).toBe("Je gids Voedselbos in je achtertuin staat klaar")
  expect(m.tekst).toContain("https://gronn.studio/tuinen/gidsen/klaar?b=abc")
  expect(m.html).not.toContain("<b>Jan")
})
