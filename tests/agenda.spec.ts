import { createServer } from "node:http"
import { expect, test } from "./fixtures"
import { leesIcs } from "../src/lib/crm/ics"
import { agendaBestand } from "../src/lib/crm/project"
import { KOEKJE, maakKoekje } from "../src/lib/eigenaar"

// Afspraken met een tijd, en de agenda van de telefoon in het dashboard.

process.env.AUTH_SECRET = "alleen-voor-tests"
const ics = (...v: string[]) => ["BEGIN:VCALENDAR", ...v.flatMap((x, i) => ["BEGIN:VEVENT", ...(x.includes("UID:") ? [] : [`UID:u${i}`]), ...x.split("|"), "END:VEVENT"]), "END:VCALENDAR"].join("\r\n")
const lees = (van: string, tot: string, ...v: string[]) => leesIcs(ics(...v), van, tot).map((a) => [a.datum, a.van, a.tot, a.wat].filter(Boolean).join(" "))

test("agenda lezen: tijden, hele dagen, meerdaags en een andere tijdzone", () => {
  expect(lees("2027-01-01", "2027-01-31",
    "SUMMARY:Tandarts\\, Stein|DTSTART;TZID=Europe/Amsterdam:20270105T093000|DTEND;TZID=Europe/Amsterdam:20270105T101500|BEGIN:VALARM|DTSTART:20270101T000000|SUMMARY:Alarm|END:VALARM",
    "SUMMARY:Bellen|DTSTART:20270106T230000Z|DTEND:20270106T233000Z",
    "SUMMARY:Vrij|DTSTART;VALUE=DATE:20270108|DTEND;VALUE=DATE:20270110",
    "SUMMARY:Feest|DTSTART;TZID=Europe/Amsterdam:20270112T200000|DTEND;TZID=Europe/Amsterdam:20270113T000000",
    "SUMMARY:Lang ver|  haal|DTSTART;VALUE=DATE:20270114",
    "SUMMARY:Weg|STATUS:CANCELLED|DTSTART;VALUE=DATE:20270115",
    "UID:x@gronn.studio|SUMMARY:Eigen|DTSTART;VALUE=DATE:20270116",
  )).toEqual(["2027-01-05 09:30 10:15 Tandarts, Stein", "2027-01-07 00:00 00:30 Bellen", "2027-01-08 Vrij", "2027-01-09 Vrij", "2027-01-12 20:00 Feest", "2027-01-14 Lang ver haal"])
})

test("agenda lezen: herhalen, uitzonderingen en de zomertijd", () => {
  const wk = "SUMMARY:Sport|DTSTART;TZID=Europe/Amsterdam:20270105T190000|DTEND;TZID=Europe/Amsterdam:20270105T200000|RRULE:FREQ=WEEKLY;"
  expect(lees("2027-01-01", "2027-02-28", `${wk}INTERVAL=2;COUNT=3|EXDATE;TZID=Europe/Amsterdam:20270119T190000`)).toEqual(["2027-01-05 19:00 20:00 Sport", "2027-02-02 19:00 20:00 Sport"])
  expect(lees("2027-01-01", "2027-01-31", `${wk}BYDAY=TU,TH;UNTIL=20270114T180000Z`).map((x) => x.slice(8, 10))).toEqual(["05", "07", "12", "14"])
  expect(lees("2027-03-27", "2027-04-07", `${wk}WKST=MO`)).toEqual(["2027-03-30 19:00 20:00 Sport", "2027-04-06 19:00 20:00 Sport"])
  expect(lees("2027-01-01", "2027-01-20", `UID:s|${wk}COUNT=3`, "UID:s|SUMMARY:Sport later|RECURRENCE-ID;TZID=Europe/Amsterdam:20270112T190000|DTSTART;TZID=Europe/Amsterdam:20270113T200000|DTEND;TZID=Europe/Amsterdam:20270113T210000")).toEqual(["2027-01-05 19:00 20:00 Sport", "2027-01-19 19:00 20:00 Sport", "2027-01-13 20:00 21:00 Sport later"])
  const dag = (d: string, r: string) => `SUMMARY:x|DTSTART;VALUE=DATE:${d}|RRULE:${r}`
  expect(lees("2027-01-01", "2027-03-31", dag("20200114", "FREQ=MONTHLY;BYDAY=2TH"))).toEqual(["2027-01-14 x", "2027-02-11 x", "2027-03-11 x"])
  expect(lees("2027-01-01", "2027-02-28", dag("20200131", "FREQ=MONTHLY;BYDAY=MO,TU,WE,TH,FR;BYSETPOS=-1"))).toEqual(["2027-01-29 x", "2027-02-26 x"])
  expect(lees("2027-01-01", "2027-12-31", dag("19800303", "FREQ=YEARLY"))).toEqual(["2027-03-03 x"])
})

