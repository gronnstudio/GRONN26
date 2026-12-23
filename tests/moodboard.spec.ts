import { readFileSync } from "node:fs"
import { jsPDF } from "jspdf"
import { expect, test, type Page } from "./fixtures"
import { KOEKJE, maakKoekje } from "../src/lib/eigenaar"
import { alsTekst, schoneAntwoorden } from "../src/lib/data/moodboard-vragen"

// /moodboard: foto's en notities op een canvas, bewaard in de browser, en als één JPG verstuurd.
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAHgAAABQCAIAAABd+SbeAAAAzElEQVR4nO3QQRHAIADAMEDmRPBG/lSsPJYo6HWe/Qy+t24H/IXREaMjRkeMjhgdMTpidMToiNERoyNGR4yOGB0xOmJ0xOiI0RGjI0ZHjI4YHTE6YnTE6IjREaMjRkeMjhgdMTpidMToiNERoyNGR4yOGB0xOmJ0xOiI0RGjI0ZHjI4YHTE6YnTE6IjREaMjRkeMjhgdMTpidMToiNERoyNGR4yOGB0xOmJ0xOiI0RGjI0ZHjI4YHTE6YnTE6IjREaMjRkeMjhgdMTryAr2+AeAu9vpsAAAAAElFTkSuQmCC", "base64")

process.env.AUTH_SECRET = "alleen-voor-tests" // dezelfde als in playwright.config.ts

async function metTweeFotos(page: Page) {
  await page.goto("/moodboard")
  await expect(page.locator(".mb-leeg")).toBeVisible()
  await page.locator('.mb-balk input[type="file"]').setInputFiles([
    { name: "schutting.png", mimeType: "image/png", buffer: PNG },
    { name: "terras.png", mimeType: "image/png", buffer: PNG },
  ])
  await expect(page.locator(".mb-foto")).toHaveCount(2)
}

test("moodboard: verslepen en notitie blijven bewaard na herladen", async ({ page }) => {
  await metTweeFotos(page)
  const foto = page.locator(".mb-foto").first()
  const voor = (await foto.boundingBox())!
  await page.mouse.move(voor.x + 40, voor.y + 40)
  await page.mouse.down()
  await page.mouse.move(voor.x + 100, voor.y + 90, { steps: 4 })
  await page.mouse.up()
  const na = (await foto.boundingBox())!
  expect(na.x - voor.x).toBeCloseTo(60, 0)
  expect(na.y - voor.y).toBeCloseTo(50, 0)
  await page.getByRole("button", { name: "Notitie", exact: true }).click()
  await page.keyboard.type("Poort zonder kier")
  await page.keyboard.press("Escape")
  await page.waitForTimeout(800)
  await page.reload()
  await expect(page.locator(".mb-foto")).toHaveCount(2)
  await expect(page.getByRole("group", { name: "Notitie: Poort zonder kier" })).toBeVisible()
})

test("moodboard: weghalen met het toetsenbord en terugzetten", async ({ page }) => {
  await metTweeFotos(page)
  await page.locator(".mb-foto").first().focus()
  await page.keyboard.press("Delete")
  await expect(page.locator(".mb-foto")).toHaveCount(1)
  await page.getByRole("button", { name: "Zet terug" }).click()
  await expect(page.locator(".mb-foto")).toHaveCount(2)
})

test("moodboard: versturen bewaart een JPG die alleen de eigenaar ziet, en geeft de eigenaar hetzelfde canvas", async ({ page, request, browser }) => {
  let mail = ""
  await page.route("**/formsubmit.co/**", (r) => {
    mail = r.request().postData() ?? ""
    return r.fulfill({ status: 200, body: "{}" })
  })
  await metTweeFotos(page)
  await page.getByRole("button", { name: "Verstuur moodboard" }).click()
  await expect(page.locator('[aria-invalid="true"]')).toHaveCount(2)
  await page.getByLabel("Naam").fill("Test")
  await page.getByLabel("E-mail of telefoon").fill("test@example.com")
  await page.getByRole("button", { name: "Verstuur moodboard" }).click()
  await expect(page.getByRole("heading", { name: "Je moodboard is verstuurd" })).toBeVisible()
  await expect.poll(() => mail).toContain("/api/moodboard?id=")
  const id = /id=([0-9a-f-]{36})/.exec(mail)![1]
  expect((await request.get(`/api/moodboard?id=${id}`)).status()).toBe(401)
  expect((await request.get(`/api/moodboard?id=${id}`, { headers: { "sec-fetch-dest": "document" }, maxRedirects: 0 })).status()).toBe(401)

  // de eigenaar opent de link uit de mail en komt op hetzelfde bord; als plaatje blijft het de JPG
  const cookie = `${KOEKJE}=${await maakKoekje("hello@gronn.studio")}`
  expect((await request.get(`/api/moodboard?id=${id}`, { headers: { cookie } })).headers()["content-type"]).toBe("image/jpeg")
  const open = await request.get(`/api/moodboard?id=${id}`, { headers: { cookie, "sec-fetch-dest": "document" }, maxRedirects: 0 })
  expect(open.status()).toBe(307)
  const sleutel = /#([0-9a-f-]{36})$/.exec(open.headers().location)![1]
  expect(mail).not.toContain(sleutel)
  const vanNick = await browser.newContext({ serviceWorkers: "block" })
  const nick = await vanNick.newPage()
  await nick.goto(`/moodboard#${sleutel}`)
  await expect(nick.locator(".mb-foto")).toHaveCount(2)
  await vanNick.close()
})

