import type { Locator } from "@playwright/test"
import { expect, test, type Page } from "./fixtures"
import { KOEKJE, maakKoekje } from "../src/lib/eigenaar"

// Het CRM van begin tot calculatie, tegen de echte build: een aanvraag komt
// binnen, wordt een klant, krijgt een tuin met opname en foto, en een
// calculatie met twee versies. Plus de deur: zonder inlog kom je nergens.
// De server draait met CRM_LOKAAL=1 (playwright.config.ts), dus alles staat in
// .crm-data/ en niet in Blob.

process.env.AUTH_SECRET = "alleen-voor-tests"

// Na elkaar in één worker: één test zet een voorstel rechtstreeks in
// .crm-data/dashboard/klanten.json, en alleen dit bestand wijzigt klanten.
// Zo kan geen andere test tussen lezen en schrijven door.
test.describe.configure({ mode: "default" })

/** Een onderwerp van de opname (een categorie, Zones en maten, Nog open). */
const tab = (page: Page, naam: RegExp) => page.getByRole("navigation", { name: "Onderwerpen" }).getByRole("button", { name: naam })

async function log(page: Page) {
  await page.context().addCookies([{ name: KOEKJE, value: await maakKoekje("hello@gronn.studio"), url: "http://localhost:3210" }])
}

/** Naar een tabblad van de klant die nu openstaat. */
const naarTab = async (page: Page, tab: string) => {
  await page.waitForURL(/\/dashboard\/klanten\/[^/?]+(\?.*)?$/)
  await page.goto(`${page.url().split("?")[0]}${tab === "overzicht" ? "" : `?tab=${tab}`}`)
}

/** Zet een tuin bij de klant die nu openstaat en begint de opname. */
const tuinErbij = async (page: Page, naam: string) => {
  await naarTab(page, "tuinen")
  await page.getByRole("button", { name: "Tuin erbij" }).click()
  await page.getByLabel("Naam", { exact: true }).fill(naam)
  await page.getByRole("button", { name: "Begin de opname" }).click()
  await expect(page).toHaveURL(/\/tuin\//)
}

/** Of de opname bewaard is, rechts boven de vragen. */
const stand = (page: Page) => page.locator(".opnamekop").getByRole("status")

test("zonder inlog: dashboard dicht, API's weigeren", async ({ request }) => {
  const r = await request.get("/dashboard/klanten", { maxRedirects: 0 })
  expect(r.status()).toBe(307)
  expect(r.headers().location).toContain("/api/inloggen")
  expect((await request.post("/api/assistent", { data: { vraag: "Wie zijn mijn klanten?" } })).status()).toBe(401)
  expect((await request.get("/api/crm/foto?id=00000000-0000-0000-0000-000000000000")).status()).toBe(401)
  expect((await request.post("/api/crm/foto", { multipart: { klant: "a", tuin: "b" } })).status()).toBe(401)
  expect((await request.post("/api/crm/analyse", { data: { klant: "a", tuin: "b", fotos: [] } })).status()).toBe(401)
  expect((await request.get("/dashboard/catalogus/export", { maxRedirects: 0 })).status()).not.toBe(200)
  expect((await request.post("/api/crm/inkoop", { multipart: { leverancier: "x", datum: "2026-11-05", bedrag: "1" } })).status()).toBe(401)
  expect((await request.get("/api/crm/inkoop?id=00000000-0000-0000-0000-000000000000")).status()).toBe(401)
})

test("inkoop: factuur met PDF erbij, staat bij te betalen, afvinken haalt hem weg", async ({ page }) => {
  await log(page)
  // Een ingevuld maar onleesbaar btw-bedrag valt niet stil terug op het tarief.
  expect((await page.request.post("/api/crm/inkoop", { multipart: { leverancier: "x", datum: "2026-11-05", bedrag: "121", metbtw: "1", btwbedrag: "21,0x" } })).status()).toBe(400)
  await page.goto("/dashboard/inkoop")
  const nummer = `T-${Date.now()}`
  await page.getByRole("button", { name: "Inkoop erbij" }).click()
  await page.getByLabel("Leverancier").fill("Bomat testleverancier")
  await page.getByText("Factuurnummer en btw").click()
  await page.getByLabel("Factuurnummer", { exact: true }).fill(nummer)
  await page.getByLabel("Bedrag in euro", { exact: true }).fill("121,00")
  await page.getByLabel(/Factuur als PDF/).setInputFiles({ name: "factuur.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4\n%test\n") })
  await page.getByRole("button", { name: "Opslaan" }).click()
  const rij = page.getByRole("row").filter({ hasText: nummer })
  await expect(rij).toBeVisible()
  await expect(rij).toContainText("€ 100,00") // 121 incl. → 100 excl. btw
  const href = await rij.getByText("Factuur bekijken").getAttribute("href")
  const r = await page.request.get(href!)
  expect(r.status()).toBe(200)
  expect(r.headers()["content-type"]).toBe("application/pdf")
  await rij.getByRole("button", { name: /^Betaald/ }).click()
  await expect(page.getByRole("row").filter({ hasText: nummer })).toHaveCount(0)
  await page.goto("/dashboard/inkoop?tab=alle")
  await rij.getByText("Meer", { exact: false }).first().click()
  await rij.getByRole("button", { name: "Weghalen" }).click()
  await expect(page.getByRole("row").filter({ hasText: nummer })).toHaveCount(0)
})

