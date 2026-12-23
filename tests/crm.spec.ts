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

/** Een tab boven de vragen van de intake (categorie, Zones, Open punten). */
const tab = (page: Page, naam: RegExp) => page.getByRole("navigation", { name: "Categorieën" }).getByRole("button", { name: naam })

async function log(page: Page) {
  await page.context().addCookies([{ name: KOEKJE, value: await maakKoekje("hello@gronn.studio"), url: "http://localhost:3210" }])
}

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
  await page.getByLabel("Leverancier").fill("Bomat testleverancier")
  await page.getByLabel("Factuurnummer").fill(nummer)
  await page.getByLabel("Bedrag (€)", { exact: true }).fill("121,00")
  await page.getByLabel(/Factuur \(PDF/).setInputFiles({ name: "factuur.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4\n%test\n") })
  await page.getByRole("button", { name: "Inkoop toevoegen" }).click()
  const rij = page.getByRole("row").filter({ hasText: nummer })
  await expect(rij).toBeVisible()
  await expect(rij).toContainText("€ 100,00") // 121 incl. → 100 excl. btw
  const href = await rij.getByRole("link", { name: /Factuur bekijken/ }).getAttribute("href")
  const r = await page.request.get(href!)
  expect(r.status()).toBe(200)
  expect(r.headers()["content-type"]).toBe("application/pdf")
  await rij.getByRole("button", { name: "Betaald", exact: true }).click()
  await expect(page.getByRole("row").filter({ hasText: nummer })).toHaveCount(0)
  await page.goto("/dashboard/inkoop?tab=alle")
  await page.getByRole("row").filter({ hasText: nummer }).getByRole("button", { name: /weghalen/ }).click()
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
  await page.getByRole("navigation", { name: "Klant", exact: true }).getByRole("link", { name: "Gegevens", exact: true }).click()
  await expect(page.locator('input[name="telefoon"]')).toHaveValue(telefoon)
  await expect(page.locator('input[name="opvolgen"]')).not.toHaveValue("")

  // Nog een keer omzetten (dezelfde persoon belt opnieuw): geen tweede kaart.
  const opnieuw = await request.post("/api/aanvraag", { data: { naam, contact: telefoon, wat: "Nog een vraag" } })
  expect(opnieuw.ok()).toBeTruthy()
  await page.goto("/dashboard/aanvragen")
  await page.locator("li", { hasText: "Nog een vraag" }).getByRole("button", { name: "Maak klant" }).click()
  await expect(page).toHaveURL(klantUrl.split("?")[0])

  // 3. Fase en lead bewaren; de tijdlijn houdt het bij.
  await page.getByRole("navigation", { name: "Klant", exact: true }).getByRole("link", { name: "Gegevens", exact: true }).click()
  await page.locator('select[name="fase"]').selectOption("Opname")
  await page.locator('input[name="kans"]').fill("60")
  await page.getByRole("button", { name: "Bewaren", exact: true }).click()
  await page.getByRole("navigation", { name: "Klant", exact: true }).getByRole("link", { name: "Overzicht" }).click()
  await expect(page.getByText("Aanvraag naar Opname")).toBeVisible()
  await expect(page.getByText(/Nog een vraag/)).toBeVisible()

  // 4. Tuin met opname en een foto.
  await page.getByRole("navigation", { name: "Klant", exact: true }).getByRole("link", { name: /^Tuinen/ }).click()
  await page.locator('input[name="naam"]').fill("Oprit")
  await page.getByRole("button", { name: "+ Tuin en opname" }).click()
  await expect(page.locator('input[name="naam"]')).toHaveValue("Oprit")
  // De intake bewaart zichzelf: werkzaamheden, maten, ja/nee, aandachtspunt, notitie.
  const bewaard = page.getByRole("status").filter({ hasText: /Bewaard ✓|Bewaren…|Nog niet bewaard/ })
  await expect(tab(page, /E · Bestrating/)).toHaveCount(0)
  await page.getByRole("button", { name: "Bestrating", exact: true }).click()
  await expect(tab(page, /E · Bestrating/)).toBeVisible()
  await tab(page, /C · Bestaande situatie/).click()
  await page.getByLabel(/^Oppervlak totaal/).fill("55")
  await page.getByLabel(/^Grondsoort/).selectOption("Onbekend")
  const grond = page.locator("#v-grond")
  await grond.getByRole("button", { name: "Markeer als aandachtspunt" }).click()
  await grond.getByRole("button", { name: "+ Notitie" }).click()
  await grond.getByLabel("Notitie bij Grondsoort").fill("Proefgat maken bij de schuur")
  await tab(page, /B · Bereikbaarheid/).click()
  await page.getByLabel(/^Toegang/).selectOption("Minigraver past (≥ 1 m)")
  await page.getByRole("group", { name: /minigraver naar de werkplek/ }).getByRole("button", { name: "Ja" }).click()
  await expect(bewaard).toHaveText("Bewaard ✓")

  // Zonder bereik blijft het in de browser staan en gaat het mee zodra er weer verbinding is.
  await tab(page, /C · Bestaande situatie/).click()
  await page.context().setOffline(true)
  await page.getByLabel(/^Oppervlak totaal/).fill("56")
  await expect(bewaard).toContainText("Nog niet bewaard")
  await page.context().setOffline(false)
  await expect(bewaard).toHaveText("Bewaard ✓", { timeout: 20_000 })

  await page.reload()
  await tab(page, /C · Bestaande situatie/).click()
  await expect(page.getByLabel(/^Oppervlak totaal/)).toHaveValue("56")
  await expect(page.locator("#v-grond").getByRole("button", { name: "! Aandachtspunt" })).toBeVisible()
  await expect(page.locator("#v-grond").getByLabel("Notitie bij Grondsoort")).toHaveValue("Proefgat maken bij de schuur")
  await expect(page.getByRole("button", { name: "Bestrating", exact: true })).toHaveAttribute("aria-pressed", "true")
  await expect(page.getByText("56 m²").first()).toBeVisible()

  // Open punten: het aandachtspunt bovenaan. Vervolginspectie toont alleen wat open is.
  await tab(page, /^Open punten/).click()
  await expect(page.locator("#open-kop ~ ul button").first()).toContainText("Grondsoort")
  await page.getByRole("button", { name: "Vervolg", exact: true }).click()
  await tab(page, /C · Bestaande situatie/).click()
  await expect(page.locator("#v-grond")).toBeVisible()
  await expect(page.locator("#v-oppervlak")).toHaveCount(0)
  await page.getByRole("button", { name: "Snel", exact: true }).click()
  await expect(page.locator("#v-grond")).toHaveCount(0)
  // Een open punt dat Snel niet toont, schakelt naar Uitgebreid en opent die vraag.
  await tab(page, /^Open punten/).click()
  await page.locator("#open-kop ~ ul button").filter({ hasText: "Gewenste uitstraling en stijl" }).click()
  await expect(page.getByRole("button", { name: "Uitgebreid", exact: true })).toHaveAttribute("aria-pressed", "true")
  await expect(page.locator("#v-stijl")).toBeVisible()

  // Een zone met maten: 7 × 10 = 70 m².
  await tab(page, /^Zones/).click()
  await page.getByRole("button", { name: "+ Zone toevoegen" }).click()
  await page.getByLabel("Lengte").fill("7")
  await page.getByLabel("Breedte").fill("10")
  await expect(page.getByText("70 m² (lengte × breedte)")).toBeVisible()
  await expect(bewaard).toHaveText("Bewaard ✓")

  const jpg = await page.evaluate(async () => {
    const c = document.createElement("canvas")
    c.width = 40
    c.height = 30
    c.getContext("2d")!.fillRect(0, 0, 40, 30)
    const b = await new Promise<Blob>((ok) => c.toBlob((x) => ok(x!), "image/jpeg"))
    return Array.from(new Uint8Array(await b.arrayBuffer()))
  })
  // De zone die net in de intake ontstond, is zonder herladen te kiezen bij de foto.
  await page.getByLabel("Zone", { exact: true }).selectOption({ label: "Zone A" })
  await page.locator('input[type="file"][accept="image/*"]').setInputFiles({ name: "voor.jpg", mimeType: "image/jpeg", buffer: Buffer.from(jpg) })
  const foto = page.locator('img[src^="/api/crm/foto?id="]')
  await expect(foto).toHaveCount(1, { timeout: 15_000 })
  const src = (await foto.getAttribute("src"))!
  expect((await page.request.get(src)).status()).toBe(200)
  await expect(page.getByText("Zone A", { exact: true }).last()).toBeVisible()
  // een ander (zonder inlog) krijgt de foto niet
  expect((await request.get(src)).status()).toBe(401)
  // Analyseren: zonder sleutel in de test zegt de knop dat Claude niet is ingesteld, en er verandert niets.
  await page.getByRole("button", { name: "Analyseer 1 nieuwe foto met Claude" }).click()
  await expect(page.getByRole("status").filter({ hasText: "Claude is niet ingesteld" })).toBeVisible()

  // 5. Calculatie met de maten uit de opname: rekenhulp 56 m² + 7 % = 59,92 m².
  await page.getByRole("link", { name: "Calculatie met deze maten" }).click()
  await expect(page.getByRole("heading", { name: "Nieuwe calculatie" })).toBeVisible()
  await page.getByLabel("Oppervlak m²").fill("56")
  await expect(page.getByText("= 59,92 m²")).toBeVisible()
  await page.getByRole("button", { name: "+ Als regel" }).click()
  const regel = page.locator("tbody").first().locator("tr").last()
  await expect(regel.getByLabel("Aantal")).toHaveValue("59,92")
  await regel.getByLabel("Inkoop per eenheid").fill("25")
  await page.getByPlaceholder("bijv. 24").fill("40")
  // 59,92 × € 28,75 = € 1.722,70 verkoop; arbeid 40 × € 50 = € 2.000
  await expect(regel.getByText("€ 1.722,70")).toBeVisible()
  await expect(page.locator("aside").getByText("€ 3.722,70", { exact: true })).toBeVisible()
  await page.getByRole("button", { name: "Bewaar als concept" }).click()
  await expect(page).toHaveURL(/\/calculatie\/[0-9a-f-]{36}$/)
  await expect(page.getByRole("navigation", { name: "Concept of definitief" }).getByRole("link", { name: /^Definitief/ })).toBeVisible()
  await page.getByPlaceholder("bijv. 24").fill("44")
  await page.getByRole("button", { name: "Bewaar als definitief" }).click()
  await expect(page.getByRole("status")).toHaveText("Bewaard als definitief.")

  // 6. ★ zet de prijs in de catalogus.
  await page.locator("tbody").first().locator("tr").last().getByRole("button", { name: "Prijs onthouden in de catalogus" }).click()
  await expect(page.getByRole("status")).toContainText("staat in de catalogus")

  // 7. De klant staat in de tabel met de calculatie als waarde.
  await page.goto(`/dashboard/klanten?weergave=tabel&q=${encodeURIComponent(naam)}`)
  const rij = page.locator("tbody tr", { hasText: naam })
  await expect(rij).toHaveCount(1)
  await expect(rij).toContainText("Opname")

  // 8. Offerte met privélink uit versie 2; de klant geeft akkoord zonder inlog.
  await rij.getByRole("link", { name: naam }).click()
  await page.getByRole("navigation", { name: "Klant", exact: true }).getByRole("link", { name: /^Calculaties/ }).click()
  await page.getByRole("link", { name: /Oprit/ }).first().click()
  await page.getByRole("button", { name: "Offerte met link maken (definitief)" }).click()
  await expect(page).toHaveURL(/tab=stukken/)
  const href = (await page.getByRole("link", { name: "Bekijk als klant" }).getAttribute("href"))!
  expect(href).toMatch(/^\/offerte\/[A-Za-z0-9_-]{32}$/)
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
  await kp.getByLabel("Je naam").fill("Test Klant")
  await kp.getByLabel(/Ik ga akkoord/).check()
  await kp.getByRole("button", { name: "Akkoord geven" }).click()
  await expect(kp.getByRole("heading", { name: "Akkoord, dank je wel" })).toBeVisible()
  await klant.close()
  await page.reload()
  await expect(page.getByRole("button", { name: "Akkoord ✓" })).toBeVisible()
  // een verzonnen sleutel geeft niets
  expect((await request.get("/offerte/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA")).status()).toBe(404)
  // weggooien met de prullenbak: pas na het woord "verwijderen", daarna is ook de link weg
  await page.getByRole("button", { name: /^Verwijderen offerte/ }).click()
  const weg = page.getByRole("button", { name: "Weg" })
  await expect(weg).toBeDisabled()
  await page.getByLabel(/Typ verwijderen/).fill("verwijderen")
  await weg.click()
  await expect(page.getByRole("link", { name: "Bekijk als klant" })).toHaveCount(0)
  expect((await request.get(href)).status()).toBe(404)
})

