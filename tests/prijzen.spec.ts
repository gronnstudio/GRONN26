import { expect, test } from "@playwright/test"

// Eén prijspagina (eigenaar, 11 dec 2026: "Bouw 1 prijspagina en haal prijzen
// van andere pagina's af"). Dienstprijzen staan alleen op /prijzen; de shop
// houdt de prijzen van wat je daar bestelt.
const ZONDER_PRIJS = ["/", "/vijvers", "/vijvers/aanleggen", "/vijvers/renoveren-en-onderhoud", "/vijvers/waterval-en-beekloop", "/tuinen", "/faq", "/werk"]

for (const pad of ZONDER_PRIJS) {
  test(`${pad}: geen bedragen in beeld`, async ({ page }) => {
    await page.goto(pad)
    const tekst = await page.locator("main").innerText()
    expect(tekst).not.toMatch(/€\s?\d/)
  })
}

test("/prijzen: vijvers en tuinen met hun prijs, inclusief btw", async ({ page }) => {
  await page.goto("/prijzen")
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Wat het kost.")
  for (const kop of ["Vijvers", "Tuinen"]) await expect(page.getByRole("heading", { level: 2, name: kop, exact: true })).toBeVisible()
  const onderhoud = page.locator("#maintenance-subscription")
  await expect(onderhoud.locator("summary")).toContainText("€ 45")
  await expect(page.locator("#water-systems summary")).toContainText("€ 2.500")
})
