import { expect, test } from "./fixtures"
import { normaliseer, voegSamen } from "../src/lib/crm/klant"
import { VAKKEN, plekVan } from "../src/lib/crm/navigatie"
import { ontwerpenVan, stapelsVan } from "../src/lib/crm/ontwerpen"
import { KOEKJE, maakKoekje } from "../src/lib/eigenaar"

// Ontwerpen hangen aan een klant, moodboards horen er vanzelf bij, en alleen de eigenaar ziet ze.

process.env.AUTH_SECRET = "alleen-voor-tests"
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64")

test("ontwerpen: nieuwste eerst, een moodboard één keer, en bij samenvoegen gaat er niets verloren", () => {
  const bord = "Bekijken: https://gronn.studio/api/moodboard?id=11111111-1111-4111-8111-111111111111"
  const g = (id: string) => ({ id, datum: "2026-12-20T10:00:00Z", wie: "Formulier" as const, soort: "Klant" as const, tekst: bord })
  const a = normaliseer({ id: "a", naam: "Test Een", activiteit: [g("1"), g("2")], ontwerpen: [{ id: "o1", naam: "Voortuin", datum: "2026-12-10", ext: "pdf" }] })
  const b = normaliseer({ id: "b", naam: "Test Twee", ontwerpen: [{ id: "o2", naam: "Vijver", datum: "2026-12-28", link: "https://voorbeeld.nl/" }] })
  expect(ontwerpenVan([a, b]).map((o) => [o.naam, o.klant.naam, o.vlak])).toEqual([["Vijver", "Test Twee", "Link"], ["Moodboard", "Test Een", "Moodboard"], ["Voortuin", "Test Een", "PDF"]])
  const zelfdeDag = normaliseer({ id: "c", naam: "Test Drie", ontwerpen: [{ id: "o3", naam: "Een", datum: "2026-12-10", ext: "jpg" }, { id: "o4", naam: "Twee", datum: "2026-12-10", ext: "jpg" }] })
  expect(stapelsVan(ontwerpenVan([a, b, zelfdeDag])).map((s) => s.map((o) => o.naam))).toEqual([["Vijver"], ["Moodboard"], ["Voortuin"], ["Een", "Twee"]])
  expect(voegSamen(a, b).ontwerpen.map((o) => o.id)).toEqual(["o2", "o1"])
})

test("zijbalk: agenda, geld en ontwerpen zijn een eigen vak, de rest is nog te vinden", () => {
  expect(VAKKEN.map((v) => v.naam)).toEqual(["Overzicht", "Pipeline", "Aanvragen", "Ontwerpen", "Offertes", "Projecten", "Agenda", "Geld", "Onderhoud", "Studio", "Instellingen"])
  expect(plekVan("/dashboard/log")?.vak.naam).toBe("Overzicht")
  expect(plekVan("/dashboard/doorlichtingen")?.vak.naam).toBe("Aanvragen")
  expect(plekVan("/dashboard/facturen")?.vak.naam).toBe("Geld")
})

test("ontwerp erbij, zien, naar een andere klant en weg; zonder inlog dicht", async ({ page, request, browser }) => {
  await page.context().addCookies([{ name: KOEKJE, value: await maakKoekje("hello@gronn.studio"), url: "http://localhost:3210" }])
  const merk = Date.now()
  const namen = [`Ontwerp Aap ${merk}`, `Tekening Noot ${merk}`]
  for (const naam of namen) {
    await page.goto("/dashboard/klanten?nieuw=1")
    await page.getByLabel("Naam", { exact: true }).fill(naam)
    await page.getByRole("button", { name: "Opslaan" }).click()
    await expect(page).toHaveURL(/\/dashboard\/klanten\/[0-9a-f-]{36}/)
  }

  await page.goto("/dashboard/ontwerpen")
  await page.getByRole("button", { name: "Ontwerp erbij" }).click()
  const venster = page.getByRole("dialog")
  await venster.getByLabel("Van welke klant?").selectOption({ label: namen[0] })
  await venster.getByRole("button", { name: "Opslaan" }).click()
  await expect(venster.getByRole("alert")).toHaveText("Kies een bestand of plak een link.")
  await venster.getByLabel("Tekening, beeld of PDF").setInputFiles([
    { name: `plan-${merk}.png`, mimeType: "image/png", buffer: PNG },
    { name: `blad-${merk}.pdf`, mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4\n%%EOF") },
  ])
  await venster.getByRole("button", { name: "Opslaan" }).click()
  await expect(venster).toHaveCount(0)
  // Twee stukken van dezelfde dag liggen op één stapel; los staat elk in een eigen kader.
  const regel = (t: string) => page.locator(".media > li, .stapels > li.media").filter({ hasText: t })
  const stapel = page.locator(".stapels > li").filter({ hasText: namen[0] })
  await expect(stapel.locator("summary")).toContainText("1 beeld, 1 PDF")
  await expect(regel(`blad-${merk}`)).toBeHidden()
  await stapel.locator("summary").click()
  await expect(regel(`blad-${merk}`)).toBeVisible()
  const beeld = (await regel(`plan-${merk}`).locator("img").getAttribute("src"))!
  expect((await page.request.get(beeld)).headers()["content-type"]).toBe("image/png")

  // Naar de andere klant, met een nieuwe naam.
  await regel(`plan-${merk}`).getByRole("button", { name: /^Wijzig/ }).click()
  await venster.getByLabel("Naam").fill(`Achtertuin ${merk}`)
  await venster.getByLabel("Van welke klant?").selectOption({ label: namen[1] })
  await venster.getByRole("button", { name: "Opslaan" }).click()
  await regel(`Achtertuin ${merk}`).getByRole("link", { name: namen[1], exact: true }).click()
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Ontwerpen")
  await expect(page.locator(".stapels > li")).toHaveCount(1)

  // Een link bij deze klant; alleen https.
  const link = (l: string) => page.request.post("/api/crm/ontwerp", { multipart: { klantId: /klanten\/([^?]+)/.exec(page.url())![1], link: l } })
  expect((await link("javascript:alert(1)")).status()).toBe(400)
  expect((await link("https://voorbeeld.nl/tuin")).status()).toBe(200)
  await page.reload()
  await page.locator(".stapels summary").click()
  await expect(regel("voorbeeld.nl").getByRole("link")).toHaveAttribute("href", "https://voorbeeld.nl/tuin")

  await regel(`Achtertuin ${merk}`).getByRole("button", { name: /^Weg/ }).click()
  await venster.getByRole("button", { name: "Weggooien" }).click()
  await expect(regel(`Achtertuin ${merk}`)).toHaveCount(0)
  expect((await page.request.get(beeld)).status()).toBe(404)

  // Zonder inlog: niets te zien, niets te bewaren, geen uploadtoken.
  await page.goto("/dashboard/ontwerpen")
  const pdf = (await regel(`blad-${merk}`).locator("a").first().getAttribute("href"))!
  const vreemd = await browser.newContext({ baseURL: "http://localhost:3210" })
  expect((await vreemd.request.get(pdf)).status()).toBe(401)
  expect((await vreemd.request.post("/api/crm/ontwerp", { multipart: { klantId: "x" } })).status()).toBe(401)
  expect((await request.post("/api/crm/ontwerp", { data: { type: "blob.generate-client-token", payload: { pathname: "crm/ontwerpen/x.pdf" } } })).status()).toBe(401)
  await vreemd.close()
})