test("van aanvraag tot calculatie", async ({ page, request }) => {
  test.setTimeout(90_000)
  const naam = `Test Klant ${Date.now()}`
  const telefoon = `06 ${String(Date.now()).slice(-8)}`

  // 1. Aanvraag via het formulier, twee keer verstuurd: telt één keer.
  for (let i = 0; i < 2; i++) {
    const r = await request.post("/api/aanvraag", { data: { naam, contact: telefoon, wat: "Nieuwe oprit in klinkers, 55 m²" } })
    expect(r.ok()).toBeTruthy()
  }
  await log(page)
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.goto("/dashboard/aanvragen")
  const kaart = page.locator("li", { hasText: naam })
  await expect(kaart).toHaveCount(1)

  // 2. Aanvraag wordt klant.
  await kaart.getByRole("button", { name: "Maak klant" }).click()
  await expect(page.locator("h1")).toHaveText(naam)
  const klantUrl = page.url()
  await naarTab(page, "gegevens")
  await expect(page.locator('input[name="telefoon"]')).toHaveValue(telefoon)
  await expect(page.locator('input[name="opvolgen"]')).not.toHaveValue("")

  // Nog een keer omzetten (dezelfde persoon belt opnieuw): geen tweede kaart.
  const opnieuw = await request.post("/api/aanvraag", { data: { naam, contact: telefoon, wat: "Nog een vraag" } })
  expect(opnieuw.ok()).toBeTruthy()
  await page.goto("/dashboard/aanvragen")
  await page.locator("li", { hasText: "Nog een vraag" }).getByRole("button", { name: "Maak klant" }).click()
  await expect(page).toHaveURL(klantUrl.split("?")[0])

  // 3. Fase en lead bewaren; de tijdlijn houdt het bij.
  await naarTab(page, "gegevens")
  await page.locator('select[name="fase"]').selectOption("Opname")
  await page.locator('input[name="kans"]').fill("60")
  await page.getByRole("button", { name: "Opslaan", exact: true }).click()
  await expect(page.getByText("Opgeslagen", { exact: true })).toBeVisible() // pas weg als het bewaard is
  await naarTab(page, "overzicht")
  await expect(page.getByText("Aanvraag naar Opname")).toBeVisible()
  await expect(page.getByText(/Nog een vraag/)).toBeVisible()

  // 4. Tuin met opname en een foto.
  await tuinErbij(page, "Oprit")
  await expect(page.locator("h1")).toHaveText("Oprit")
  // De intake bewaart zichzelf: werkzaamheden, maten, ja/nee, aandachtspunt, notitie.
  const bewaard = stand(page)
  await expect(tab(page, /^Bestrating/)).toHaveCount(0)
  await page.getByRole("button", { name: "Bestrating", exact: true }).click()
  await expect(tab(page, /^Bestrating/)).toBeVisible()
  await tab(page, /^Bestaande situatie/).click()
  await page.getByLabel(/^Oppervlak totaal/).fill("55")
  await page.getByLabel(/^Grondsoort/).selectOption("Onbekend")
  const grond = page.locator("#v-grond")
  await grond.getByRole("button", { name: "Let op" }).click()
  await grond.getByRole("button", { name: "Notitie", exact: true }).click()
  await grond.getByLabel("Notitie bij Grondsoort").fill("Proefgat maken bij de schuur")
  await tab(page, /^Bereikbaarheid/).click()
  await page.getByLabel(/^Toegang/).selectOption("Minigraver past (≥ 1 m)")
  await page.getByRole("group", { name: /minigraver naar de werkplek/ }).getByRole("button", { name: "Ja" }).click()
  await expect(bewaard).toHaveText("Bewaard")

  // Zonder bereik blijft het in de browser staan en gaat het mee zodra er weer verbinding is.
  await tab(page, /^Bestaande situatie/).click()
  await page.context().setOffline(true)
  await page.getByLabel(/^Oppervlak totaal/).fill("56")
  await expect(bewaard).toContainText("Nog niet bewaard")
  await page.context().setOffline(false)
  await expect(bewaard).toHaveText("Bewaard", { timeout: 20_000 })

  await page.reload()
  await tab(page, /^Bestaande situatie/).click()
  await expect(page.getByLabel(/^Oppervlak totaal/)).toHaveValue("56")
  await expect(page.locator("#v-grond").getByRole("button", { name: "Staat op let op" })).toBeVisible()
  await expect(page.locator("#v-grond").getByLabel("Notitie bij Grondsoort")).toHaveValue("Proefgat maken bij de schuur")
  await expect(page.getByRole("button", { name: "Bestrating", exact: true })).toHaveAttribute("aria-pressed", "true")
  await expect(page.getByText("56 m²").first()).toBeVisible()

  // Nog open: wat op let op staat bovenaan. "Wat nog open is" toont alleen wat open is.
  await tab(page, /^Nog open/).click()
  await expect(page.locator(".openpunt").first()).toContainText("Grondsoort")
  await page.getByRole("button", { name: "Wat nog open is", exact: true }).click()
  await tab(page, /^Bestaande situatie/).click()
  await expect(page.locator("#v-grond")).toBeVisible()
  await expect(page.locator("#v-oppervlak")).toHaveCount(0)
  await page.getByRole("button", { name: "Snel", exact: true }).click()
  await expect(page.locator("#v-grond")).toHaveCount(0)
  // Een open punt dat Snel niet toont, schakelt naar Alles en opent die vraag.
  await tab(page, /^Nog open/).click()
  await page.locator(".openpunt").filter({ hasText: "Gewenste uitstraling en stijl" }).click()
  await expect(page.getByRole("button", { name: "Alles", exact: true })).toHaveAttribute("aria-pressed", "true")
  await expect(page.locator("#v-stijl")).toBeVisible()

  // Een zone met maten: 7 × 10 = 70 m².
  await tab(page, /^Zones/).click()
  await page.getByRole("button", { name: "Zone erbij" }).click()
  await page.getByLabel("Lengte in meter").fill("7")
  await page.getByLabel("Breedte in meter").fill("10")
  await expect(page.getByText("70 m²", { exact: true })).toBeVisible()
  await expect(bewaard).toHaveText("Bewaard")

  const jpg = await page.evaluate(async () => {
    const c = document.createElement("canvas")
    c.width = 40
    c.height = 30
    c.getContext("2d")!.fillRect(0, 0, 40, 30)
    const b = await new Promise<Blob>((ok) => c.toBlob((x) => ok(x!), "image/jpeg"))
    return Array.from(new Uint8Array(await b.arrayBuffer()))
  })
  // De zone die net in de intake ontstond, is zonder herladen te kiezen bij de foto.
  await page.getByRole("combobox", { name: "Zone", exact: true }).selectOption({ label: "Zone A" })
  await page.locator('input[type="file"][accept="image/*"]').setInputFiles({ name: "voor.jpg", mimeType: "image/jpeg", buffer: Buffer.from(jpg) })
  const foto = page.locator('img[src^="/api/crm/foto?id="]')
  await expect(foto).toHaveCount(1, { timeout: 15_000 })
  const src = (await foto.getAttribute("src"))!
  expect((await page.request.get(src)).status()).toBe(200)
  await expect(page.getByText("Zone A", { exact: true }).last()).toBeVisible()
  // een ander (zonder inlog) krijgt de foto niet
  expect((await request.get(src)).status()).toBe(401)
  // Analyseren: zonder sleutel in de test zegt de knop dat Claude niet is ingesteld, en er verandert niets.
  await page.getByRole("button", { name: "Laat Claude kijken naar 1 foto" }).click()
  await expect(page.getByRole("status").filter({ hasText: "Claude is niet ingesteld" })).toBeVisible()

  // 5. Calculatie met de maten uit de opname: rekenhulp 56 m² + 7 % = 59,92 m².
  await page.getByRole("link", { name: "Calculatie maken" }).click()
  await expect(page.getByRole("heading", { name: "Nieuwe calculatie" })).toBeVisible()
  await page.getByText("Hulp bij het uitrekenen van hoeveelheden").click()
  await page.getByLabel("Oppervlak m²").fill("56")
  await expect(page.getByText(/= 59,92 m²/)).toBeVisible()
  await page.getByRole("button", { name: "Zet in de lijst" }).click()
  const regel = page.getByRole("group", { name: "Materiaal" }).locator("li").last()
  await expect(regel.getByLabel("Aantal")).toHaveValue("59,92")
  await regel.getByLabel("Inkoop per eenheid").fill("25")
  await page.getByLabel("Uren, met laden en rijden").fill("40")
  // 59,92 × € 28,75 = € 1.722,70 verkoop; arbeid 40 × € 50 = € 2.000
  await expect(regel.getByText("€ 1.722,70")).toBeVisible()
  await expect(page.locator("aside").getByText("€ 3.722,70", { exact: true })).toBeVisible()
  await page.getByRole("button", { name: "Bewaar als concept" }).click()
  await expect(page).toHaveURL(/\/calculatie\/[0-9a-f-]{36}$/)
  await expect(page.getByRole("navigation", { name: "Concept of definitief" }).getByRole("link", { name: /^Definitief/ })).toBeVisible()
  await page.getByLabel("Uren, met laden en rijden").fill("44")
  await page.getByRole("button", { name: "Bewaar als definitief" }).click()
  await expect(page.locator("aside").getByRole("status")).toHaveText("Bewaard als definitief.")

  // 6. Onder Meer zet je de prijs in de catalogus.
  await regel.getByRole("button", { name: /^Meer/ }).click()
  await regel.getByRole("button", { name: "Prijs onthouden in de catalogus" }).click()
  await expect(page.locator("aside").getByRole("status")).toContainText("staat in de catalogus")

  // 7. De klant staat in de tabel met de calculatie als waarde.
  await page.goto(`/dashboard/klanten`)
  const rij = page.locator("tbody tr", { hasText: naam })
  await expect(rij).toHaveCount(1)
  await expect(rij).toContainText("Opname")

  // 8. Offerte met privélink uit versie 2; de klant geeft akkoord zonder inlog.
  await rij.getByRole("link", { name: naam }).click()
  await page.getByRole("link", { name: "Open klantpagina" }).click()
  await naarTab(page, "calculaties")
  await page.getByRole("link", { name: /Oprit/ }).first().click()
  await page.getByRole("button", { name: "Maak de offerte" }).click()
  await expect(page).toHaveURL(/tab=stukken/)
  const href = (await page.getByText("Bekijk als klant").getAttribute("href"))!
  expect(href).toMatch(/^\/offerte\/[A-Za-z0-9_-]{32}$/)
  // Kijkt de eigenaar zelf, dan telt dat niet als geopend.
  const kijk = await page.context().newPage()
  await Promise.all([kijk.waitForResponse((r) => r.request().method() === "POST" && r.url().includes("/offerte/")), kijk.goto(href)])
  await kijk.close()
  await page.reload()
  await expect(page.getByRole("row").filter({ hasText: "GR-O" })).not.toContainText("vandaag geopend")
  const klant = await page.context().browser()!.newContext({ baseURL: "http://localhost:3210" })
  const kp = await klant.newPage()
  await kp.goto(href)
  await expect(kp.getByRole("heading", { level: 1 })).toContainText(naam)
  // arbeid zit in de post (Nick, 5 nov 2026): € 1.722,70 + 44 uur arbeid
  await expect(kp.getByText("€ 3.922,70").first()).toBeVisible()
  await expect(kp.locator("article")).not.toContainText("Arbeid")
  await expect(kp.getByText("Totaal incl. btw")).toBeVisible()
  // inkoop (€ 25,00 per m²), opslag en uren staan er niet op
  await expect(kp.locator("article")).not.toContainText("€ 25,00")
  await expect(kp.locator("article")).not.toContainText(/opslag|inkoop|44 uur/i)
  // De klant opende hem: dat staat bij de offerte.
  await expect(async () => {
    await page.reload()
    await expect(page.getByRole("row").filter({ hasText: "GR-O" })).toContainText("vandaag geopend", { timeout: 1000 })
  }).toPass()
  await kp.getByLabel("Je naam").fill("Test Klant")
  await kp.getByLabel(/Ik ga akkoord/).check()
  await kp.getByRole("button", { name: "Akkoord geven" }).click()
  await expect(kp.getByRole("heading", { name: "Akkoord, dank je wel" })).toBeVisible()
  await klant.close()
  await page.reload()
  const stuk = page.getByRole("row").filter({ hasText: "GR-O" })
  await expect(stuk).toContainText("akkoord")
  await expect(stuk.getByRole("button", { name: /^Akkoord/ })).toHaveCount(0)
  // een verzonnen sleutel geeft niets
  expect((await request.get("/offerte/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA")).status()).toBe(404)
  // verwijderen pas na het woord "verwijderen", daarna is ook de link weg
  await stuk.locator("summary").click()
  await stuk.getByRole("button", { name: "Verwijderen" }).click()
  const venster = page.getByRole("dialog")
  await venster.getByRole("button", { name: "Verwijderen" }).click()
  await expect(venster).toBeVisible()
  await venster.getByLabel(/Typ het woord verwijderen/).fill("verwijderen")
  await venster.getByRole("button", { name: "Verwijderen" }).click()
  await expect(page.getByText("Bekijk als klant")).toHaveCount(0)
  expect((await request.get(href)).status()).toBe(404)
})

