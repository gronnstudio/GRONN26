import { expect, test } from "./fixtures"
import { KOEKJE, maakKoekje } from "../src/lib/eigenaar"

// Kennismaking als agenda-uitnodiging (11 dec 2026): het dashboard maakt een ondertekende link,
// de klant ziet de kaart en krijgt een geldig .ics. Een zelfgemaakte of aangepaste code geeft 404.
process.env.AUTH_SECRET = "alleen-voor-tests"

test("dashboard maakt een link, de klant zet hem in de agenda", async ({ page, request }) => {
  await page.context().addCookies([{ name: KOEKJE, value: await maakKoekje("hello@gronn.studio"), url: "http://localhost:3210" }])
  await page.goto("/dashboard/uitnodiging?datum=2027-03-29&tijd=10:00&duur=60&plaats=Bij+jou+thuis%2C+Stein")
  const pad = new URL(await page.getByRole("link", { name: "Bekijk wat de klant ziet" }).getAttribute("href") ?? "").pathname
  expect(pad).toMatch(/^\/afspraak\/[\w-]+\.[\w-]+$/)
  await expect(page.getByRole("link", { name: "Deel via WhatsApp" })).toHaveAttribute("href", /^https:\/\/wa\.me\/\?text=/)

  await page.goto(pad)
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Maandag 29 maart, 10:00")
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/)

  const ics = await request.get(`${pad}/agenda.ics`)
  expect(ics.status()).toBe(200)
  expect(ics.headers()["content-type"]).toContain("text/calendar")
  const tekst = await ics.text()
  // 29 maart 2027 is zomertijd: 10:00 in Nederland = 08:00 UTC.
  expect(tekst).toContain("DTSTART:20270329T080000Z")
  expect(tekst).toContain("DTEND:20270329T090000Z")
  expect(tekst).toContain("LOCATION:Bij jou thuis\\, Stein")
  expect(tekst.split("\r\n").every((r) => Buffer.byteLength(r) <= 75)).toBe(true)
})

// Uit de GPT-review van PR #305: zomertijdwissel, backslash in de plaats, lange plaats in
// andere tekens, en een handtekening met tekens van meer dan één byte.
test("randgevallen: tijdwissel, backslash, lange plaats", async ({ page, request }) => {
  await page.context().addCookies([{ name: KOEKJE, value: await maakKoekje("hello@gronn.studio"), url: "http://localhost:3210" }])
  const ics = async (q: string) => {
    await page.goto(`/dashboard/uitnodiging?${q}`)
    const pad = new URL(await page.getByRole("link", { name: "Bekijk wat de klant ziet" }).getAttribute("href") ?? "").pathname
    const r = await request.get(`${pad}/agenda.ics`)
    expect(r.status()).toBe(200)
    return (await r.text()).replace(/\r\n /g, "")
  }
  // 28 maart 2027 01:30 is nog wintertijd (de klok gaat om 02:00 vooruit).
  expect(await ics("datum=2027-03-28&tijd=01:30&duur=30")).toContain("DTSTART:20270328T003000Z")
  expect(await ics(`datum=2027-03-29&tijd=10:00&duur=30&plaats=${encodeURIComponent(String.raw`A\nB`)}`)).toContain(String.raw`LOCATION:A\\nB`)
  expect(await ics(`datum=2027-03-29&tijd=10:00&duur=30&plaats=${encodeURIComponent("界".repeat(80))}`)).toContain(`LOCATION:${"界".repeat(80)}`)
  const raar = encodeURIComponent("é".repeat(16))
  expect((await request.get(`/afspraak/eA.${raar}`)).status()).toBe(404)
  expect((await request.get(`/afspraak/eA.${raar}/agenda.ics`)).status()).toBe(404)
})

test("zonder geldige handtekening geen afspraak, zonder inlog geen link", async ({ request }) => {
  const nep = Buffer.from("2027-01-01|10:00|60|Nep").toString("base64url")
  expect((await request.get(`/afspraak/${nep}.AAAAAAAAAAAAAAAA`)).status()).toBe(404)
  expect((await request.get(`/afspraak/${nep}.AAAAAAAAAAAAAAAA/agenda.ics`)).status()).toBe(404)
  const r = await request.get("/dashboard/uitnodiging?datum=2027-01-01&tijd=10:00&duur=60", { maxRedirects: 0 })
  expect(r.status()).toBe(307)
})
