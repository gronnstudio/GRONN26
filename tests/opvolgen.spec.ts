import { expect, test } from "./fixtures"
import { moodboardIn, normaliseer, zonderMoodboardlink, type Klant } from "../src/lib/crm/klant"
import { berichtLink, geldPerMaand } from "../src/lib/crm/overzicht"
import { kolomVan, perBron, pijpcijfers, pijpkaarten } from "../src/lib/crm/pijplijn"
import { NAZORG, dagtaken, geopend, metFase } from "../src/lib/crm/werkdag"
import { KOEKJE, maakKoekje } from "../src/lib/eigenaar"

// Niemand valt stil: aanvragen eerst, offertes na drie dagen, klanten zonder stap, en nazorg.

process.env.AUTH_SECRET = "alleen-voor-tests"

const NU = "2026-12-23"
const LEEG = { aanvragen: [], planning: [] }
const klant = (id: string, naam: string, meer: Partial<Klant> = {}) => normaliseer({ id, naam, aangemaakt: "2026-12-01", ...meer })
const offerte = (datum: string) => [{ id: "s", soort: "Offerte" as const, nummer: "T-1", bedrag: 5000, datum }]

test("een nieuwe aanvraag staat boven alles, met een antwoord dat klaarstaat", () => {
  const stand = { planning: [], aanvragen: [{ id: "1", datum: "2026-12-23T08:00:00Z", naam: "Test Aanvraag", contact: "06 12345678", wat: "Vijver" }] }
  const [eerst, tweede] = dagtaken([klant("a", "Test Klant", { volgende: "Bellen", opvolgen: "2026-12-10" })], stand, NU)
  expect(eerst.soort).toBe("aanvraag")
  expect(eerst.bericht?.href).toContain("https://wa.me/31612345678?text=Hoi%20Test")
  expect(tweede.soort).toBe("stap")
})

test("een offerte komt na drie dagen terug, niet eerder", () => {
  const na = (datum: string) => dagtaken([klant("a", "Test Klant", { fase: "Offerte", wat: "vijver", telefoon: "0612345678", stukken: offerte(datum) })], LEEG, NU).map((t) => t.soort)
  expect(na("2026-12-21")).toEqual([])
  expect(na("2026-12-20")).toEqual(["offerte"])
})

test("stille klanten komen onderaan, hooguit drie, het langst stil eerst", () => {
  const stil = [1, 2, 3, 4].map((n) => klant(`s${n}`, `Stil ${n}`, { aangemaakt: `2026-12-0${n}` }))
  const niet = [
    klant("n1", "Net gesproken", { activiteit: [{ id: "g", datum: "2026-12-20T10:00:00Z", wie: "Nick", soort: "Gesprek", tekst: "x" }] }),
    klant("n2", "Heeft een stap", { volgende: "Bellen", opvolgen: "2027-01-10" }),
    klant("n3", "Verloren", { fase: "Verloren" }),
    klant("n4", "Klaar", { fase: "Opgeleverd" }),
  ]
  expect(dagtaken([...niet, ...stil], LEEG, NU).map((t) => t.id)).toEqual(["stil-s1", "stil-s2", "stil-s3"])
})

test("opgeleverd zet nazorg klaar, terug haalt hem weg, een eigen stap blijft staan", () => {
  const k = klant("a", "Test Klant", { fase: "Uitvoering", telefoon: "0612345678" })
  const klaar = metFase(k, "Opgeleverd", NU)
  expect(klaar).toMatchObject({ fase: "Opgeleverd", volgende: NAZORG, opvolgen: "2027-01-06" })
  expect(metFase(klaar, "Uitvoering", NU)).toMatchObject({ volgende: "", opvolgen: "" })
  expect(metFase({ ...k, volgende: "Voegen nalopen" }, "Opgeleverd", NU).volgende).toBe("Voegen nalopen")
  expect(dagtaken([klaar], LEEG, "2027-01-05")).toEqual([])
  const [t] = dagtaken([klaar], LEEG, "2027-01-06", "https://g.page/r/test/review")
  expect(t.kop).toBe("Vraag Test Klant hoe het bevalt")
  expect(decodeURIComponent(t.bericht!.href)).toContain("https://g.page/r/test/review")
})

