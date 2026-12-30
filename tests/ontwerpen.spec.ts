import { expect, test } from "./fixtures"
import { normaliseer, voegSamen } from "../src/lib/crm/klant"
import { VAKKEN, plekVan } from "../src/lib/crm/navigatie"
import { kadersVan, nieuwsteVan, ontwerpenVan, type Ontwerprij } from "../src/lib/crm/ontwerpen"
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
  const dag = (id: string, naam: string) => ({ id, naam, datum: "2026-12-10", ext: "jpg" as const })
  const c = normaliseer({ id: "c", naam: "Test Drie", ontwerpen: [dag("o3", "Versie 2: avond"), dag("o4", "Los"), dag("o5", "Versie 2: van boven")] })
  expect(kadersVan(ontwerpenVan([a, b, c])).map((k) => k.map((s) => s.map((o) => o.naam)))).toEqual([[["Vijver"]], [["Moodboard"]], [["Voortuin"]], [["Versie 2: avond", "Versie 2: van boven"], ["Los"]]])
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
    { name: `Plan ${merk}: beeld.png`, mimeType: "image/png", buffer: PNG },
    { name: `Plan ${merk}: blad.pdf`, mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4\n%%EOF") },
  ])
  await venster.getByRole("button", { name: "Opslaan" }).click()
  await expect(venster).toHaveCount(0)
  // Op Ontwerpen staat van elke klant alleen het nieuwste; de rest vind je bij de klant.
  const vak = (n: string) => page.locator(".kaders > li").filter({ hasText: n })
  await expect(vak(namen[0])).toHaveCount(1)
  await expect(vak(namen[0])).toContainText("1 beeld, 1 PDF")
  await vak(namen[0]).getByRole("link").click()
  await expect(page).toHaveURL(/tab=ontwerpen/)
  // Twee stukken van hetzelfde ontwerp liggen op één stapel; wat los is, staat er meteen.
  const regel = (t: string) => page.locator("section .media > li, .los1").filter({ hasText: t })
  const stapel = page.locator(".kaders > li")
  await expect(stapel).toHaveCount(1)
  await expect(stapel.locator("summary")).toContainText("1 beeld, 1 PDF")
  await expect(regel(`Plan ${merk}: blad`)).toBeVisible()
  await expect(stapel.locator("section").filter({ has: page.getByRole("heading", { name: "Beelden" }) }).locator("li")).toHaveCount(1)
  await expect(stapel.locator("section").filter({ has: page.getByRole("heading", { name: "PDF's" }) }).locator("li")).toContainText(`Plan ${merk}: blad`)
  const beeld = (await regel(`Plan ${merk}: beeld`).locator("img").getAttribute("src"))!
  expect((await page.request.get(beeld)).headers()["content-type"]).toBe("image/png")

  // Naar de andere klant, met een nieuwe naam.
  await regel(`Plan ${merk}: beeld`).getByRole("button", { name: /^Wijzig/ }).click()
  await venster.getByLabel("Naam").fill(`Achtertuin ${merk}`)
  await venster.getByLabel("Van welke klant?").selectOption({ label: namen[1] })
  await venster.getByRole("button", { name: "Opslaan" }).click()
  await expect(venster).toHaveCount(0)
  await expect(regel(`Achtertuin ${merk}`)).toHaveCount(0)
  await page.goto("/dashboard/ontwerpen")
  await vak(namen[1]).getByRole("link").click()
  await expect(page).toHaveURL(/tab=ontwerpen/)
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Ontwerpen")
  await expect(page.locator(".stapels > li")).toHaveCount(1)

  // Een link bij deze klant; alleen https.
  const link = (l: string) => page.request.post("/api/crm/ontwerp", { multipart: { klantId: /klanten\/([^?]+)/.exec(page.url())![1], link: l } })
  expect((await link("javascript:alert(1)")).status()).toBe(400)
  expect((await link("https://voorbeeld.nl/tuin")).status()).toBe(200)
  await page.reload()
  await expect(regel("voorbeeld.nl").getByRole("link")).toHaveAttribute("href", "https://voorbeeld.nl/tuin")

  await regel(`Achtertuin ${merk}`).getByRole("button", { name: /^Weg/ }).click()
  await venster.getByRole("button", { name: "Weggooien" }).click()
  await expect(regel(`Achtertuin ${merk}`)).toHaveCount(0)
  expect((await page.request.get(beeld)).status()).toBe(404)

  // Zonder inlog: niets te zien, niets te bewaren, geen uploadtoken.
  await page.goto("/dashboard/ontwerpen")
  await vak(namen[0]).getByRole("link").click()
  const pdf = (await regel(`Plan ${merk}: blad`).locator("a").first().getAttribute("href"))!
  const vreemd = await browser.newContext({ baseURL: "http://localhost:3210" })
  expect((await vreemd.request.get(pdf)).status()).toBe(401)
  expect((await vreemd.request.post("/api/crm/ontwerp", { multipart: { klantId: "x" } })).status()).toBe(401)
  expect((await request.post("/api/crm/ontwerp", { data: { type: "blob.generate-client-token", payload: { pathname: "crm/ontwerpen/x.pdf" } } })).status()).toBe(401)
  await vreemd.close()
})

test("het nieuwste ontwerp: de laatste dag, met alles wat erbij hoort", () => {
  const o = (naam: string, datum: string, soort = "Ontwerp") => ({ id: naam, naam, datum, href: "", klant: { id: "k", naam: "K" }, soort, beeld: true, vlak: "" }) as Ontwerprij
  const namen = (r: Ontwerprij[]) => nieuwsteVan(r).map((x) => x.naam)
  expect(namen([o("Sfeer", "2026-12-28", "Moodboard"), o("Versie 9: avond", "2026-12-24"), o("Versie 9: blad", "2026-12-24"), o("Versie 8: avond", "2026-12-24"), o("Schets 1", "2026-12-23")])).toEqual(["Versie 9: avond", "Versie 9: blad"])
  expect(namen([o("Voortuin", "2026-12-24"), o("Achtertuin", "2026-12-24"), o("Oud", "2026-12-01")])).toEqual(["Voortuin", "Achtertuin"])
  expect(namen([o("Sfeer", "2026-12-28", "Moodboard")])).toEqual(["Sfeer"])
  expect(nieuwsteVan([])).toEqual([])
})
