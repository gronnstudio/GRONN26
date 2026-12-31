import { expect, test } from "./fixtures"
import { KOEKJE, maakKoekje } from "../src/lib/eigenaar"
import { schoon } from "../src/lib/crm/samenwerking"

// Samenwerkingen: Claude zet de pagina klaar, Nick vinkt af (Nick, 31 dec 2026). Verzonnen partner.
process.env.AUTH_SECRET = "alleen-voor-tests"
const sleutel = { authorization: "Bearer alleen-voor-tests-alleen-voor-tests" }

test("samenwerking: vinkjes en eigen punten blijven staan als Claude bijwerkt", async ({ page, request }) => {
  const id = `proef-${Date.now()}`
  const inhoud = {
    id,
    naam: `Smederij ${id}`,
    stand: "Nog niets getekend.",
    punten: [{ id: "a", groep: "Voor het tekenen", naam: "Polis opvragen", wie: "Nick" }, { id: "b", groep: "Voor het tekenen", naam: "Prijs vragen" }],
    bestanden: [{ titel: "Map", href: "https://example.com/map" }, { titel: "Fout", href: "javascript:alert(1)" }],
    berichten: [{ titel: "Bedankje", tekst: "Hoi, bedankt." }],
  }
  const zet = (data: object, headers: Record<string, string> = sleutel) => request.post("/api/crm/claude/samenwerking", { data, headers })
  expect((await zet(inhoud, { authorization: "Bearer fout" })).status()).toBe(401)
  expect((await zet({ naam: "Zonder id" })).status()).toBe(400)
  expect(await (await zet(inhoud)).json()).toMatchObject({ punten: 2, bestanden: 1 })

  await page.context().addCookies([{ name: KOEKJE, value: await maakKoekje("hello@gronn.studio"), url: "http://localhost:3210" }])
  await page.goto(`/dashboard/samenwerkingen?met=${id}`)
  await page.getByRole("checkbox", { name: "Polis opvragen" }).click()
  await expect(page.getByRole("checkbox", { name: "Polis opvragen" })).toBeChecked()
  await page.getByRole("button", { name: "Punt erbij" }).click()
  await page.getByLabel("Wat moet er gebeuren?").fill("Samen koffie drinken")
  await page.getByRole("button", { name: "Opslaan" }).click()
  await expect(page.getByRole("checkbox", { name: "Samen koffie drinken" })).toBeVisible()

  await zet({ ...inhoud, stand: "Bijna getekend." })
  await page.reload()
  await expect(page.getByText("Bijna getekend.")).toBeVisible()
  await expect(page.getByRole("checkbox", { name: "Polis opvragen" })).toBeChecked()
  await expect(page.getByRole("checkbox", { name: "Samen koffie drinken" })).toBeVisible()
  await expect(page.getByText("1 van de 3 punten geregeld")).toBeVisible()
})

test("samenwerking: geen geldig id of naam is niets", () => {
  expect(schoon(null)).toBeNull()
  expect(schoon({ id: "../weg", naam: "X" })).toBeNull()
})