test("vragenlijst: een nieuwe vraag verschijnt in de intake, vervallen haalt hem weg", async ({ page }) => {
  await log(page)
  const vraag = `Ladder mee ${Date.now()}?`
  await page.goto("/dashboard/vragenlijst")
  await page.locator("summary").filter({ hasText: "Meenemen" }).click()
  const meenemen = page.locator("details.categorie").filter({ has: page.locator("summary", { hasText: "Meenemen" }) })
  await meenemen.getByLabel("Nieuwe vraag").fill(vraag)
  await meenemen.getByRole("button", { name: "Opslaan" }).click()
  await expect(page.locator("summary").filter({ hasText: "Meenemen" })).toContainText("5 vragen")
  await expect(meenemen.getByRole("group", { name: vraag })).toBeVisible()

  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.goto("/dashboard/klanten?nieuw=1")
  await page.getByLabel("Naam", { exact: true }).fill(`Vragenlijst ${Date.now()}`)
  await page.getByRole("button", { name: "Opslaan" }).click()
  await tuinErbij(page, "Voortuin")
  await tab(page, /^Meenemen/).click()
  await expect(page.getByRole("group", { name: vraag })).toBeVisible()
  await page.getByRole("group", { name: vraag }).getByRole("button", { name: "Ja" }).click()
  await expect(stand(page)).toHaveText("Bewaard")
  const tuin = page.url()

  await page.goto("/dashboard/vragenlijst")
  await page.locator("summary").filter({ hasText: "Meenemen" }).click()
  const rij = meenemen.getByRole("group", { name: vraag })
  await rij.getByText("Meer over deze vraag").click()
  await rij.getByLabel("Niet meer stellen").check()
  await meenemen.getByRole("button", { name: "Opslaan" }).click()
  await expect(page.locator("summary").filter({ hasText: "Meenemen" })).toContainText("4 vragen")
  await page.goto(tuin)
  await tab(page, /^Meenemen/).click()
  await expect(page.getByRole("group", { name: vraag })).toHaveCount(0)
  // Het antwoord op de vervallen vraag blijft terug te lezen.
  await expect(page.locator("section, details").filter({ hasText: "Antwoorden op oude vragen" }).last()).toContainText(`${vraag}: Ja`)

  // Op de telefoon: niets loopt buiten beeld, knoppen zijn groot genoeg om te tikken.
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(tuin)
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0)
  const ja = page.locator("#v-meetwiel-of-rolmaat-30-m-duimstok-waterp").getByRole("button", { name: "Ja" })
  expect((await ja.boundingBox())!.height).toBeGreaterThanOrEqual(44)

  // Een traag verzoek: wat onderweg is blijft in de lokale buffer tot de server het bevestigt.
  await page.route("**/dashboard/klanten/**", async (r) => {
    if (r.request().method() === "POST") await new Promise((z) => setTimeout(z, 4000))
    await r.continue()
  })
  await ja.click()
  await page.waitForTimeout(1200)
  await page.locator("#v-telefoon-met-volle-batterij-voor-foto-s").getByRole("button", { name: "Ja" }).click()
  const buffer = await page.evaluate(() => Object.entries(localStorage).find(([k]) => k.startsWith("gronn-intake-"))?.[1] ?? "")
  expect(buffer).toContain("meetwiel-of-rolmaat-30-m-duimstok-waterp")
  expect(buffer).toContain("telefoon-met-volle-batterij-voor-foto-s")
  await page.unrouteAll({ behavior: "wait" })
  await expect(stand(page)).toHaveText("Bewaard", { timeout: 20_000 })
  expect(await page.evaluate(() => Object.keys(localStorage).some((k) => k.startsWith("gronn-intake-")))).toBe(false)

  // Een offline antwoord dat niet meer in de vragenlijst past, wordt gemeld en niet stil overgeslagen.
  const sleutel = `gronn-intake-${tuin.split("/").pop()}`
  await page.evaluate((k) => localStorage.setItem(k, JSON.stringify({ antwoorden: { grond: "Marmer" } })), sleutel)
  await page.reload()
  await expect(page.getByRole("alert")).toContainText("Niet bewaard, de vragenlijst is intussen veranderd: Grondsoort")
})