test("klaar zonder factuur en akkoord zonder dag staan op de lijst", () => {
  const ja = { ...offerte("2026-12-01")[0], rond: true }
  const factuur = { id: "f", soort: "Factuur" as const, nummer: "F-1", bedrag: 2000, datum: "2026-12-20" }
  const klaar = (meer: Partial<Klant>) => dagtaken([klant("a", "Test Klant", { fase: "Opgeleverd", ...meer })], LEEG, NU)
  expect(klaar({ stukken: [ja, factuur] })).toMatchObject([{ soort: "klaar", wat: "€ 3.000 staat nog niet op een factuur" }])
  expect(klaar({ stukken: [ja, { ...factuur, bedrag: 5000 }] })).toEqual([])
  expect(klaar({ stukken: [{ ...ja, archief: true }] })).toEqual([])
  expect(klaar({ fase: "Uitvoering", stukken: [ja] })).toEqual([])

  const akkoord = klant("b", "Test Akkoord", { fase: "Akkoord", stukken: [ja] })
  expect(dagtaken([akkoord], LEEG, NU).map((t) => t.soort)).toEqual(["plannen"])
  expect(dagtaken([akkoord], { aanvragen: [], planning: [{ id: "p", datum: "2027-01-11", wat: "Test Akkoord: start klus" }] }, NU)).toEqual([])
  expect(dagtaken([{ ...akkoord, volgende: "Bellen", opvolgen: "2027-01-04" }], LEEG, NU)).toEqual([])
})

test("een offerte laat zien of de klant hem opende", () => {
  const s = { link: "x", datum: "2027-01-02" }
  expect(geopend(s, "2027-01-05")).toBe("nog niet geopend")
  expect(geopend({ ...s, bekeken: "2027-01-05T09:00:00Z" }, "2027-01-05")).toBe("vandaag geopend")
  expect(geopend({ ...s, bekeken: "2027-01-03T23:30:00Z" }, "2027-01-05")).toBe("geopend op 4 januari")
  // Van oudere offertes en offertes zonder link weten we het niet.
  expect(geopend({ ...s, datum: "2026-12-20" }, "2027-01-05")).toBe("")
  expect(geopend({ datum: "2027-01-02" }, "2027-01-05")).toBe("")
})

test("bericht: mobiel via WhatsApp, vast nummer via mail, anders niets", () => {
  const mail = "test@voorbeeld.nl"
  expect(berichtLink({ telefoon: "+31 6 12345678", email: mail }, "o", "t")?.href).toBe("https://wa.me/31612345678?text=t")
  expect(berichtLink({ telefoon: "046 1234567", email: mail }, "o", "t")?.href).toContain("mailto:test@voorbeeld.nl")
  expect(berichtLink({ telefoon: "via Instagram", email: "" }, "o", "t")).toBeUndefined()
})

test("Overzicht en Instellingen: reviewlink alleen van Google, aanvraag met klaar antwoord", async ({ page }) => {
  await page.context().addCookies([{ name: KOEKJE, value: await maakKoekje("hello@gronn.studio"), url: "http://localhost:3210" }])
  await page.goto("/dashboard/instellingen")
  const veld = page.getByLabel("Link naar je reviews")
  const vorm = page.locator("form").filter({ has: veld })
  await veld.fill("https://voorbeeld.nl/review")
  await vorm.getByRole("button", { name: "Opslaan" }).click()
  await expect(vorm.getByRole("alert")).toContainText("geen link van Google")
  await veld.fill("https://g.page/r/test/review")
  await vorm.getByRole("button", { name: "Opslaan" }).click()
  await expect(page.getByText("Opgeslagen")).toBeVisible()
  await page.reload()
  await expect(veld).toHaveValue("https://g.page/r/test/review")

  const naam = `Snel Antwoord ${Date.now()}`
  await page.goto("/dashboard/aanvragen?nieuw=1")
  await page.getByLabel("Naam", { exact: true }).fill(naam)
  await page.getByLabel("Telefoon of e-mail").fill("0612345678")
  await page.getByRole("button", { name: "Opslaan" }).click()
  await expect(page.getByRole("heading", { name: naam })).toBeVisible()
  await page.goto("/dashboard")
  const bericht = page.getByRole("listitem").filter({ has: page.getByRole("textbox", { name: `Bericht voor ${naam}` }) })
  await expect(bericht.getByRole("link", { name: "Open in WhatsApp" })).toHaveCount(0)
  await bericht.getByRole("button", { name: /^Goedkeuren/ }).click()
  await expect(bericht.getByRole("link", { name: "Open in WhatsApp" })).toHaveAttribute("href", /^https:\/\/wa\.me\/31612345678\?text=/)
})