test("moodboard: lukt online bewaren niet, dan komt een bord met alleen foto's toch aan", async ({ page }) => {
  await page.route("**/formsubmit.co/**", (r) => r.fulfill({ status: 200, body: "{}" }))
  await page.route("**/api/moodboard/bord", (r) => r.fulfill({ status: 502, body: "{}" }))
  await metTweeFotos(page)
  await page.getByLabel("Naam").fill("Test")
  await page.getByLabel("E-mail of telefoon").fill("test@example.com")
  await page.getByRole("button", { name: "Verstuur moodboard" }).click()
  await expect(page.getByRole("heading", { name: "Je moodboard is verstuurd" })).toBeVisible()
})

test("moodboard-API weigert een bestand dat geen JPG is", async ({ request }) => {
  const r = await request.post("/api/moodboard", { multipart: { naam: "Test", contact: "test@example.com", bord: { name: "x.jpg", mimeType: "image/jpeg", buffer: Buffer.from("<svg/>") } } })
  expect(r.status()).toBe(400)
})

test("moodboard: online bewaren geeft een link die op een ander apparaat opent, en overschrijft niets stil", async ({ page, browser }) => {
  await metTweeFotos(page)
  await page.getByRole("button", { name: "Bewaar online" }).click()
  await expect(page.getByText("Je moodboard staat online.")).toBeVisible()
  const link = page.url()
  expect(link).toMatch(/\/moodboard#[0-9a-f-]{36}$/)

  const anderApparaat = await browser.newContext({ serviceWorkers: "block" })
  const ander = await anderApparaat.newPage()
  await ander.goto(link)
  await expect(ander.locator(".mb-foto")).toHaveCount(2)
  await ander.locator(".mb-foto").first().focus()
  await ander.keyboard.press("Delete")
  await ander.getByRole("button", { name: "Bewaar online" }).click()
  await expect(ander.getByText("Je moodboard staat online.")).toBeVisible()

  // het eerste apparaat heeft nog de oude versie en wijzigt die
  await page.locator(".mb-foto").first().focus()
  await page.keyboard.press("ArrowRight")
  await expect(page.getByText("Je laatste wijzigingen staan nog niet online.")).toBeVisible()
  await page.getByRole("button", { name: "Bewaar online" }).click()
  await page.getByRole("button", { name: "Open die versie" }).click()
  await expect(page.locator(".mb-foto")).toHaveCount(1)
  await anderApparaat.close()
})

test("moodboard: een link opent zonder het bord te wissen dat hier al stond", async ({ page }) => {
  await metTweeFotos(page)
  await page.waitForTimeout(800)
  await page.goto("about:blank")
  await page.goto(`/moodboard#${crypto.randomUUID()}`)
  await expect(page.getByText("Dit moodboard staat niet meer online")).toBeVisible()
  await expect(page.locator(".mb-foto")).toHaveCount(2)
})

test("moodboard-API: zonder sleutel niets, en geen foto die geen JPG is", async ({ request }) => {
  expect((await request.get("/api/moodboard/bord")).status()).toBe(404)
  const { sleutel } = await (await request.post("/api/moodboard/bord")).json()
  const headers = { "x-moodboard": sleutel }
  const foto = crypto.randomUUID()
  expect((await request.put(`/api/moodboard/bord?foto=${foto}`, { headers, data: Buffer.from("<svg/>") })).status()).toBe(400)
  const r = await request.put("/api/moodboard/bord", { headers, data: { versie: 0, stukken: [{ id: foto, soort: "foto", x: 0, y: 0, b: 10, h: 10 }] } })
  expect(r.status()).toBe(422)
  expect((await r.json()).ontbreekt).toEqual([foto])
  expect((await request.put("/api/moodboard/bord", { headers, data: { versie: 0, stukken: [{ id: "../x", soort: "foto", x: 0, y: 0, b: 10, h: 10 }] } })).status()).toBe(400)
})

test("moodboard: zolang een online bord nog laadt, valt er niets toe te voegen dat daarna verdwijnt", async ({ page }) => {
  await metTweeFotos(page)
  await page.getByRole("button", { name: "Bewaar online" }).click()
  await expect(page.getByText("Je moodboard staat online.")).toBeVisible()
  let laatDoor = () => {}
  const wacht = new Promise<void>((klaar) => (laatDoor = klaar))
  await page.route("**/api/moodboard/bord", async (r) => {
    await wacht
    await r.continue()
  })
  await page.reload()
  await expect(page.getByText("Moodboard openen")).toBeVisible()
  const notitie = page.getByRole("button", { name: "Notitie", exact: true })
  await expect(notitie).toBeDisabled()
  await expect(page.getByRole("button", { name: "Foto, video of pdf" })).toBeDisabled()
  laatDoor()
  await expect(page.locator(".mb-foto")).toHaveCount(2)
  await expect(notitie).toBeEnabled()
})

function pdfMet(paginas: number) {
  const pdf = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" })
  for (let n = 1; n <= paginas; n++) {
    if (n > 1) pdf.addPage()
    pdf.setFillColor(20, 20, 20).rect(0, 0, 148, 210, "F")
    pdf.text(`Plattegrond ${n}`, 200, 100)
  }
  return Buffer.from(pdf.output("arraybuffer"))
}

test("moodboard: elke pagina van een pdf komt als afbeelding op het bord", async ({ page }) => {
  await page.goto("/moodboard")
  await expect(page.locator(".mb-leeg")).toBeVisible()
  const kiezer = page.locator('.mb-balk input[type="file"]')
  await kiezer.setInputFiles({ name: "plan.pdf", mimeType: "application/pdf", buffer: pdfMet(2) })
  await expect(page.locator(".mb-foto")).toHaveCount(2)
  await expect(page.getByRole("group", { name: "plan.pdf, pagina 2" })).toBeVisible()
  // linkerhelft zwart, rechterhelft wit: de pagina is echt getekend, liggend en op volle maat
  const beeld = await page.locator(".mb-foto img").first().evaluate((img: HTMLImageElement) => {
    const c = Object.assign(document.createElement("canvas"), { width: img.naturalWidth, height: img.naturalHeight }).getContext("2d")!
    c.drawImage(img, 0, 0)
    return { b: img.naturalWidth, links: c.getImageData(200, 200, 1, 1).data[0], rechts: c.getImageData(1700, 200, 1, 1).data[0] }
  })
  expect(beeld.b).toBe(1800)
  expect(beeld.links).toBeLessThan(40)
  expect(beeld.rechts).toBeGreaterThan(240)

  await kiezer.setInputFiles({ name: "lang.pdf", mimeType: "application/pdf", buffer: pdfMet(12) })
  await expect(page.locator(".mb-foto")).toHaveCount(12)
  await expect(page.getByText("de eerste 10 pagina's")).toBeVisible()
  await kiezer.setInputFiles({ name: "kapot.pdf", mimeType: "application/pdf", buffer: Buffer.from("geen pdf") })
  await expect(page.getByText("Niet elk bestand kon worden geopend")).toBeVisible()
})

test("moodboard: de wasm-bestanden van pdf.js horen bij de geïnstalleerde versie", () => {
  for (const f of ["jbig2.wasm", "openjpeg.wasm", "qcms_bg.wasm"]) expect(readFileSync(`public/pdfjs/${f}`).equals(readFileSync(`node_modules/pdfjs-dist/wasm/${f}`))).toBe(true)
})

test("moodboard: het canvas rechtsonder groter slepen, en dat blijft zo", async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 900 })
  await page.goto("/moodboard")
  await expect(page.locator(".mb-leeg")).toBeVisible()
  const bord = page.locator(".mb-bord")
  const hoek = page.getByRole("button", { name: "Canvas groter of kleiner maken" })
  const voor = (await bord.boundingBox())!
  const h = (await hoek.boundingBox())!
  await page.mouse.move(h.x + 20, h.y + 20)
  await page.mouse.down()
  await page.mouse.move(h.x + 80, h.y - 40, { steps: 4 })
  await page.waitForTimeout(100)
  await page.mouse.up()
  const na = (await bord.boundingBox())!
  expect(na.width - voor.width).toBeCloseTo(60, 0)
  expect(voor.height - na.height).toBeCloseTo(60, 0)
  await hoek.press("ArrowDown")
  await hoek.press("ArrowDown")
  expect((await bord.boundingBox())!.height).toBeCloseTo(voor.height + 20, 0)
  await page.reload()
  await expect.poll(async () => Math.round((await bord.boundingBox())!.width - voor.width)).toBe(60)
  // op een smaller venster valt het canvas niet van het scherm
  await page.setViewportSize({ width: 390, height: 844 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
})

