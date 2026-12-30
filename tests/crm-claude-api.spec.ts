import { test, expect } from "./fixtures"
import { KOEKJE, maakKoekje } from "../src/lib/eigenaar"

process.env.AUTH_SECRET = "alleen-voor-tests"

// /api/crm/claude staat dicht zonder de geheime sleutel.
test("CRM-route voor Claude weigert zonder sleutel", async ({ request }) => {
  expect((await request.get("/api/crm/claude")).status()).toBe(401)
  expect((await request.post("/api/crm/claude", { data: {}, headers: { authorization: "Bearer fout" } })).status()).toBe(401)
})

test("Claude zet een ontwerp bij een klant: één keer, privé, en alleen met de sleutel", async ({ page, request }) => {
  await page.context().addCookies([{ name: KOEKJE, value: await maakKoekje("hello@gronn.studio"), url: "http://localhost:3210" }])
  const merk = Date.now()
  await page.goto("/dashboard/klanten?nieuw=1")
  await page.getByLabel("Naam", { exact: true }).fill(`Ontwerp Mies ${merk}`)
  await page.getByRole("button", { name: "Opslaan" }).click()
  await expect(page).toHaveURL(/\/dashboard\/klanten\/[0-9a-f-]{36}/)
  const klant = /klanten\/([0-9a-f-]{36})/.exec(page.url())![1]

  const zet = (q: string, type = "application/pdf", authorization = "Bearer alleen-voor-tests-alleen-voor-tests") =>
    request.post(`/api/crm/claude/ontwerp?${q}`, { data: Buffer.from("%PDF-1.4\n%%EOF"), headers: { authorization, "content-type": type } })
  const goed = `klant=${klant}&naam=Achtertuin&datum=2026-12-24`
  expect((await zet(goed, "application/pdf", "Bearer fout")).status()).toBe(401)
  expect((await zet(goed, "text/html")).status()).toBe(400)
  expect((await zet(`klant=${klant}&naam=Achtertuin&datum=gisteren`)).status()).toBe(400)
  expect((await zet("klant=bestaat-niet&naam=Achtertuin")).status()).toBe(404)

  const { id } = await (await zet(goed)).json()
  expect(await (await zet(goed)).json()).toEqual({ id, bestond: true })
  await page.goto(`/dashboard/klanten/${klant}?tab=ontwerpen`)
  await expect(page.locator(".stapels > li")).toHaveCount(1)
  await expect(page.locator(".stapels > li")).toContainText("24 dec 2026")
  expect((await page.request.get(`/api/crm/ontwerp?id=${id}`)).headers()["content-type"]).toBe("application/pdf")
  expect((await request.get(`/api/crm/ontwerp?id=${id}`)).status()).toBe(401)
})