test("catalogus: prijslijst inlezen, bijwerken met historie, zoeken", async ({ page }) => {
  await log(page)
  await page.setViewportSize({ width: 1440, height: 1000 })
  const sku = `T${Date.now()}`
  const csv = (prijs: string) =>
    Buffer.from(
      '\uFEFF"Naam";"Soort";"Eenheid";"Inkoop excl. btw";"Opslag %";"Btw %";"Afval %";"Leverancier";"Artikelnummer";"Link";"Bijgewerkt";"Groep"\r\n' +
        `"Proefband ${sku}";"Steen, grond, hout, techniek";"st";"${prijs}";"15";"21";"0";"Proefleverancier";"${sku}";"https://www.tuinvariant.nl";"2026-10-29";"PROEF / BANDEN"\r\n` +
        `"";"";"";"";"";"";"";"";"";"";"";""\r\n"zonder prijs";"";"";"";"";"";"";"";"";"";"";""`,
    )
  await page.goto("/dashboard/catalogus")
  await page.getByText("Prijslijst van een leverancier inlezen").click()
  await page.getByLabel("CSV-bestand").setInputFiles({ name: "proef.csv", mimeType: "text/csv", buffer: csv("2,28") })
  await page.getByRole("button", { name: "Inlezen" }).click()
  await expect(page.getByRole("status").filter({ hasText: "Klaar" })).toContainText("1 nieuw item, 0 bijgewerkt, 0 ongewijzigd. 1 regel overgeslagen")

  await page.getByLabel("CSV-bestand").setInputFiles({ name: "proef.csv", mimeType: "text/csv", buffer: csv("2,54") })
  await page.getByRole("button", { name: "Inlezen" }).click()
  await expect(page.getByRole("status").filter({ hasText: "Klaar" })).toContainText("0 nieuwe items, 1 bijgewerkt")

  await page.locator('input[name="q"]').fill(`proef banden ${sku}`)
  await page.getByRole("button", { name: "Zoek", exact: true }).click()
  await expect(page.locator("tbody tr")).toHaveCount(1)
  await expect(page.locator("tbody")).toContainText("€ 2,54 per st")
  await expect(page.locator("tbody")).toContainText(`PROEF / BANDEN, art. ${sku}`)
  await expect(page.locator("tbody")).toContainText("Eerder € 2,28")
  await expect(page.getByRole("status").filter({ hasText: "artikelen" })).toContainText("1 van")
})

