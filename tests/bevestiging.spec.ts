import { expect, test } from "@playwright/test"
import type { Bestelling, Bon } from "../src/lib/beheer/stand"
import { bestelMail, bonMail, lijstMail } from "../src/lib/bevestiging"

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