test("moodboard: een video speelt op het bord, ook op een ander apparaat, en versturen stuurt de link mee", async ({ page, browser }) => {
  test.setTimeout(90_000)
  let mail = ""
  await page.route("**/formsubmit.co/**", (r) => {
    mail = r.request().postData() ?? ""
    return r.fulfill({ status: 200, body: "{}" })
  })
  let aanvraag = ""
  page.on("request", (r) => {
    if (r.method() === "POST" && r.url().endsWith("/api/moodboard")) aanvraag = r.postDataBuffer()?.toString("latin1") ?? ""
  })
  await page.goto("/moodboard")
  await expect(page.locator(".mb-leeg")).toBeVisible()
  await page.locator('.mb-balk input[type="file"]').setInputFiles("tests/bestanden/tuin.webm")
  await expect(page.locator(".mb-video")).toHaveCount(1, { timeout: 30_000 })

  // na herladen komt de film uit de browser
  await page.waitForTimeout(800)
  await page.reload()
  await page.getByRole("button", { name: "Speel video af" }).click()
  await expect.poll(() => page.locator(".mb-video video").evaluate((v: HTMLVideoElement) => v.currentTime)).toBeGreaterThan(0)

  await page.getByLabel("Naam").fill("Test")
  await page.getByLabel("E-mail of telefoon").fill("test@example.com")
  await page.getByRole("button", { name: "Verstuur moodboard" }).click()
  await expect(page.getByRole("heading", { name: "Je moodboard is verstuurd" })).toBeVisible({ timeout: 20_000 })
  const link = page.url()
  const sleutel = /#([0-9a-f-]{36})$/.exec(link)![1]
  expect(aanvraag).toContain(sleutel)
  // de geheime link staat alleen in het dashboard, niet in de mail via FormSubmit
  await expect.poll(() => mail).toContain("/api/moodboard?id=")
  expect(mail).not.toContain(sleutel)

  const anderApparaat = await browser.newContext({ serviceWorkers: "block" })
  const ander = await anderApparaat.newPage()
  await ander.goto(link)
  await ander.getByRole("button", { name: "Speel video af" }).click()
  await expect.poll(() => ander.locator(".mb-video video").evaluate((v: HTMLVideoElement) => v.currentTime)).toBeGreaterThan(0)
  await anderApparaat.close()
})

