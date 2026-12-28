import { existsSync } from "node:fs"
import { expect, test } from "@playwright/test"
import type { Bestelling, Bon, Lid } from "../src/lib/beheer/stand"
import { AFMELDEN, bestelMail, bonMail, lezersMail, lidGestoptMail, lidMail, lijstMail } from "../src/lib/bevestiging"
import { jaarLater, terugBijOpzeggen } from "../src/lib/data/maandmail"
import { MAILS } from "../src/lib/data/mailing"

const bon: Bon = { id: "a-b", nummer: "GR-2026-0009", datum: "2026-12-28", geldigTot: "2028-12-28", bedrag: 100, voor: "Robin", van: "Sam", boodschap: "", naam: "Sam de Tester", email: "sam@example.com", status: "betaald" }

test("de mail bij een cadeaubon draagt de bon, het bedrag en de bedenktijd", () => {
  const m = bonMail(bon)
  expect(m.aan).toBe("sam@example.com")
  expect(m.onderwerp).toBe("Je cadeaubon voor Robin staat klaar")
  for (const t of [m.html, m.tekst]) {
    expect(t).toContain("Hoi Sam, dank je wel!")
    expect(t).toContain("https://gronn.studio/tuinen/cadeaubon/bon?b=a-b")
    expect(t).toContain("GR-2026-0009")
    expect(t).toContain("28 december 2028")
    expect(t).toContain("veertien dagen")
  }
  expect(m.tekst).toContain("Betaald: €100")
  expect(bonMail({ ...bon, adres: "Teststraat, Stein" }).tekst).toContain("Betaald: €110")
})

test("de mail bij een borderpakket noemt wat er besteld is", () => {
  const b: Bestelling = { id: "c", datum: "2026-12-28", pakket: "inheemse", maat: 5, soort: "opgestuurd", bedrag: 150, naam: "Sam", email: "sam@example.com", telefoon: "0", adres: "Teststraat, Stein", status: "betaald" }
  expect(bestelMail(b).tekst).toContain("over de levering")
  expect(bestelMail(b).tekst).toContain("Betaald, incl. btw: €150")
  expect(bestelMail({ ...b, soort: "aangeplant" }).tekst).toContain("over de plantdag")
})

test("wat een koper typt wordt nooit opmaak of een extra regel in het onderwerp", () => {
  const m = bonMail({ ...bon, voor: '<img src=x onerror="a">\nBcc: iemand' })
  expect(m.html).not.toContain("<img src=x")
  expect(m.onderwerp).not.toContain("\n")
})

test("de mail voor de mailinglijst heeft één knop en geen bonregels", () => {
  const m = lijstMail("sam@example.com", "abc.def")
  expect(m.html).toContain("https://gronn.studio/api/mailinglijst?s=abc.def")
  expect(m.tekst).toContain("Ja, meld me aan: https://gronn.studio/api/mailinglijst?s=abc.def")
  expect(m.tekst).toContain("zeven dagen")
  expect(m.html + m.tekst).not.toContain("herroeping")
})

test("mailinglijst: een verzonnen link zet niemand op de lijst", async ({ page }) => {
  for (const s of ["", "abc", "abc.def"]) {
    await page.goto(`/api/mailinglijst?s=${s}`)
    await expect(page).toHaveURL(/\/mailinglijst\?stand=(verlopen|mislukt)$/)
  }
})

const lid: Lid = { id: "l-1", datum: "2027-01-10T09:00:00Z", naam: "Sam de Tester", email: "sam@example.com", klant: "cst_1", mollie: "tr_1", betaald: ["tr_1"], tot: "2028-01-10", status: "actief" }

test("maandmail: de welkomstmail noemt de prijs, de volgende incasso en hoe je opzegt", () => {
  const t = lidMail(lid).tekst
  for (const x of ["€12", "10 januari 2028", "https://gronn.studio/maandmail/lid?l=l-1", "Opzeggen", "veertien dagen"]) expect(t).toContain(x)
  expect(lidGestoptMail(lid).tekst).toContain("tot en met 10 januari 2028")
  expect(lidGestoptMail({ ...lid, terug: 12 }).tekst).toContain("€12 terug")
})

test("maandmail: wat je terugkrijgt bij opzeggen", () => {
  expect(jaarLater("2028-02-29")).toBe("2029-03-01")
  expect(terugBijOpzeggen("2027-01-10", "2028-01-10", "2027-01-24")).toBe(12) // bedenktijd
  expect(terugBijOpzeggen("2027-01-10", "2028-01-10", "2027-01-25")).toBe(0) // rest van het eerste jaar
  expect(terugBijOpzeggen("2027-01-10", "2029-01-10", "2028-01-10")).toBe(12)
  expect(terugBijOpzeggen("2027-01-10", "2029-01-10", "2028-07-11")).toBe(5)
  expect(terugBijOpzeggen("2027-01-10", "2029-01-10", "2028-12-20")).toBe(0)
})

test("mailing: elke gratis mail verwijst naar de maandmail en de shop, een betaalde niet", () => {
  expect(new Set(MAILS.map((m) => m.id)).size).toBe(MAILS.length)
  for (const m of MAILS) {
    const { html, tekst } = lezersMail(m)
    const fotos = [...html.matchAll(/brand\/mail\/foto\/([\w-]+\.jpg)/g)].map((f) => f[1])
    expect(fotos.length, m.id).toBeGreaterThan(1)
    for (const f of fotos) expect(existsSync(`public/brand/mail/foto/${f}`), f).toBe(true)
    for (const t of [html, tekst]) {
      expect(t).toContain(AFMELDEN)
      for (const pad of ["https://gronn.studio/maandmail", "https://gronn.studio/shop"]) expect(t.includes(pad), `${m.id} ${pad}`).toBe(m.lijst === "Mailinglijst")
    }
  }
})