test("opname: beelden uit een video, een voorstel bevestigen zet het antwoord in de intake", async ({ page }) => {
  test.setTimeout(60_000)
  await log(page)
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.goto("/dashboard/klanten?nieuw=1")
  await page.getByLabel("Naam", { exact: true }).fill(`Video Klant ${Date.now()}`)
  await page.getByRole("button", { name: "Opslaan" }).click()
  await tuinErbij(page, "Achtertuin")
  await expect(page).toHaveURL(/\/tuin\//)
  const [, klantId, tuinId] = page.url().match(/klanten\/([^/]+)\/tuin\/([^/?#]+)/)!

  // Video van 7 seconden: elke 3 seconden een beeld, dus 0:00, 0:03 en 0:06.
  await page.getByLabel("Beelden uit een video").setInputFiles("tests/media/tuin.webm")
  await expect(page.locator('img[src^="/api/crm/foto?id="]')).toHaveCount(3, { timeout: 20_000 })
  for (const t of ["0:00", "0:03", "0:06"]) await expect(page.getByText(`Video ${t}`, { exact: true })).toBeVisible()
  await expect(page.getByRole("button", { name: "Laat Claude kijken naar 3 foto's" })).toBeVisible()

  // Een voorstel zoals de analyse het bewaart (Claude zelf draait niet in de test).
  const { readFile, writeFile } = await import("node:fs/promises")
  const pad = ".crm-data/dashboard/klanten.json"
  const voorstel = { id: crypto.randomUUID(), datum: "2026-10-29", zone: "Algemeen", tekst: "Tegels liggen scheef bij de schuur.", zeker: "zichtbaar", bron: [], vraag: "telefoon-met-volle-batterij-voor-foto-s", antwoord: "Ja", status: "voorstel" }
  await expect(async () => {
    const lijst = JSON.parse(await readFile(pad, "utf8"))
    const t = lijst.find((k: { id: string }) => k.id === klantId).tuinen.find((x: { id: string }) => x.id === tuinId)
    if (!t.bevindingen?.some((b: { id: string }) => b.id === voorstel.id)) {
      t.bevindingen = [voorstel, ...(t.bevindingen ?? [])]
      await writeFile(pad, JSON.stringify(lijst))
    }
    await page.reload()
    await expect(page.getByText("Tegels liggen scheef bij de schuur.")).toBeVisible({ timeout: 2000 })
  }).toPass({ timeout: 20_000 })

  await page.getByRole("button", { name: "Klopt", exact: true }).click()
  await expect(page.getByText("1 bevestigd")).toBeVisible()
  await expect(stand(page)).toHaveText("Bewaard", { timeout: 10_000 })
  const t = JSON.parse(await readFile(pad, "utf8")).find((k: { id: string }) => k.id === klantId).tuinen.find((x: { id: string }) => x.id === tuinId)
  expect(t.antwoorden["telefoon-met-volle-batterij-voor-foto-s"]).toBe("Ja")
  expect(t.bevindingen[0].status).toBe("bevestigd")
})

test("meetstaat: zonematen worden regels in de calculatie", async ({ page }) => {
  test.setTimeout(60_000)
  await log(page)
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.goto("/dashboard/klanten?nieuw=1")
  await page.getByLabel("Naam", { exact: true }).fill(`Meet Klant ${Date.now()}`)
  await page.getByRole("button", { name: "Opslaan" }).click()
  await tuinErbij(page, "Terras")
  await tab(page, /^Zones/).click()
  await page.getByRole("button", { name: "Zone erbij" }).click()
  await page.getByLabel("Lengte in meter").fill("7")
  await page.getByLabel("Breedte in meter").fill("10")
  // De meetstaat rekent meteen mee, zonder herladen.
  await expect(page.getByText("70 m² × 300 mm = 21 m³ vast")).toBeVisible()
  await expect(stand(page)).toHaveText("Bewaard", { timeout: 10_000 })
  await page.getByRole("link", { name: "Zet in een calculatie" }).click()
  await expect(page.getByRole("heading", { name: "Nieuwe calculatie" })).toBeVisible()
  const bestrating = page.locator("li.rekenregel").filter({ has: page.locator('input[value="Bestrating · Zone A"]') })
  await expect(bestrating.getByLabel("Aantal", { exact: true })).toHaveValue("73,5")
  await expect(page.locator('input[value="Opsluitband · Zone A"]')).toBeVisible()

  // Fase 5: planning uit de meetstaat, als werkvolgorde op de offerte.
  await page.getByRole("button", { name: "Maak een planning uit de maten" }).click()
  await expect(page.locator('input[value="Afgraven en grond afvoeren"]')).toBeVisible()
  await expect(page.getByText("21 m³ ÷ 20 m³ per dag")).toBeVisible()
  await page.getByRole("button", { name: "Zet in de omschrijving" }).click()
  await page.getByRole("button", { name: "Zet in de omschrijving" }).click()
  const omschrijving = await page.getByLabel(/Wat moet er gebeuren/).inputValue()
  expect(omschrijving.match(/Werkvolgorde:/g)).toHaveLength(1)
  expect(omschrijving).toContain("1. Afgraven en grond afvoeren (1,5 dagen)")
  await page.getByRole("button", { name: /^Bewaar/ }).first().click()
  // Na bewaren gaat het rekenblad naar het vaste adres; de melding kan dan al weg zijn.
  await expect(page).toHaveURL(/\/calculatie\/[0-9a-f-]{36}$/)
  await page.reload()
  await expect(page.locator('input[value="Afgraven en grond afvoeren"]')).toBeVisible()
  const calcUrl = page.url()
  await page.getByRole("button", { name: "Maak de offerte" }).click()
  const href = (await page.getByText("Bekijk als klant").getAttribute("href"))!
  await page.goto(href)
  await expect(page.getByRole("heading", { name: "Planning" })).toBeVisible()
  await expect(page.getByRole("row", { name: "Afgraven en grond afvoeren 1,5 werkdagen" })).toBeVisible()
  await expect(page.getByText("Minigraver")).toHaveCount(0)
})

test("factuur: vrije factuur maken, de klant ziet hem zonder inlog, betaald staat erop", async ({ page, browser }) => {
  await log(page)
  await page.setViewportSize({ width: 1440, height: 1000 })
  const naam = `Factuurtest ${Date.now()}`
  await page.goto("/dashboard/klanten?nieuw=1")
  await page.getByLabel("Naam", { exact: true }).fill(naam)
  await page.getByRole("button", { name: "Opslaan" }).click()
  await expect(page.getByRole("heading", { level: 1, name: naam })).toBeVisible()
  await page.goto(`${page.url().split("?")[0]}?tab=stukken`)
  await page.getByRole("button", { name: "Factuur maken" }).click()
  await page.getByLabel("Omschrijving").fill("Snoeiwerk")
  await page.getByLabel("Bedrag in euro").fill("121")
  const nummer = `GR-F // T${Date.now()}`
  await page.getByLabel("Factuurnummer").fill(nummer)
  await page.getByRole("button", { name: "Maak de factuur" }).click()
  const link = page.getByText("Factuur bekijken")
  await expect(link).toHaveCount(1)
  const href = (await link.getAttribute("href"))!
  // Mailen opent het mailprogramma met onderwerp en de volledige link.
  const mail = await page.getByRole("link", { name: /^Mailen/ }).first().getAttribute("href")
  expect(decodeURIComponent(mail!)).toContain(`Factuur ${nummer} van GRØNN Studio`)
  expect(decodeURIComponent(mail!)).toContain(`https://gronn.studio${href}`)
  // De klant opent de link zonder inlog.
  const klant = await browser.newPage()
  await klant.goto(href)
  await expect(klant.getByRole("heading", { level: 1 })).toBeVisible()
  await expect(klant.getByText(nummer).first()).toBeVisible()
  await expect(klant.getByRole("row", { name: /Btw 21 % over € 100,00/ })).toContainText("€ 21,00")
  await expect(klant.getByRole("row", { name: /Te betalen/ })).toContainText("€ 121,00")
  // Terug van Mollie maar nog niet afgevinkt: geen tweede betaalknop, wel een bevestiging.
  await klant.goto(`${href}?betaald=1`)
  await expect(klant.getByRole("status")).toContainText("Je betaling is onderweg")
  // Een gemaakte factuur kan niet weg; alleen op betaald zetten.
  const rij = page.getByRole("row").filter({ hasText: nummer })
  await expect(rij.getByText("Een verstuurde factuur blijft altijd bewaard.")).toHaveCount(1)
  await expect(rij.getByText("Weghalen")).toHaveCount(0)
  await rij.getByRole("button", { name: /^Betaald/ }).click()
  await expect(rij.getByText("Toch niet betaald")).toHaveCount(1)
  await klant.reload()
  await expect(klant.getByText("Betaald, dank je wel")).toBeVisible()
  await klant.close()
  expect((await page.request.get("/factuur/onzin")).status()).toBe(404)
  // Een klant met een uitgegeven factuur kan ook niet meer weg.
  await page.goto(`${page.url().split("?")[0]}?tab=gegevens`)
  await expect(page.getByText("Deze klant heeft facturen en blijft daarom bewaard.")).toBeVisible()
  await expect(page.getByRole("button", { name: "Klant verwijderen" })).toHaveCount(0)
})

test("werkbon: maken, de klant tekent op de telefoon, daarna staat hij vast", async ({ page, browser }) => {
  await log(page)
  await page.setViewportSize({ width: 1440, height: 1000 })
  const naam = `Werkbontest ${Date.now()}`
  await page.goto("/dashboard/klanten?nieuw=1")
  await page.getByLabel("Naam", { exact: true }).fill(naam)
  await page.getByRole("button", { name: "Opslaan" }).click()
  await expect(page.getByRole("heading", { level: 1, name: naam })).toBeVisible()
  await page.goto(`${page.url().split("?")[0]}?tab=stukken`)
  await page.getByRole("button", { name: "Werkbon maken" }).click()
  await page.getByLabel("Wat is er gedaan?").fill("Keermuur gestort")
  await page.getByLabel("Uren", { exact: true }).fill("6,5")
  await page.getByRole("button", { name: "Maak de werkbon" }).click()
  const link = page.getByRole("link", { name: "Laten tekenen" })
  await expect(link).toBeVisible()
  const href = (await link.getAttribute("href"))!
  const tel = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true })
  await tel.goto(href)
  await expect(tel.getByText("Keermuur gestort")).toBeVisible()
  await expect(tel.getByText("6,5 uur")).toBeVisible()
  await tel.getByLabel("Je naam").fill("Test Klant")
  const vlak = tel.getByLabel("Tekenvlak voor je handtekening")
  await expect(tel.getByRole("button", { name: "Tekenen" })).toBeDisabled()
  await vlak.evaluate((e) => e.scrollIntoView({ block: "center" }))
  const b = (await vlak.boundingBox())!
  await tel.mouse.move(b.x + 20, b.y + 100)
  await tel.mouse.down()
  for (let i = 1; i <= 10; i++) await tel.mouse.move(b.x + 20 + i * 25, b.y + 100 + (i % 2 ? -30 : 30))
  await tel.mouse.up()
  await tel.getByLabel(/Ik heb gezien/).check()
  await tel.getByRole("button", { name: "Tekenen" }).click()
  await expect(tel.getByText("Voor gezien getekend")).toBeVisible()
  await expect(tel.getByRole("img", { name: "Handtekening van Test Klant" })).toBeVisible()
  await expect(tel.getByRole("button", { name: "Tekenen" })).toHaveCount(0)
  await tel.close()
  await page.reload()
  await expect(page.getByText("Getekend door Test Klant")).toBeVisible()
  // Weghalen trekt ook de link in.
  const bon = page.getByRole("row").filter({ hasText: "Getekend door" })
  await bon.locator("summary").click()
  await bon.getByRole("button", { name: "Weghalen" }).click()
  await expect(bon).toHaveCount(0)
  await expect.poll(async () => (await page.request.get(href)).status()).toBe(404)
})

test("klant met dezelfde naam maakt geen tweede kaart", async ({ page }) => {
  await log(page)
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.goto("/dashboard/klanten?nieuw=1")
  await page.getByLabel("Naam", { exact: true }).fill("Noah Goffin")
  await page.getByRole("button", { name: "Opslaan" }).click()
  await expect(page).toHaveURL(/\/dashboard\/klanten\/noah-goffin\?bestond=1/)
  await expect(page.getByRole("status")).toContainText("bestond al")
})

test("systeem: elke pagina één h1, geen fouten, geen overloop, licht en donker", async ({ page }) => {
  test.setTimeout(90_000)
  await log(page)
  const fouten: string[] = []
  page.on("pageerror", (e) => fouten.push(e.message))
  await page.setViewportSize({ width: 1440, height: 900 })
  const paden = [
    "/dashboard",
    "/dashboard/aanvragen",
    "/dashboard/doorlichtingen",
    "/dashboard/onderhoud",
    "/dashboard/ontwerpen",
    "/dashboard/klanten/clannad-stijn?tab=ontwerpen",
    "/dashboard/log",
    "/dashboard?dossier=clannad-stijn",
    "/dashboard/inkoop",
    "/dashboard/klanten",
    "/dashboard/klanten?toon=Offerte",
    "/dashboard/projecten",
    "/dashboard/pipeline",
    "/dashboard/projecten?toon=Lijst",
    "/dashboard/projecten/clannad-stijn",
    "/dashboard/instellingen",
    "/dashboard/klanten/clannad-stijn",
    "/dashboard/klanten/clannad-stijn?tab=tuinen",
    "/dashboard/klanten/clannad-stijn?tab=stukken",
    "/dashboard/klanten/clannad-stijn?tab=uren",
    "/dashboard/klanten/clannad-stijn?tab=gegevens",
    "/dashboard/vragenlijst",
    "/dashboard/planning",
    "/dashboard/calculaties",
    "/dashboard/prijs",
    "/dashboard/catalogus",
    "/dashboard/leveranciers",
    "/dashboard/leveranciers?tab=grond",
    "/dashboard/geld",
    "/dashboard/offertes",
    "/dashboard/facturen",
    "/dashboard/facturen?status=Betaald&q=x",
    "/dashboard/planning?weergave=bord",
    "/dashboard/uren",
    "/dashboard/social",
    "/dashboard/instagram",
    "/dashboard/studio",
    "/dashboard/studio/brein",
    "/dashboard/media",
    "/dashboard/samenwerkingen", "/dashboard/drive", "/dashboard/papierwinkel",
    "/dashboard/links",
  ]
  for (const pad of paden) {
    const r = await page.goto(pad)
    expect(r?.status(), pad).toBe(200)
    await expect(page.locator("h1:visible"), pad).toHaveCount(1)
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), pad).toBe(0)
    await expect(page.getByRole("navigation", { name: "Hoofdmenu" }).locator('[aria-current="page"]'), pad).toHaveCount(1)
  }
  // donker: dezelfde pagina's, andere tokens (de grond is antraciet, niet gebroken wit)
  await page.evaluate(() => localStorage.setItem("gronn-dash-kleur", JSON.stringify({ donker: true, tot: Date.now() + 3_600_000 })))
  for (const pad of ["/dashboard", "/dashboard/klanten/clannad-stijn"]) {
    await page.goto(pad)
    const grond = await page.locator(".crm").first().evaluate((e) => getComputedStyle(e).backgroundColor)
    expect(grond, pad).toBe("rgb(32, 32, 32)")
  }
  expect(fouten).toEqual([])
})