test("de pijplijn: na de oplevering eerst het geld, dan onderhoud of nazorg, dan van het bord", () => {
  const factuur = (rond: boolean) => [{ id: "f", soort: "Factuur" as const, nummer: "F-1", bedrag: 900, datum: NU, rond }]
  const op = (meer: Partial<Klant>) => klant("a", "Test Klant", { fase: "Opgeleverd", ...meer })
  expect(kolomVan(klant("a", "Test Klant"))).toBe("Kennismaken")
  expect(kolomVan(op({ stukken: factuur(false), tags: ["Onderhoud"], volgende: NAZORG }))).toBe("Betalen")
  expect(kolomVan(op({ stukken: factuur(true), tags: ["onderhoud"], volgende: NAZORG }))).toBe("Onderhoud")
  expect(kolomVan(op({ stukken: factuur(true), volgende: NAZORG }))).toBe("Nazorg")
  expect(kolomVan(op({ stukken: factuur(true) }))).toBeUndefined()
  expect(kolomVan(klant("a", "Test Klant", { fase: "Verloren" }))).toBeUndefined()
})

test("de pijplijn: wat het langst wacht bovenaan, en de cijfers kloppen", () => {
  const l = [
    klant("a", "Anna", { bron: "Google" }),
    klant("b", "Bert", { fase: "Offerte", stukken: offerte(NU), bron: "Google", opvolgen: "2026-12-20" }),
    klant("c", "Cor", { fase: "Uitvoering", stukken: offerte(NU), bron: "Via via" }),
    klant("d", "Dik", { fase: "Verloren" }),
  ]
  expect(pijpkaarten(l).map((k) => k.naam)).toEqual(["Bert", "Anna", "Cor"])
  expect(pijpcijfers(l)).toEqual({ onderweg: 5000, afgesproken: 5000, ja: 1, beslist: 2 })
  expect(perBron(l)).toEqual([{ bron: "Google", n: 2, ja: 0 }, { bron: "Via via", n: 1, ja: 1 }, { bron: "Niet ingevuld", n: 1, ja: 0 }])
})

test("het moodboard uit een aanvraag wordt een knop, en alleen naar deze site", () => {
  const id = "11111111-2222-4333-8444-555555555555"
  const tekst = `Aanvraag via formulier (2026-12-24): Moodboard\nBekijken: https://gronn.studio/api/moodboard?id=${id}\nOp het canvas: https://gronn.studio/moodboard#${id}\n\nWaar ligt de tuin?`
  expect(moodboardIn(tekst)).toBe(`/api/moodboard?id=${id}`)
  expect(moodboardIn(`https://elders.nl/moodboard#${id}`)).toBe(`/moodboard#${id}`)
  expect(moodboardIn("Bekijken: https://elders.nl/api/moodboard?id=x")).toBeUndefined()
  expect(zonderMoodboardlink(tekst)).toBe("Aanvraag via formulier (2026-12-24): Moodboard\n\nWaar ligt de tuin?")
})

test("de pijplijn: wie geen volgende stap heeft valt op, behalve bij een open offerte", () => {
  const l = [
    klant("a", "Anna"),
    klant("b", "Bert", { volgende: "Bellen" }),
    klant("c", "Cor", { fase: "Offerte", stukken: offerte(NU) }),
    klant("d", "Dik", { fase: "Offerte" }),
    klant("e", "Eef", { fase: "Uitvoering" }),
  ]
  expect(pijpkaarten(l).filter((k) => k.vergeten).map((k) => k.naam)).toEqual(["Anna", "Dik"])
})

test("geld per maand: zonder btw, ook over de jaarwisseling, en lege maanden vooraf vallen weg", () => {
  const f = (id: string, bedrag: number, datum: string) => ({ id, soort: "Factuur" as const, nummer: id, bedrag, datum })
  const l = [klant("a", "Anna", { stukken: [f("1", 1210, "2026-12-05"), f("2", 121, "2026-12-31"), f("3", 605, "2027-01-02"), f("4", 999, "2026-01-01")] })]
  expect(geldPerMaand(l, [{ datum: "2026-11-30", bedrag: 25_000 }, { datum: "2027-01-10", bedrag: 60_000 }], "2027-01-15")).toEqual([
    { maand: "2026-11", gefactureerd: 0, inkoop: 250, over: -250 },
    { maand: "2026-12", gefactureerd: 1100, inkoop: 0, over: 1100 },
    { maand: "2027-01", gefactureerd: 500, inkoop: 600, over: -100 },
  ])
  expect(geldPerMaand([], [], "2027-01-15")).toEqual([])
})