test("vragenlijst: een nieuwe vraag verschijnt in de intake, vervallen haalt hem weg", async ({ page }) => {
  await log(page)
  const vraag = `Ladder mee ${Date.now()}?`
  await page.goto("/dashboard/vragenlijst")
  await page.locator("summary").filter({ hasText: "Meenemen" }).click()
  const meenemen = page.locator("details").filter({ hasText: "Meenemen" })
  await meenemen.getByLabel("Nieuwe vraag").fill(vraag)
  await meenemen.getByRole("button", { name: "Meenemen bewaren" }).click()
  await expect(page.locator("summary").filter({ hasText: "Meenemen" })).toContainText("5 vragen")
  await expect(page.getByLabel(`Vraag: ${vraag}`)).toBeVisible()

  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.goto("/dashboard/klanten?nieuw=1")
  await page.getByLabel("Naam", { exact: true }).fill(`Vragenlijst ${Date.now()}`)
  await page.getByRole("button", { name: "Klant toevoegen" }).click()
  await page.getByRole("navigation", { name: "Klant", exact: true }).getByRole("link", { name: /^Tuinen/ }).click()
  await page.locator('input[name="naam"]').fill("Voortuin")
  await page.getByRole("button", { name: "+ Tuin en opname" }).click()
  await tab(page, /^Meenemen/).click()
  await expect(page.getByRole("group", { name: vraag })).toBeVisible()
  await page.getByRole("group", { name: vraag }).getByRole("button", { name: "Ja" }).click()
  await expect(page.getByRole("status").filter({ hasText: "Bewaard ✓" })).toBeVisible()
  const tuin = page.url()

  await page.goto("/dashboard/vragenlijst")
  await page.locator("summary").filter({ hasText: "Meenemen" }).click()
  const rij = page.locator("details").filter({ hasText: "Meenemen" }).locator("div.border-t").filter({ has: page.getByLabel(`Vraag: ${vraag}`) })
  await rij.getByLabel("Vervallen").check()
  await page.getByRole("button", { name: "Meenemen bewaren" }).click()
  await expect(page.getByText(/vragen in \d+ categorieën, versie/)).toBeVisible()
  await page.goto(tuin)
  await tab(page, /^Meenemen/).click()
  await expect(page.getByRole("group", { name: vraag })).toHaveCount(0)
  // Het antwoord op de vervallen vraag blijft terug te lezen.
  await expect(page.locator("section").filter({ hasText: "Niet in de huidige vragen" })).toContainText(`${vraag}: Ja`)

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
  await expect(page.getByRole("status").filter({ hasText: "Bewaard ✓" })).toBeVisible({ timeout: 20_000 })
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
  await page.getByText("Prijslijst inlezen (CSV)").click()
  await page.getByLabel("CSV-bestand").setInputFiles({ name: "proef.csv", mimeType: "text/csv", buffer: csv("2,28") })
  await page.getByRole("button", { name: "Inlezen" }).click()
  await expect(page.getByRole("status").filter({ hasText: "Klaar" })).toContainText("1 nieuw item, 0 bijgewerkt, 0 ongewijzigd. 1 regel overgeslagen")

  await page.getByLabel("CSV-bestand").setInputFiles({ name: "proef.csv", mimeType: "text/csv", buffer: csv("2,54") })
  await page.getByRole("button", { name: "Inlezen" }).click()
  await expect(page.getByRole("status").filter({ hasText: "Klaar" })).toContainText("0 nieuwe items, 1 bijgewerkt")

  await page.locator('input[name="q"]').fill(`proef banden ${sku}`)
  await page.getByRole("button", { name: "Zoek", exact: true }).click()
  await expect(page.locator("tbody tr")).toHaveCount(1)
  await expect(page.locator("tbody").getByLabel("Inkoop")).toHaveValue("2,54")
  await expect(page.locator("tbody")).toContainText(`PROEF / BANDEN, art. ${sku}`)
  await expect(page.locator("tbody")).toContainText("1 eerdere prijs")
  await expect(page.getByRole("status").filter({ hasText: "items" })).toContainText("1 van")
})