test("oude adressen van het dashboard leiden naar het nieuwe onderdeel", async ({ page }) => {
  await log(page)
  for (const [oud, nieuw] of [["klanten", "/dashboard/aanvragen"], ["geld", "/dashboard/geld"], ["social", "/dashboard/social"], ["links", "/dashboard/links"]]) {
    await page.goto(`/dashboard?tab=${oud}`)
    await expect(page).toHaveURL(nieuw)
  }
})

test("zoekvenster: ⌘K vindt een klant, Enter opent de kaart; zonder treffer zegt het dat", async ({ page }) => {
  await log(page)
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto("/dashboard")
  await page.keyboard.press("ControlOrMeta+k")
  const veld = page.getByRole("combobox", { name: /Zoek een klant/ })
  await expect(veld).toBeFocused()
  await veld.fill("hairdiel")
  await expect(page.getByRole("dialog").getByRole("option").first()).toContainText("HairDiel")
  await page.keyboard.press("Enter")
  await expect(page).toHaveURL(/\/dashboard\/klanten\/hairdiel$/)
  await expect(page.locator("h1")).toContainText("HairDiel")
  // geen contactgegevens in het zoekvenster
  await page.keyboard.press("ControlOrMeta+k")
  await veld.fill("zzzz-bestaat-niet")
  await expect(page.getByText(/Niets gevonden/)).toBeVisible()
})

test("Greun opent op de klantkaart met die klant en blijft open", async ({ page }) => {
  await log(page)
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto("/dashboard/klanten/noah-goffin")
  await page.getByRole("button", { name: "Vraag Greun" }).click()
  const paneel = page.getByRole("complementary", { name: "Greun" })
  await expect(paneel).toContainText("Vat deze klant samen")
  await page.reload()
  await expect(paneel).toBeVisible()
})

test("agendalink: zonder de juiste sleutel 404, met de sleutel een agenda", async ({ page, request }) => {
  expect((await request.get("/api/agenda/fout.ics")).status()).toBe(404)
  await log(page)
  await page.goto("/dashboard/planning")
  const link = await page.getByRole("link", { name: "Google Agenda" }).getAttribute("href")
  const url = decodeURIComponent(new URL(link!).searchParams.get("cid")!).replace(/^webcal:\/\/[^/]+/, "")
  const r = await request.get(url)
  expect(r.status()).toBe(200)
  expect(await r.text()).toContain("BEGIN:VCALENDAR")
  const apple = await page.getByRole("link", { name: "Apple Agenda" }).getAttribute("href")
  expect(apple).toMatch(/^webcal:\/\/[^/]+\/api\/agenda\/[0-9a-f]{40}\.ics$/)
})


test("telefoon: menu achter de knop Menu, pagina's vallen niet van het scherm", async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, baseURL: "http://localhost:3210", serviceWorkers: "block" })
  await ctx.addCookies([{ name: KOEKJE, value: await maakKoekje("hello@gronn.studio"), url: "http://localhost:3210" }])
  const page = await ctx.newPage()
  // De rekentabel heeft sr-only labels; die maakten de hele pagina 830 breed (2 nov 2026).
  await page.goto("/dashboard/prijs")
  expect(await page.evaluate(() => innerWidth)).toBe(390)
  const menu = page.getByRole("navigation", { name: "Hoofdmenu" })
  await expect(menu).toBeHidden()
  // De oranje knop valt niet half van het scherm.
  const pil = (await page.getByRole("link", { name: "Nieuwe aanvraag" }).boundingBox())!
  expect(pil.x + pil.width).toBeLessThanOrEqual(390)
  await page.getByRole("button", { name: "Menu", exact: true }).click()
  await menu.getByRole("link", { name: /^Projecten/ }).click()
  await expect(menu).toBeHidden()
  await expect(page).toHaveURL(/\/dashboard\/projecten$/)
  await page.getByRole("link", { name: "Foto's en video's", exact: true }).click()
  await expect(page).toHaveURL(/\/dashboard\/media/)
  expect(await page.evaluate(() => innerWidth)).toBe(390)
  await page.getByRole("link", { name: "Nieuwe aanvraag" }).click()
  await expect(page.getByRole("dialog", { name: "Aanvraag erbij" })).toBeVisible()
  await page.getByRole("button", { name: "Niet doen" }).click()
  await page.getByRole("button", { name: "Menu", exact: true }).click()
  await page.keyboard.press("Escape")
  await expect(menu).toBeHidden()
  await ctx.close()
})

test("offertes en facturen: eigen lijsten met statusfilter en CSV, alleen voor de eigenaar", async ({ page, request }) => {
  expect((await request.get("/dashboard/facturen/export", { maxRedirects: 0 })).status()).toBe(307)
  await log(page)
  await page.goto("/dashboard/facturen")
  await expect(page.getByRole("heading", { level: 1, name: "Facturen" })).toBeVisible()
  const status = page.getByRole("navigation", { name: "Status" })
  await status.getByRole("link", { name: /^Betaald/ }).click()
  await expect(page).toHaveURL(/status=Betaald/)
  await expect(status.locator('[aria-current="true"]')).toContainText("Betaald")
  const csv = await page.request.get("/dashboard/facturen/export?status=Betaald")
  expect(csv.status()).toBe(200)
  expect(csv.headers()["content-type"]).toContain("text/csv")
  expect(await csv.text()).toContain('"Nummer";"Soort";"Klant"')
  await page.goto("/dashboard/offertes")
  await expect(page.getByRole("heading", { level: 1, name: "Offertes" })).toBeVisible()
})