test("moodboard: een video die de browser niet kent geeft een uitleg", async ({ page }) => {
  await page.goto("/moodboard")
  await expect(page.locator(".mb-leeg")).toBeVisible()
  await page.locator('.mb-balk input[type="file"]').setInputFiles({ name: "oud.avi", mimeType: "video/x-msvideo", buffer: Buffer.from("RIFF0000AVI LIST") })
  await expect(page.getByText("Deze video kan je browser niet omzetten.")).toBeVisible()
  await expect(page.locator(".mb-video")).toHaveCount(0)
})

test("moodboard-API: een film alleen in genummerde delen die als mp4 beginnen", async ({ request }) => {
  const { sleutel } = await (await request.post("/api/moodboard/bord")).json()
  const headers = { "x-moodboard": sleutel }
  const id = crypto.randomUUID()
  const zet = async (deel: string, data: Buffer) => (await request.put(`/api/moodboard/bord?foto=${id}-${deel}`, { headers, data })).status()
  expect(await zet("0", Buffer.from("<html></html>"))).toBe(400)
  expect(await zet("15", Buffer.from("x"))).toBe(400)
  expect(await zet("0", Buffer.from("\0\0\0\x18ftypisom"))).toBe(200)
  const stuk = (delen: number) => ({ versie: 0, stukken: [{ id, soort: "video", x: 0, y: 0, b: 10, h: 10, delen }] })
  const r = await request.put("/api/moodboard/bord", { headers, data: stuk(2) })
  expect((await r.json()).ontbreekt).toEqual([id, `${id}-1`])
  expect((await request.put("/api/moodboard/bord", { headers, data: stuk(16) })).status()).toBe(400)
})

