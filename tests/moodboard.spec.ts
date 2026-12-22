import { expect, test, type Page } from "./fixtures"

// /moodboard: foto's en notities op een canvas, bewaard in de browser, en als één JPG verstuurd.
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAHgAAABQCAIAAABd+SbeAAAAzElEQVR4nO3QQRHAIADAMEDmRPBG/lSsPJYo6HWe/Qy+t24H/IXREaMjRkeMjhgdMTpidMToiNERoyNGR4yOGB0xOmJ0xOiI0RGjI0ZHjI4YHTE6YnTE6IjREaMjRkeMjhgdMTpidMToiNERoyNGR4yOGB0xOmJ0xOiI0RGjI0ZHjI4YHTE6YnTE6IjREaMjRkeMjhgdMTpidMToiNERoyNGR4yOGB0xOmJ0xOiI0RGjI0ZHjI4YHTE6YnTE6IjREaMjRkeMjhgdMTryAr2+AeAu9vpsAAAAAElFTkSuQmCC", "base64")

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

test("moodboard: versturen bewaart een JPG die alleen de eigenaar ziet", async ({ page, request }) => {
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
  await expect(page.getByRole("button", { name: "Foto's toevoegen" })).toBeDisabled()
  laatDoor()
  await expect(page.locator(".mb-foto")).toHaveCount(2)
  await expect(notitie).toBeEnabled()
})
