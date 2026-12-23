import { expect, test } from "./fixtures"
import { dag, hardop, jaOfNee, maakVoorstel, naGreun, vindKlant } from "../src/lib/crm/greun"
import { dagOverzicht } from "../src/lib/crm/context"
import { normaliseer } from "../src/lib/crm/klant"
import { KOEKJE, maakKoekje } from "../src/lib/eigenaar"

// Greun: wat hij klaarzet wordt nagekeken, er gebeurt niets zonder Nick, en het kan terug.
// Claude zelf doet niet mee in de tests: het antwoord van /api/assistent is hier nagemaakt.

process.env.AUTH_SECRET = "alleen-voor-tests"

const klant = (id: string, naam: string, meer = {}) => normaliseer({ id, naam, aangemaakt: "2026-12-01", ...meer })
const KLANTEN = [klant("a", "Familie Jansen"), klant("b", "Jansen Bouw"), klant("c", "Zoë & Bram", { telefoon: "0612345678", email: "zoe@voorbeeld.nl", adres: "Teststraat 1" })]

test("vindt de klant die bedoeld is en vraagt door bij twijfel", () => {
  expect(vindKlant(KLANTEN, "zoe")).toMatchObject({ id: "c" })
  expect(vindKlant(KLANTEN, "Jansen Bouw")).toMatchObject({ id: "b" })
  expect(vindKlant(KLANTEN, "Jansen")).toContain("meer klanten")
  expect(vindKlant(KLANTEN, "Pietersen")).toContain("Geen klant")
})

test("kijkt na wat het model invult", () => {
  expect(maakVoorstel("uren", { datum: "2026-12-23", uren: 3.1, als: "Klus bij klant", klant: "zoe", wat: "Straten" }, KLANTEN)).toMatchObject({ uren: 3, klant: "Zoë & Bram" })
  for (const [soort, d] of [["uren", { datum: "2026-12-23", uren: 40, als: "Klus bij klant" }], ["agenda", { datum: "2026-02-31", wat: "x" }], ["fase", { klant: "zoe", fase: "Betaald" }], ["klant", { naam: "familie jansen" }], ["stap", { klant: "zoe", stap: "Bellen", datum: "morgen" }], ["verwijder", { klant: "zoe" }]] as const)
    expect(typeof maakVoorstel(soort, d, KLANTEN), soort).toBe("string")
  expect(dag("2026-12-31")).toBe("2026-12-31")
})

test("hoort zijn naam, ja en nee", () => {
  expect(naGreun("Hé Greun, zet drie uur op Jansen")).toBe("zet drie uur op Jansen")
  expect(naGreun("Greun")).toBe("")
  expect(naGreun("Het gras is weer groen geworden")).toBeUndefined()
  expect(jaOfNee("Ja, doe maar.")).toBe("ja")
  expect(jaOfNee("Laat maar")).toBe("nee")
  expect(jaOfNee("Ja maar maak er vier uur van")).toBeUndefined()
  expect(hardop("Er staat € 40 open.\n\nLijst")).toBe("Er staat € 40 open.")
})

test("in de prompt staat geen telefoon, mail of adres", () => {
  const t = dagOverzicht([...KLANTEN, klant("d", "Piet", { fase: "Offerte", opvolgen: "2026-01-01", volgende: "Bel 0612345678 of mail piet@voorbeeld.nl", telefoon: "0687654321" })], { aanvragen: [{ id: "1", datum: "2026-12-01T10:00:00Z", naam: "Kees", contact: "0611223344", wat: "Bel mij op 06 11 22 33 44", bron: "Formulier" }], planning: [] }, [])
  expect(t).toContain("Piet")
  expect(t).not.toMatch(/0612345678|0687654321|0611223344|11 22 33|@voorbeeld|Teststraat/)
})

test("spraak: dicht zonder inlog, en zonder sleutel netjes uit", async ({ request }) => {
  for (const r of ["verstaan", "stem"]) expect((await request.post(`/api/assistent/${r}`, { data: { tekst: "x" } })).status()).toBe(401)
  const Cookie = `${KOEKJE}=${await maakKoekje("hello@gronn.studio")}`
  for (const r of ["verstaan", "stem"]) expect((await request.post(`/api/assistent/${r}`, { headers: { Cookie }, data: { tekst: "x" } })).status()).toBe(503)
})

test("Greun zet klaar, Nick bevestigt, en het kan weer terug", async ({ page }) => {
  await page.context().addCookies([{ name: KOEKJE, value: await maakKoekje("hello@gronn.studio"), url: "http://localhost:3210" }])
  const wat = `Schep ophalen ${Date.now()}`
  const vragen: { vraag: string }[] = []
  await page.route("**/api/assistent", async (r) => {
    vragen.push(r.request().postDataJSON())
    await r.fulfill({ json: vragen.length === 1 ? { antwoord: "Dat staat klaar. Klopt het?", voorstellen: [{ soort: "agenda", datum: "2027-01-11", wat }], links: [{ naam: "Agenda", href: "/dashboard/planning" }] } : { antwoord: "Prima." } })
  })
  await page.goto("/dashboard")
  await page.getByLabel("Vraag of vertel Greun iets").fill("Maandag de elfde schep ophalen")
  await page.locator(".greunregel").getByRole("button", { name: "Stuur" }).click()
  const greun = page.getByRole("complementary", { name: "Greun" })
  await expect(greun.getByText(wat)).toBeVisible()

  // Klaargezet is nog niet gedaan.
  const agenda = await page.context().newPage()
  await agenda.goto("/dashboard/planning?maand=2027-01")
  await expect(agenda.getByText(wat)).toHaveCount(0)

  const zeg = async (t: string) => {
    await greun.getByLabel("Typ iets tegen Greun").fill(t)
    await greun.getByRole("button", { name: "Stuur" }).click()
  }
  await zeg("Ja, doe maar")
  await expect(greun.getByText("Gedaan.", { exact: true })).toBeVisible()
  expect(vragen).toHaveLength(1)
  await agenda.reload()
  await expect(agenda.getByText(wat).first()).toBeAttached()

  await greun.getByRole("button", { name: "Maak ongedaan" }).click()
  await expect(greun.getByRole("button", { name: "Doen", exact: true })).toBeVisible()
  await agenda.reload()
  await expect(agenda.getByText(wat)).toHaveCount(0)

  await greun.getByRole("button", { name: "Niet doen" }).click()
  await zeg("Dank je")
  await expect(greun.getByText("Prima.")).toBeVisible()
  // Het gesprek blijft staan na herladen.
  await page.reload()
  await expect(greun.getByText("Prima.")).toBeVisible()
})