test("telefoon: offerte naar links vegen geeft archief en verwijderen, ver doortrekken archiveert", async ({ browser }) => {
  const { readFile, writeFile } = await import("node:fs/promises")
  const pad = ".crm-data/dashboard/klanten.json", merk = crypto.randomUUID().slice(0, 6), naam = `Veeg ${merk}`
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, baseURL: "http://localhost:3210" })
  const page = await ctx.newPage()
  await log(page)
  await page.goto("/dashboard/klanten?nieuw=1")
  await page.getByLabel("Naam", { exact: true }).fill(naam)
  await page.getByRole("button", { name: "Opslaan" }).click()
  await expect(page.getByRole("heading", { level: 1, name: naam })).toBeVisible()
  const rij = page.locator("tr:has(.veeg)", { hasText: naam })
  await expect(async () => {
    const lijst = JSON.parse(await readFile(pad, "utf8")), klant = lijst.find((x: { naam: string }) => x.naam === naam)
    if (!klant.stukken?.length) {
      klant.stukken = [{ id: `v${merk}`, soort: "Offerte", nummer: `OF-${merk}`, bedrag: 10, datum: "2026-12-01" }]
      await writeFile(pad, JSON.stringify(lijst))
    }
    await page.goto(`/dashboard/offertes?q=${merk}`)
    await expect(rij).toBeVisible({ timeout: 2000 })
  }).toPass({ timeout: 20_000 })

  const cdp = await ctx.newCDPSession(page)
  const veeg = async (px: number) => {
    const b = (await rij.boundingBox())!, x = b.x + b.width - 20, y = b.y + b.height / 2
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] })
    for (let i = 1; i <= 8; i++) await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x - (px * i) / 8, y }] })
    // Een vinger ligt even stil voor hij loslaat. Zonder die rust ziet Chromium een zwiep en slikt hij de tik erna in.
    await page.waitForTimeout(150)
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] })
  }
  const archiveer = rij.locator(".veeg").getByRole("button", { name: /^Archiveren/ })
  await expect(archiveer).toBeHidden()
  await veeg(120)
  await expect(archiveer).toBeInViewport({ ratio: 1 })
  await expect(rij.locator(".veeg").getByRole("button", { name: /^Verwijder/ })).toBeInViewport({ ratio: 1 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
  if (process.env.BEELD) await page.screenshot({ path: process.env.BEELD })
  // Ergens anders tikken doet de regel weer dicht.
  await page.getByRole("heading", { level: 1 }).tap()
  await expect(archiveer).toBeHidden()
  await veeg(330)
  await expect(rij).toHaveCount(0)
  await page.goto(`/dashboard/offertes?q=${merk}&status=Archief`)
  await expect(rij).toBeVisible()
  await veeg(120)
  await rij.locator(".veeg").getByRole("button", { name: /^Terugzetten/ }).tap()
  await expect(rij).toHaveCount(0)
  await page.goto(`/dashboard/offertes?q=${merk}`)
  await expect(rij).toBeVisible()
  await ctx.close()
})

test("rekenblad: regel naar door klant en terug, verschuiven binnen een deel", async ({ page }) => {
  await log(page)
  await page.goto("/dashboard/prijs")
  const oms = page.locator("input[aria-label=\"Omschrijving\"]") // met catalogus is het een combobox
  const waarden = async () => oms.evaluateAll((l) => l.map((x) => (x as HTMLInputElement).value))
  await oms.first().fill("Tegels eruit halen")
  await page.getByRole("button", { name: "Materiaal erbij" }).click()
  await oms.nth(1).fill("Zand")
  await page.getByRole("button", { name: "Meer bij Tegels eruit halen" }).click()
  await page.getByRole("button", { name: "De klant doet dit zelf" }).click()
  await expect(page.getByRole("button", { name: "Terug in de prijs" })).toHaveCount(1)
  expect(await waarden()).toEqual(["Zand", "Tegels eruit halen"])
  // Omhoog springt naar de vorige regel van hetzelfde deel, ook als er een klantregel tussen zit.
  await page.getByRole("button", { name: "Materiaal erbij" }).click()
  await oms.nth(1).fill("Grind")
  await page.getByRole("button", { name: "Meer bij Grind" }).click()
  await page.getByRole("button", { name: "Omhoog" }).click()
  expect(await waarden()).toEqual(["Grind", "Zand", "Tegels eruit halen"])
  await page.getByRole("button", { name: "Meer bij Zand" }).click()
  await expect(page.getByRole("button", { name: "Omlaag" })).toBeDisabled()
  await page.getByRole("button", { name: "Meer bij Tegels eruit halen" }).click()
  await page.getByRole("button", { name: "Terug in de prijs" }).click()
  expect(await waarden()).toEqual(["Tegels eruit halen", "Grind", "Zand"])
})

// Het dashboard van 23 dec 2026 (Nick: "overschrijven!").
test("dashboard: zonder inlog dicht", async ({ request }) => {
  for (const pad of ["/dashboard", "/dashboard/klanten", "/dashboard/projecten/clannad-stijn"]) {
    const r = await request.get(pad, { maxRedirects: 0 })
    expect(r.status()).toBe(307)
    expect(r.headers().location).toContain("/api/inloggen")
  }
})

