import { expect, test } from "@playwright/test"
import { gekozenSeizoen, kmVan, letOp, plekVanKlant, seizoenOp, seizoenen, urenIn, vastePrijs } from "../src/lib/crm/dossier"
import { normaliseer, type Dossier, type Klant } from "../src/lib/crm/klant"

const klant = (k: Partial<Klant> = {}, dossier: Partial<Dossier> = {}) => normaliseer({ id: "a", naam: "Test", ...k, dossier: dossier as Dossier })
const offerte = (bedrag: number) => [{ id: "s", soort: "Offerte" as const, nummer: "1", bedrag, datum: "2026-12-01" }]

test("dossier: oude klanten krijgen lege velden en onzin valt weg", () => {
  expect(klant().dossier).toEqual({ dienst: "", groep: "", seizoen: "", doorlichting: 0, verreken: false, beeld: "", akkoord: false, schoon: false, concept: "" })
  expect(klant({}, { dienst: "Iets" as never, seizoen: "Zomer", km: -4 }).dossier).toMatchObject({ dienst: "", seizoen: "" })
  expect(klant({}, { km: -4 }).dossier.km).toBeUndefined()
})

test("afstand: uit de plaats, eigen getal wint, onbekend blijft onbekend", () => {
  expect(kmVan(klant({ plaats: " Beek " }))).toBe(5)
  expect(kmVan(klant({ plaats: "Beek" }, { km: 9 }))).toBe(9)
  expect(kmVan(klant({ plaats: "Nergens" }))).toBeUndefined()
})

test("seizoen: december hoort bij het volgende voorjaar", () => {
  expect([seizoenOp("2026-12-24"), seizoenOp("2027-06-30"), seizoenOp("2027-07-01")]).toEqual(["Voorjaar 2027", "Voorjaar 2027", "Najaar 2027"])
  const keuzes = seizoenen("2026-12-24")
  expect(keuzes).toEqual(["Voorjaar 2027", "Najaar 2027", "Voorjaar 2028", "Najaar 2028"])
  expect(gekozenSeizoen(keuzes, "Voorjaar 2020")).toBe("Voorjaar 2027")
})

test("vaste prijs: doorlichting gaat er alleen boven € 750 af", () => {
  const d = { doorlichting: 19500, verreken: true }
  expect(vastePrijs(klant({ stukken: offerte(7910) }, d))).toEqual({ offerte: 7910, eraf: 195, totaal: 7715 })
  expect(vastePrijs(klant({ stukken: offerte(750) }, d)).eraf).toBe(0)
  expect(vastePrijs(klant({ stukken: offerte(7910) }, { ...d, verreken: false })).eraf).toBe(0)
})

test("let op: ontbrekende stap, afstand en beeld; een nette klant is leeg", () => {
  const k = klant({ fase: "Offerte", plaats: "Venlo", stukken: offerte(1000) }, { beeld: "Echt werk" })
  expect(letOp(k, "2026-12-24")).toEqual(["Geen volgende stap", "Buiten 30 km", "Nog invullen: dienst", "Offerte mist: bodem, water, licht", "Geen toestemming voor foto's", "Locatie zit nog in de foto's"])
  expect(letOp(klant({ fase: "Aanvraag", plaats: "Stein", volgende: "Bellen", opvolgen: "2026-12-24" }, { dienst: "Aanleg" }), "2026-12-24")).toEqual([])
  expect(letOp(klant({ fase: "Aanvraag", plaats: "Stein", volgende: "Bellen", opvolgen: "2026-12-23" }, { dienst: "Aanleg" }), "2026-12-24")).toEqual(["Volgende stap is te laat"])
})

test("plek en uren: lopend werk gaat voor onderhoud, en alleen afgesproken werk telt", () => {
  expect(plekVanKlant(klant({ fase: "Opgeleverd", tags: ["onderhoud"] }))).toBe("Onderhoud")
  expect(plekVanKlant(klant({ fase: "Akkoord", tags: ["onderhoud"] }))).toBe("Aanleg")
  expect(plekVanKlant(klant({ fase: "Verloren", tags: ["onderhoud"] }))).toBeUndefined()
  expect(urenIn([klant({ fase: "Offerte" }, { dienst: "Aanleg", seizoen: "Voorjaar 2027" })], "Voorjaar 2027")).toEqual({ Ontwerp: 0, Aanleg: 0, Onderhoud: 0 })
})