test("opname: beelden uit een video, een voorstel bevestigen zet het antwoord in de intake", async ({ page }) => {
  test.setTimeout(60_000)
  await log(page)
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.goto("/dashboard/klanten?nieuw=1")
  await page.getByLabel("Naam", { exact: true }).fill(`Video Klant ${Date.now()}`)
  await page.getByRole("button", { name: "Klant toevoegen" }).click()
  await page.getByRole("navigation", { name: "Klant", exact: true }).getByRole("link", { name: /^Tuinen/ }).click()
  await page.locator('input[name="naam"]').fill("Achtertuin")
  await page.getByRole("button", { name: "+ Tuin en opname" }).click()
  await expect(page).toHaveURL(/\/tuin\//)
  const [, klantId, tuinId] = page.url().match(/klanten\/([^/]+)\/tuin\/([^/?#]+)/)!

  // Video van 7 seconden: elke 3 seconden een beeld, dus 0:00, 0:03 en 0:06.
  await page.getByLabel("Video").setInputFiles("tests/media/tuin.webm")
  await expect(page.locator('img[src^="/api/crm/foto?id="]')).toHaveCount(3, { timeout: 20_000 })
  for (const t of ["0:00", "0:03", "0:06"]) await expect(page.getByText(`Video ${t}`, { exact: true })).toBeVisible()
  await expect(page.getByRole("button", { name: "Analyseer 3 nieuwe foto's met Claude" })).toBeVisible()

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

  await page.getByRole("button", { name: "Bevestigen" }).click()
  await expect(page.getByText("1 bevestigd")).toBeVisible()
  await expect(page.getByRole("status").filter({ hasText: "Bewaard ✓" })).toBeVisible({ timeout: 10_000 })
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
  await page.getByRole("button", { name: "Klant toevoegen" }).click()
  await page.getByRole("navigation", { name: "Klant", exact: true }).getByRole("link", { name: /^Tuinen/ }).click()
  await page.locator('input[name="naam"]').fill("Terras")
  await page.getByRole("button", { name: "+ Tuin en opname" }).click()
  await tab(page, /^Zones/).click()
  await page.getByRole("button", { name: "+ Zone toevoegen" }).click()
  await page.getByLabel("Lengte").fill("7")
  await page.getByLabel("Breedte").fill("10")
  // De meetstaat rekent meteen mee, zonder herladen.
  await expect(page.getByText("70 m² × 300 mm = 21 m³ vast")).toBeVisible()
  await expect(page.getByRole("status").filter({ hasText: "Bewaard ✓" })).toBeVisible({ timeout: 10_000 })
  await page.getByRole("link", { name: "Zet in calculatie" }).click()
  await expect(page.getByRole("heading", { name: "Nieuwe calculatie" })).toBeVisible()
  const bestrating = page.locator("tbody tr").filter({ has: page.locator('input[value="Bestrating · Zone A"]') })
  await expect(bestrating.getByLabel("Aantal", { exact: true })).toHaveValue("73,5")
  await expect(page.locator('input[value="Opsluitband · Zone A"]')).toBeVisible()

  // Fase 5: planning uit de meetstaat, als werkvolgorde op de offerte.
  await page.getByRole("button", { name: "Planning uit de meetstaat" }).click()
  await expect(page.locator('input[value="Afgraven en grond afvoeren"]')).toBeVisible()
  await expect(page.getByText("21 m³ ÷ 20 m³ per dag")).toBeVisible()
  await page.getByRole("button", { name: "Zet in werkomschrijving" }).click()
  await page.getByRole("button", { name: "Zet in werkomschrijving" }).click()
  const omschrijving = await page.getByLabel(/Wat moet er gebeuren/).inputValue()
  expect(omschrijving.match(/Werkvolgorde:/g)).toHaveLength(1)
  expect(omschrijving).toContain("1. Afgraven en grond afvoeren (1,5 dagen)")
  await page.getByRole("button", { name: /^Bewaar/ }).first().click()
  // Na bewaren gaat het rekenblad naar het vaste adres; de melding kan dan al weg zijn.
  await expect(page).toHaveURL(/\/calculatie\/[0-9a-f-]{36}$/)
  await page.reload()
  await expect(page.locator('input[value="Afgraven en grond afvoeren"]')).toBeVisible()
  const calcUrl = page.url()
  await page.getByRole("button", { name: "Offerte met link maken (definitief)" }).click()
  const href = (await page.getByRole("link", { name: "Bekijk als klant" }).getAttribute("href"))!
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
  await page.getByRole("button", { name: "Klant toevoegen" }).click()
  await expect(page.getByRole("heading", { level: 1, name: naam })).toBeVisible()
  await page.goto(`${page.url().split("?")[0]}?tab=stukken`)
  await page.getByLabel("Waar komt hij uit?").selectOption("")
  await page.getByText("Bij een vrije factuur").click()
  await page.getByLabel("Omschrijving").fill("Snoeiwerk")
  await page.getByLabel("Bedrag (€)").fill("121")
  const nummer = `GR-F // T${Date.now()}`
  await page.getByLabel("Factuurnummer").fill(nummer)
  await page.getByRole("button", { name: "Factuur maken" }).click()
  const link = page.getByRole("link", { name: "Factuur bekijken" })
  await expect(link).toBeVisible()
  const href = (await link.getAttribute("href"))!
  // Mailen opent het mailprogramma met onderwerp en de volledige link.
  const mail = await page.getByRole("link", { name: "Mailen" }).first().getAttribute("href")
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
  await expect(page.getByRole("button", { name: new RegExp(`Factuur ${nummer.replace(/[/]/g, "\\/")} weghalen`) })).toHaveCount(0)
  await page.getByRole("button", { name: "Betaald?" }).click()
  await expect(page.getByRole("button", { name: "Betaald ✓" })).toBeVisible()
  await klant.reload()
  await expect(klant.getByText("Betaald, dank je wel")).toBeVisible()
  await klant.close()
  expect((await page.request.get("/factuur/onzin")).status()).toBe(404)
  // Een klant met een uitgegeven factuur kan ook niet meer weg.
  await page.goto(`${page.url().split("?")[0]}?tab=gegevens`)
  await expect(page.getByText("Heeft facturen, blijft bewaard")).toBeVisible()
  await expect(page.getByRole("button", { name: "Klant verwijderen" })).toHaveCount(0)
})

test("werkbon: maken, de klant tekent op de telefoon, daarna staat hij vast", async ({ page, browser }) => {
  await log(page)
  await page.setViewportSize({ width: 1440, height: 1000 })
  const naam = `Werkbontest ${Date.now()}`
  await page.goto("/dashboard/klanten?nieuw=1")
  await page.getByLabel("Naam", { exact: true }).fill(naam)
  await page.getByRole("button", { name: "Klant toevoegen" }).click()
  await expect(page.getByRole("heading", { level: 1, name: naam })).toBeVisible()
  await page.goto(`${page.url().split("?")[0]}?tab=stukken`)
  await page.getByLabel("Wat is er gedaan?").fill("Keermuur gestort")
  await page.getByLabel("Uren", { exact: true }).fill("6,5")
  await page.getByRole("button", { name: "Werkbon maken" }).click()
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
  await page.getByRole("button", { name: /^Werkbon .* weghalen$/ }).click()
  await expect(page.getByRole("link", { name: "Laten tekenen" })).toHaveCount(0)
  await expect.poll(async () => (await page.request.get(href)).status()).toBe(404)
})

test("klant met dezelfde naam maakt geen tweede kaart", async ({ page }) => {
  await log(page)
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.goto("/dashboard/klanten?nieuw=1")
  await page.getByLabel("Naam", { exact: true }).fill("Noah Goffin")
  await page.getByRole("button", { name: "Klant toevoegen" }).click()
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
    "/dashboard/inkoop",
    "/dashboard/klanten",
    "/dashboard/klanten?weergave=tabel",
    "/dashboard/klanten/clannad-stijn",
    "/dashboard/klanten/clannad-stijn?tab=tuinen",
    "/dashboard/klanten/clannad-stijn?tab=stukken",
    "/dashboard/klanten/clannad-stijn?tab=activiteit",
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
    "/dashboard/links",
  ]
  for (const pad of paden) {
    const r = await page.goto(pad)
    expect(r?.status(), pad).toBe(200)
    await expect(page.locator("h1:visible"), pad).toHaveCount(1)
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), pad).toBe(0)
    await expect(page.getByRole("navigation", { name: "Onderdelen" }).locator('[aria-current="page"]'), pad).toHaveCount(1)
  }
  // donker: dezelfde pagina's, andere tokens (de grond is antraciet, niet wit)
  await page.evaluate(() => localStorage.setItem("gronn-weergave", JSON.stringify({ kleur: "donker" })))
  for (const pad of ["/dashboard", "/dashboard/klanten/clannad-stijn"]) {
    await page.goto(pad)
    const grond = await page.locator(".crm").first().evaluate((e) => getComputedStyle(e).backgroundColor)
    expect(grond, pad).toBe("rgb(33, 37, 41)")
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
  await expect(page.getByRole("option").first()).toContainText("HairDiel")
  await page.keyboard.press("Enter")
  await expect(page).toHaveURL(/\/dashboard\/klanten\/hairdiel$/)
  await expect(page.locator("h1")).toContainText("HairDiel")
  // geen contactgegevens in het zoekvenster
  await page.keyboard.press("ControlOrMeta+k")
  await veld.fill("zzzz-bestaat-niet")
  await expect(page.getByText(/Niets gevonden/)).toBeVisible()
})

test("schil: inklappen blijft bewaard, Grønn opent op de klantkaart met die klant", async ({ page }) => {
  await log(page)
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto("/dashboard/klanten/noah-goffin")
  await page.getByRole("button", { name: "Vraag Grønn over deze klant" }).click()
  const paneel = page.getByRole("complementary", { name: "Grønn" })
  await expect(paneel).toBeVisible()
  await expect(paneel).toContainText("kent deze klant")
  await page.getByRole("button", { name: "Zijbalk inklappen" }).click()
  await page.reload()
  await expect(page.getByRole("button", { name: "Zijbalk uitklappen" })).toBeVisible()
  await expect(page.getByRole("complementary", { name: "Grønn" })).toBeVisible()
})

test("agendalink: zonder de juiste sleutel 404, met de sleutel een agenda", async ({ page, request }) => {
  expect((await request.get("/api/agenda/fout.ics")).status()).toBe(404)
  await log(page)
  await page.goto("/dashboard/planning")
  const link = await page.getByRole("link", { name: "Toevoegen aan Google Agenda" }).getAttribute("href")
  const url = decodeURIComponent(new URL(link!).searchParams.get("cid")!).replace(/^webcal:\/\/[^/]+/, "")
  const r = await request.get(url)
  expect(r.status()).toBe(200)
  expect(await r.text()).toContain("BEGIN:VCALENDAR")
  const apple = await page.getByRole("link", { name: "Toevoegen aan Apple Agenda" }).getAttribute("href")
  expect(apple).toMatch(/^webcal:\/\/[^/]+\/api\/agenda\/[0-9a-f]{40}\.ics$/)
})

test("bord en klantpagina: fase kiezen, volgende stap klaarzetten en afvinken, en Vandaag volgt", async ({ page }) => {
  await log(page)
  await page.setViewportSize({ width: 1440, height: 1000 })
  const naam = `Bordtest ${Date.now()}`
  await page.goto("/dashboard/klanten?nieuw=1")
  await page.getByLabel("Naam", { exact: true }).fill(naam)
  await page.getByLabel("Telefoon", { exact: true }).fill("06 11 22 33 44")
  await page.getByRole("button", { name: "Klant toevoegen" }).click()
  await expect(page.locator("h1")).toHaveText(naam)
  const url = page.url()

  // De volgende stap: alleen die twee velden veranderen, het telefoonnummer blijft.
  await page.getByLabel("Wat ga je doen?").fill("Offerte nabellen")
  await page.getByLabel("Wanneer").fill("2026-01-05")
  await page.getByRole("button", { name: "Zet klaar" }).click()
  await expect(page.getByText(/Te laat, stond op 5 jan/)).toBeVisible()
  await expect(page.getByRole("link", { name: "Bellen" })).toHaveAttribute("href", "tel:0611223344")

  // Op Vandaag staat hij bij Nu doen, met de juiste knop.
  await page.goto("/dashboard")
  const rij = page.getByRole("listitem").filter({ hasText: naam })
  await expect(rij).toContainText("Offerte nabellen")
  await expect(rij.getByRole("link", { name: `Bellen: ${naam}` })).toBeVisible()

  // Op het bord naar een andere fase, zonder slepen.
  await page.goto("/dashboard/klanten")
  await page.getByLabel(`Fase van ${naam}`).selectOption("Offerte")
  await expect(page.getByRole("region", { name: "Offerte" }).getByRole("link", { name: naam })).toBeVisible()

  // Op de klantpagina een fase verder en de stap afvinken; beide staan op de tijdlijn.
  await expect(async () => {
    await page.goto(url)
    await expect(page.getByText("Aanvraag naar Offerte")).toBeVisible({ timeout: 1000 })
  }).toPass()
  await page.getByRole("button", { name: "Zet op Akkoord" }).click()
  await expect(page.getByText("Offerte naar Akkoord")).toBeVisible()
  await page.getByRole("button", { name: "Gedaan" }).click()
  await expect(page.getByText("Gedaan: Offerte nabellen")).toBeVisible()
  await page.goto("/dashboard")
  await expect(page.getByRole("listitem").filter({ hasText: naam })).toHaveCount(0)
})

test("telefoon: balk onderaan, menu onder Meer, pagina's vallen niet van het scherm", async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, baseURL: "http://localhost:3210", serviceWorkers: "block" })
  await ctx.addCookies([{ name: KOEKJE, value: await maakKoekje("hello@gronn.studio"), url: "http://localhost:3210" }])
  const page = await ctx.newPage()
  // De rekentabel heeft sr-only labels; die maakten de hele pagina 830 breed (2 nov 2026).
  await page.goto("/dashboard/prijs")
  expect(await page.evaluate(() => innerWidth)).toBe(390)
  await page.getByRole("button", { name: "Meer", exact: true }).click()
  const menu = page.getByRole("navigation", { name: "Onderdelen" })
  await menu.getByRole("link", { name: "Planning" }).click()
  await expect(page).toHaveURL(/\/dashboard\/planning/)
  await expect(menu).toBeHidden()
  expect(await page.evaluate(() => innerWidth)).toBe(390)
  // Als dialoog: focus erin, Esc sluit en de focus gaat terug naar Meer.
  const knop = page.getByRole("button", { name: "Meer", exact: true })
  await knop.click()
  await expect(page.getByRole("button", { name: "Menu sluiten" })).toBeFocused()
  await page.keyboard.press("Escape")
  await expect(menu).toBeHidden()
  await expect(knop).toBeFocused()
  // Ook als alleen de query verandert (Nieuw → Afspraak op de planning zelf).
  await page.getByRole("button", { name: "Nieuw", exact: true }).click()
  await page.getByRole("link", { name: /Afspraak/ }).click()
  await expect(page).toHaveURL(/nieuw=1/)
  await expect(page.getByRole("dialog")).toHaveCount(0)
  // Open menu en dan breed genoeg voor de zijbalk: het menu gaat dicht, de pagina is niet meer inert.
  await page.getByRole("button", { name: "Meer", exact: true }).click()
  await page.setViewportSize({ width: 1280, height: 844 })
  await expect(page.locator(".crm [inert]")).toHaveCount(0)
  await expect(page.getByRole("dialog")).toHaveCount(0)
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

test("rekenblad: regel naar door klant en terug, verschuiven binnen een deel", async ({ page }) => {
  await log(page)
  await page.goto("/dashboard/prijs")
  const oms = page.locator("input[aria-label=\"Omschrijving\"]") // met catalogus is het een combobox
  const waarden = async () => oms.evaluateAll((l) => l.map((x) => (x as HTMLInputElement).value))
  await oms.first().fill("Tegels eruit halen")
  await page.getByRole("button", { name: "+ Materiaal" }).click()
  await oms.nth(1).fill("Zand")
  await page.getByRole("button", { name: "Door klant" }).first().click()
  await expect(page.getByRole("button", { name: "Terug in de prijs" })).toHaveCount(1)
  expect(await waarden()).toEqual(["Zand", "Tegels eruit halen"])
  // Omhoog springt naar de vorige regel van hetzelfde deel, ook als er een klantregel tussen zit.
  await page.getByRole("button", { name: "+ Materiaal" }).click()
  await oms.nth(1).fill("Grind")
  await page.getByRole("button", { name: "Regel omhoog" }).nth(1).click()
  expect(await waarden()).toEqual(["Grind", "Zand", "Tegels eruit halen"])
  await expect(page.getByRole("button", { name: "Regel omlaag" }).nth(1)).toBeDisabled()
  await page.getByRole("button", { name: "Terug in de prijs" }).click()
  expect(await waarden()).toEqual(["Tegels eruit halen", "Grind", "Zand"])
})

// Het nieuwe dashboard naast het oude (Nick, 23 dec 2026).
test("nieuw dashboard: zonder inlog dicht", async ({ request }) => {
  for (const pad of ["/dashboard/nieuw", "/dashboard/nieuw/klanten", "/dashboard/nieuw/projecten/clannad-stijn"]) {
    const r = await request.get(pad, { maxRedirects: 0 })
    expect(r.status()).toBe(307)
    expect(r.headers().location).toContain("/api/inloggen")
  }
})

test("nieuw dashboard: klant, stap, project en terug naar het oude", async ({ page }) => {
  test.setTimeout(90_000)
  await log(page)
  const naam = `Nieuw Menu ${Date.now()}`
  const menu = page.getByRole("navigation", { name: "Hoofdmenu" })

  // Zonder het nieuwe te openen blijft alles zoals het was.
  await page.goto("/dashboard")
  await expect(menu).toHaveCount(0)

  // Klant erbij, en meteen op de nieuwe klantpagina.
  await page.goto("/dashboard/nieuw/klanten")
  await page.getByRole("button", { name: "Klant erbij" }).click()
  await page.getByLabel("Naam", { exact: true }).fill(naam)
  await page.getByLabel("Wat wil de klant?").fill("Vijver met beekloop")
  await page.getByRole("button", { name: "Opslaan" }).click()
  await expect(page).toHaveURL(/\/dashboard\/nieuw\/klanten\/[0-9a-f-]{36}$/)
  await expect(page.locator("h1")).toHaveText(naam)
  const id = page.url().split("/").at(-1)!

  // Een stap voor vandaag staat op Vandaag, en is daar af te vinken.
  await page.getByRole("button", { name: "Stap erbij" }).click()
  await page.getByLabel("Wat ga je doen?").fill("bellen over de maten")
  await page.getByRole("dialog", { name: "Volgende stap" }).getByLabel("Wanneer").fill(new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Amsterdam" }))
  await page.getByRole("button", { name: "Opslaan" }).click()
  await expect(page.getByText("Bellen over de maten")).toBeVisible()
  await menu.getByRole("link", { name: "Vandaag" }).click()
  await expect(page).toHaveURL(/\/dashboard\/nieuw$/)
  await expect(page.getByText("Bellen over de maten").first()).toBeVisible()
  await page.goto(`/dashboard/nieuw/klanten/${id}`)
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
  await page.goto("/dashboard/nieuw/projecten")
  await page.getByRole("link", { name: new RegExp(naam) }).dragTo(page.getByRole("region", { name: "Gepland" }).getByRole("heading"))
  await expect(page.getByRole("region", { name: "Gepland" }).getByText(naam)).toBeVisible()
  await page.reload()
  await expect(page.getByRole("region", { name: "Gepland" }).getByText(naam)).toBeVisible()

  // Bestaande schermen staan in het nieuwe menu, oude klantlinks gaan naar de nieuwe pagina, tabbladen blijven.
  await page.goto("/dashboard/facturen")
  await expect(menu.getByRole("link", { name: "Geld" })).toHaveAttribute("aria-current", "page")
  await page.goto(`/dashboard/klanten/${id}`)
  await expect(page).toHaveURL(new RegExp(`/dashboard/nieuw/klanten/${id}$`))
  await page.goto(`/dashboard/klanten/${id}?tab=gegevens`)
  await expect(page).toHaveURL(/tab=gegevens/)

  // En weer terug.
  await page.goto("/dashboard/nieuw/instellingen")
  await page.getByRole("button", { name: "Terug naar het oude dashboard" }).click()
  await expect(page).toHaveURL(/\/dashboard$/)
  await expect(menu).toHaveCount(0)
})

test("nieuw dashboard: niets valt van het scherm op de telefoon", async ({ page }) => {
  await log(page)
  await page.setViewportSize({ width: 390, height: 844 })
  for (const pad of ["", "/klanten", "/klanten/clannad-stijn", "/projecten", "/projecten?toon=Lijst", "/projecten/clannad-stijn", "/instellingen"]) {
    await page.goto(`/dashboard/nieuw${pad}`)
    expect(await page.evaluate(() => document.documentElement.scrollWidth), pad).toBeLessThanOrEqual(390)
  }
})