test("moodboard: antwoorden op de vragen blijven bij het bord, ook online, en komen niet in de mail", async ({ page, browser }) => {
  let mail = ""
  await page.route("**/formsubmit.co/**", (r) => {
    mail = r.request().postData() ?? ""
    return r.fulfill({ status: 200, body: "{}" })
  })
  let aanvraag = ""
  page.on("request", (r) => {
    if (r.method() === "POST" && r.url().endsWith("/api/moodboard")) aanvraag = r.postDataBuffer()?.toString("utf8") ?? ""
  })
  await metTweeFotos(page)
  await page.getByLabel("Wat stoort je nu het meest?").fill("De klimop")
  await page.waitForTimeout(800)
  await page.reload()
  await expect(page.getByLabel("Wat stoort je nu het meest?")).toHaveValue("De klimop")
  await expect(page.getByText("1 van 7 ingevuld")).toBeVisible()

  await page.getByRole("button", { name: "Bewaar online" }).click()
  await expect(page.getByText("Je moodboard staat online.")).toBeVisible()
  await page.getByText("Je wensen").click()
  await page.getByLabel("Wat wil je juist niet?").fill("Grind")
  await expect(page.getByText("Je laatste wijzigingen staan nog niet online.")).toBeVisible()
  await page.getByRole("button", { name: "Bewaar online" }).click()
  await expect(page.getByText("Je moodboard staat online.")).toBeVisible()

  const anderApparaat = await browser.newContext({ serviceWorkers: "block" })
  const ander = await anderApparaat.newPage()
  await ander.goto(page.url())
  await expect(ander.getByLabel("Wat stoort je nu het meest?")).toHaveValue("De klimop")
  await ander.getByText("Je wensen").click()
  await expect(ander.getByLabel("Wat wil je juist niet?")).toHaveValue("Grind")
  await anderApparaat.close()

  // een leeg gelaten vraag houdt niets tegen
  await page.getByLabel("Naam").fill("Test")
  await page.getByLabel("E-mail of telefoon").fill("test@example.com")
  await page.getByRole("button", { name: "Verstuur moodboard" }).click()
  await expect(page.getByRole("heading", { name: "Je moodboard is verstuurd" })).toBeVisible()
  expect(aanvraag).toContain("De klimop")
  await expect.poll(() => mail).toContain("/api/moodboard?id=")
  expect(mail).not.toContain("De klimop")
})

test("moodboard: alleen bekende vragen met een antwoord gaan mee", () => {
  const a = schoneAntwoorden({ stoort: " De klimop ", niet: "", vreemd: "x", zon: 5 })
  expect(a).toEqual({ stoort: "De klimop" })
  expect(alsTekst(a)).toBe("Wat stoort je nu het meest?\nDe klimop")
})

test("moodboard: een online bewaard bord staat in het dashboard, een ouder bord zonder die melding niet", async ({ page, request, browser }) => {
  const oud = (await (await request.post("/api/moodboard/bord")).json()).sleutel as string
  const notitie = { id: crypto.randomUUID(), soort: "notitie", x: 0, y: 0, b: 240, h: 58, tekst: "Van voor de melding" }
  expect((await request.put("/api/moodboard/bord", { headers: { "x-moodboard": oud }, data: { versie: 0, stukken: [notitie] } })).ok()).toBe(true)

  await metTweeFotos(page)
  await expect(page.getByText("Dan kan ik het ook bekijken.")).toBeVisible()
  await page.getByRole("button", { name: "Bewaar online" }).click()
  await expect(page.getByText("Je moodboard staat online.")).toBeVisible()
  const sleutel = /#([0-9a-f-]{36})$/.exec(page.url())![1]

  const vanNick = await browser.newContext({ serviceWorkers: "block" })
  await vanNick.addCookies([{ name: KOEKJE, value: await maakKoekje("hello@gronn.studio"), url: "http://localhost:3210" }])
  const nick = await vanNick.newPage()
  await nick.goto("/dashboard/aanvragen")
  await expect(nick.locator(`a[href="/moodboard#${oud}"]`)).toHaveCount(0)
  const [bord] = await Promise.all([vanNick.waitForEvent("page"), nick.locator(`a[href="/moodboard#${sleutel}"]`).click()])
  await expect(bord.locator(".mb-foto")).toHaveCount(2)

  // bewaart de klant opnieuw, dan ziet Nick die versie
  await page.locator(".mb-foto").first().focus()
  await page.keyboard.press("Delete")
  await page.getByRole("button", { name: "Bewaar online" }).click()
  await expect(page.getByText("Je moodboard staat online.")).toBeVisible()
  await bord.reload()
  await expect(bord.locator(".mb-foto")).toHaveCount(1)
  await vanNick.close()
})