test("dashboard: klant, stap en project", async ({ page }) => {
  test.setTimeout(90_000)
  await log(page)
  const naam = `Nieuw Menu ${Date.now()}`
  const menu = page.getByRole("navigation", { name: "Hoofdmenu" })

  // Klant erbij, en meteen op de klantpagina.
  await page.goto("/dashboard/klanten")
  await page.getByRole("button", { name: "Klant erbij" }).click()
  await page.getByLabel("Naam", { exact: true }).fill(naam)
  await page.getByLabel("Wat wil de klant?").fill("Vijver met beekloop")
  await page.getByRole("button", { name: "Opslaan" }).click()
  await expect(page).toHaveURL(/\/dashboard\/klanten\/[0-9a-f-]{36}$/)
  await expect(page.locator("h1")).toHaveText(naam)
  const id = page.url().split("/").at(-1)!

  // Een stap voor vandaag staat op het overzicht, en is daar af te vinken.
  await page.getByRole("button", { name: "Stap erbij" }).click()
  await page.getByLabel("Wat ga je doen?").fill("bellen over de maten")
  await page.getByRole("dialog", { name: "Volgende stap" }).getByLabel("Wanneer").fill(new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Amsterdam" }))
  await page.getByRole("button", { name: "Opslaan" }).click()
  await expect(page.getByText("Bellen over de maten")).toBeVisible()
  await menu.getByRole("link", { name: "Overzicht" }).click()
  await expect(page).toHaveURL(/\/dashboard$/)
  await expect(page.getByText("Bellen over de maten").first()).toBeVisible()
  await page.goto(`/dashboard/klanten/${id}`)
  await page.getByRole("button", { name: "Gedaan", exact: true }).click()
  await expect(page.getByText("Gedaan: bellen over de maten")).toBeVisible()

  // Gesprek met een vervolg.
  await page.getByRole("button", { name: "Gesprek opschrijven" }).click()
  await page.getByLabel("Wat is er besproken?").fill("Wil een beekloop van drie meter")
  await page.getByLabel("Volgende stap, als die er is").fill("Offerte maken")
  await page.getByRole("button", { name: "Opslaan" }).click()
  await expect(page.getByText("Wil een beekloop van drie meter")).toBeVisible()
  await expect(page.getByText("Offerte maken", { exact: true })).toBeVisible()

  // Project: fase, stappen en uren.
  await page.getByRole("link", { name: "Open project" }).click()
  await page.getByRole("button", { name: "Akkoord", exact: true }).click()
  await expect(page.getByRole("button", { name: "Akkoord", exact: true })).toHaveAttribute("aria-current", "step")
  await page.getByRole("button", { name: "Zet in de lijst" }).click()
  const klic = page.getByRole("checkbox", { name: "KLIC-melding doen" })
  await klic.click()
  await expect(klic).toHaveAttribute("aria-checked", "true")
  await page.getByRole("button", { name: "Uren erbij" }).click()
  await page.getByRole("textbox", { name: "Uren", exact: true }).fill("2,5")
  await page.getByLabel("Wat heb je gedaan?").fill("Uitgezet")
  await page.getByRole("button", { name: "Opslaan" }).click()
  await expect(page.getByRole("row").filter({ hasText: "Uitgezet" })).toContainText("2,5 uur")

  // Slepen op het bord.
  await page.goto("/dashboard/pipeline")
  const kaart = page.getByRole("link", { name: new RegExp(naam) })
  const sleep = async (doel: Locator) => {
    await kaart.hover()
    await page.mouse.down()
    await page.mouse.move(400, 300, { steps: 4 })
    await doel.scrollIntoViewIfNeeded()
    const b = (await doel.boundingBox())!
    await page.mouse.move(b.x + b.width / 2, b.y + Math.min(b.height / 2, 40), { steps: 6 })
    await page.mouse.up()
  }
  const vak = (n: string) => page.getByRole("region", { name: n })
  const melding = page.locator("[data-melding]")
  await sleep(vak("Gepland"))
  await expect(melding).toContainText("staat op gepland")
  await expect(page).toHaveURL(/\/pipeline$/)
  await page.reload()
  await expect(vak("Gepland").getByText(naam, { exact: true })).toBeVisible()
  // Onderhoud kan pas na de oplevering.
  await sleep(vak("Onderhoud"))
  await expect(melding).toContainText("na de oplevering")
  await sleep(vak("Nazorg"))
  await expect(melding).toContainText("staat op opgeleverd")
  await sleep(vak("Onderhoud"))
  await expect(melding).toContainText("staat op onderhoud")
  await page.reload()
  await expect(vak("Onderhoud").getByText(naam, { exact: true })).toBeVisible()
  // Gewoon klikken opent de klant.
  await kaart.click()
  await expect(page).toHaveURL(new RegExp(id))

  await page.goto("/dashboard/facturen")
  await expect(menu.getByRole("link", { name: /^Geld/ })).toHaveAttribute("aria-current", "page")
})

test("dashboard: niets valt van het scherm op de telefoon", async ({ page }) => {
  await log(page)
  await page.setViewportSize({ width: 390, height: 844 })
  for (const pad of ["", "?dossier=clannad-stijn", "/doorlichtingen", "/onderhoud", "/log", "/klanten", "/klanten/clannad-stijn", "/projecten", "/projecten?toon=Lijst", "/projecten/clannad-stijn", "/instellingen"]) {
    await page.goto(`/dashboard${pad}`)
    expect(await page.evaluate(() => document.documentElement.scrollWidth), pad).toBeLessThanOrEqual(390)
  }
})

// Het CRM naar de Master UI Prompt van 24 dec 2026.
test("overzicht: filter, dossier, concept pas na goedkeuren, sneltoetsen, licht en donker", async ({ page }) => {
  test.setTimeout(60_000)
  await log(page)
  await page.setViewportSize({ width: 1440, height: 900 })
  const naam = `Dossier Test ${Date.now()}`
  await page.goto("/dashboard/klanten?nieuw=1")
  await page.getByLabel("Naam", { exact: true }).fill(naam)
  await page.getByLabel("Plaats", { exact: true }).fill("Venlo")
  await page.getByRole("button", { name: "Opslaan" }).click()
  await expect(page.locator("h1")).toHaveText(naam)
  const id = page.url().split("/").at(-1)!

  // Zoeken zonder treffer zegt dat, en wissen brengt iedereen terug.
  await page.goto("/dashboard/klanten")
  const zoek = page.getByRole("searchbox", { name: "Zoek op naam of plaats" })
  await zoek.fill("zzzz")
  await expect(page.getByText("Niemand past bij dit filter")).toBeVisible()
  await page.getByRole("button", { name: "Filters wissen" }).click()
  await zoek.fill(naam)
  const rij = page.getByRole("row").filter({ hasText: naam })
  await expect(rij).toContainText("Buiten 30 km")
  await rij.getByRole("link", { name: naam }).click()

  // Het dossier bewaart de doorlichting, en die staat meteen in de tabel.
  const lade = page.getByRole("dialog", { name: `Dossier van ${naam}` }).first()
  await lade.getByRole("button", { name: "Dossier aanpassen" }).click()
  await page.getByRole("combobox", { name: "Dienst", exact: true }).selectOption("Aanleg")
  await page.getByLabel("Betaald voor de doorlichting").fill("195")
  await page.getByRole("button", { name: "Opslaan" }).click()
  await expect(lade).toContainText("Doorlichting van € 195,00 betaald")
  await lade.getByRole("button", { name: "Bericht schrijven" }).click()
  await page.getByLabel("Bericht", { exact: true }).fill("Dag, dit is een proefbericht.")
  await page.getByRole("button", { name: "Opslaan" }).click()
  await expect(lade.getByRole("button", { name: "Bericht aanpassen" })).toBeVisible()
  await lade.getByRole("button", { name: "Sluiten" }).click()
  await expect(page).toHaveURL(/\/dashboard\/klanten$/)
  await expect(rij).toContainText("te verrekenen")

  await page.goto("/dashboard")
  // Kopiëren kan pas na goedkeuren, en een wijziging vraagt opnieuw om goedkeuring.
  const concept = page.locator(`#bericht-eigen-${id}`)
  await expect(concept.getByRole("button", { name: "Kopieer" })).toBeDisabled()
  await concept.getByRole("button", { name: /^Goedkeuren/ }).click()
  await expect(concept.getByRole("button", { name: "Kopieer" })).toBeEnabled()
  await concept.getByRole("textbox").fill("Dag, dit is een ander bericht.")
  await expect(concept.getByRole("button", { name: "Kopieer" })).toBeDisabled()
  await concept.getByRole("button", { name: "Weggooien" }).click()
  await expect(concept).toHaveCount(0)

  // Licht en donker volgen de klok; de schakelaar geldt tot de klok weer omslaat, ook na verversen.
  const donker = page.getByRole("switch", { name: "Donker" })
  await page.clock.setFixedTime(new Date(2026, 5, 10, 12))
  await page.reload()
  await expect(page.locator("html")).not.toHaveClass(/donker/)
  await donker.click()
  await page.reload()
  await expect(page.locator("html")).toHaveClass(/donker/)
  await expect(donker).toBeChecked()
  await page.clock.setFixedTime(new Date(2026, 5, 11, 12))
  await page.reload()
  await expect(donker).not.toBeChecked()
  await page.clock.setFixedTime(new Date(2026, 5, 11, 20))
  await page.reload()
  await expect(donker).toBeChecked()
  await expect(page.locator("html")).toHaveClass(/donker/)
  // Het ingeklapte menu blijft staan na verversen.
  await page.getByRole("button", { name: "Inklappen" }).click()
  await page.reload()
  await expect(page.locator(".crm-nieuw[data-smal]")).toHaveCount(1)

  // G en dan P is Offertes, maar niet terwijl je typt.
  await page.locator("h1").click()
  await page.keyboard.press("?")
  await expect(page.getByRole("dialog", { name: "Sneltoetsen" })).toBeVisible()
  await page.keyboard.press("Escape")
  await page.getByLabel("Vraag of vertel Greun iets").fill("gp")
  await expect(page).toHaveURL(/\/dashboard$/)
  await page.locator("h1").click()
  await page.keyboard.press("g")
  await page.keyboard.press("p")
  await expect(page).toHaveURL(/\/dashboard\/offertes$/)
})

test("twee kaarten van dezelfde persoon worden er één", async ({ page }) => {
  await log(page)
  const naam = `Zwaluw${Date.now()}`
  for (const [n, telefoon] of [[`${naam} Otten`, ""], [naam, `06${String(Date.now()).slice(-8)}`]]) {
    await page.goto("/dashboard/klanten?nieuw=1")
    await page.getByLabel("Naam", { exact: true }).fill(n)
    await page.getByLabel("Telefoon", { exact: true }).fill(telefoon)
    await page.getByRole("button", { name: "Opslaan" }).click()
    await page.waitForURL(/\/dashboard\/klanten\/[0-9a-f-]{36}$/)
  }
  await page.goto("/dashboard/pipeline")
  const kaarten = page.locator(".bord .kaart", { hasText: naam })
  await expect(kaarten).toHaveCount(2)
  await page.getByRole("button", { name: new RegExp(`^Voeg samen.*${naam} Otten en ${naam}$`) }).click()
  await expect(kaarten).toHaveCount(1)
  await expect(kaarten).toContainText(`${naam} Otten`)
})