test("afspraak met een tijd komt als moment in de agendalink", () => {
  const b = agendaBestand([{ id: "a", titel: "Roy", van: "2027-01-05", tot: "2027-01-05", tijd: "10:00", eind: "11:30" }, { id: "b", titel: "Zomer", van: "2027-07-05", tot: "2027-07-05", tijd: "10:00" }])
  for (const r of ["DTSTART:20270105T090000Z", "DTEND:20270105T103000Z", "DTSTART:20270705T080000Z", "DTEND:20270705T090000Z"]) expect(b).toContain(r)
})

test("inplannen met een tijd, wijzigen, en de telefoonagenda erbij", async ({ page }) => {
  await page.context().addCookies([{ name: KOEKJE, value: await maakKoekje("hello@gronn.studio"), url: "http://localhost:3210" }])
  const merk = `Afspraak ${Date.now()}`
  await page.goto("/dashboard/planning?maand=2027-01&nieuw=2027-01-12")
  const venster = page.getByRole("dialog")
  await venster.getByLabel("Wat en waar").fill(merk)
  await venster.getByLabel("Tot").fill("11:30")
  await venster.getByRole("button", { name: "Opslaan" }).click()
  await expect(venster.getByRole("alert")).toHaveText("Vul ook in hoe laat het begint.")
  await venster.getByLabel("Van", { exact: true }).fill("10:00")
  await venster.getByRole("button", { name: "Opslaan" }).click()
  await expect(venster).toHaveCount(0)
  await page.goto("/dashboard/planning?maand=2027-01")
  await page.locator(".maand").getByRole("button", { name: `10:00 ${merk}` }).click()
  await expect(venster.getByLabel("Tot")).toHaveValue("11:30")
  await venster.getByLabel("Van", { exact: true }).fill("09:15")
  await venster.getByRole("button", { name: "Opslaan" }).click()
  await expect(page.locator(".maand").getByText(`09:15 ${merk}`)).toBeVisible()
  await expect(page.locator(".maand").getByText(merk)).toHaveCount(1)

  const agenda = createServer((_q, r) => void r.end(ics("SUMMARY:Kapper|DTSTART;TZID=Europe/Amsterdam:20270113T140000|DTEND;TZID=Europe/Amsterdam:20270113T143000"))).listen(0)
  const poort = (agenda.address() as { port: number }).port
  await page.getByRole("button", { name: "Mijn iPhone-agenda hier tonen" }).click()
  const veld = venster.getByLabel(/Link van je agenda/)
  await veld.fill("https://voorbeeld.nl/agenda.ics")
  await venster.getByRole("button", { name: "Opslaan" }).click()
  await expect(venster.getByRole("alert")).toContainText("geen agendalink")
  await veld.fill(`webcal://localhost:${poort}/a.ics`)
  await venster.getByRole("button", { name: "Opslaan" }).click()
  await expect(venster).toHaveCount(0)
  await expect(page.locator(".maand").getByText("14:00 Kapper")).toBeVisible()
  // En weer weg: een leeg veld.
  await page.getByRole("button", { name: "Telefoonagenda wijzigen" }).click()
  await veld.fill("")
  await venster.getByRole("button", { name: "Opslaan" }).click()
  await expect(page.locator(".maand").getByText("Kapper")).toHaveCount(0)
  agenda.close()
})
