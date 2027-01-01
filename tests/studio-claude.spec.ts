import { expect, test } from "./fixtures"
import { KOEKJE, maakKoekje } from "../src/lib/eigenaar"

process.env.AUTH_SECRET = "alleen-voor-tests"

test("Claude zet een carrousel in de Studio: één keer, niet ingepland, en alleen met de sleutel", async ({ page, request }) => {
  const zet = (data: object | Buffer, type = "application/json", token = "alleen-voor-tests-alleen-voor-tests") =>
    request.post("/api/crm/claude/studio", { data, headers: { authorization: `Bearer ${token}`, "content-type": type } })
  const jpg = Buffer.from([0xff, 0xd8, 0xff, 0xd9])
  expect((await zet(jpg, "image/jpeg", "fout")).status()).toBe(401)
  const beelden: string[] = []
  for (let i = 0; i < 2; i++) beelden.push((await (await zet(jpg, "image/jpeg")).json()).pad)

  const post = { idee: "Samen met Roy", opening: `Twee makers ${Date.now()}`, caption: "Wij slaan de handen ineen 🤝", beelden }
  expect((await zet({ ...post, caption: "" })).status()).toBe(400)
  expect((await zet({ ...post, beelden: ["media/bestaat-niet.jpg"] })).status()).toBe(400)
  expect((await zet({ ...post, beelden: ["dashboard/studio.json"] })).status()).toBe(400)
  const { id } = await (await zet(post)).json()
  expect(await (await zet(post)).json()).toEqual({ id, bestond: true })

  await page.context().addCookies([{ name: KOEKJE, value: await maakKoekje("hello@gronn.studio"), url: "http://localhost:3210" }])
  await page.goto(`/dashboard/studio/${id}`)
  await expect(page.getByRole("button", { name: "Carrousel", exact: true })).toHaveAttribute("aria-pressed", "true")
  await expect(page.getByLabel("Tekst onder de post")).toHaveValue(post.caption)
  await expect(page.locator("main.nc")).toContainText("Beeld is gemaakt")
  const wacht = await (await request.get("/api/crm/claude/planning", { headers: { authorization: "Bearer alleen-voor-tests-alleen-voor-tests" } })).json()
  expect(wacht.some((p: { id: string }) => p.id === id)).toBe(false)
})

test("wat in Metricool staat komt vanzelf op Ingepland en daarna op Geplaatst", async ({ request }) => {
  const kop = { authorization: "Bearer alleen-voor-tests-alleen-voor-tests" }
  const api = "/api/crm/claude/planning"
  const sync = async (data: unknown) => (await request.put(api, { headers: kop, data })).json()
  expect((await request.put(api, { data: [], headers: { authorization: "Bearer fout" } })).status()).toBe(401)
  expect((await request.put(api, { data: [{ tekst: "x", om: "morgen" }], headers: kop })).status()).toBe(400)

  const beeld = await (await request.post("/api/crm/claude/studio", { data: Buffer.from([0xff, 0xd8, 0xff, 0xd9]), headers: { ...kop, "content-type": "image/jpeg" } })).json()
  const nr = Date.now()
  const maak = async (opening: string, caption: string) =>
    (await (await request.post("/api/crm/claude/studio", { headers: kop, data: { idee: "Samen", opening, caption, beelden: [beeld.pad] } })).json()).id as string
  const id = await maak(`Metricool ${nr}`, `Post ${nr} over de vijver\n\nMet een verhaal eronder 🌿`)

  const post = { tekst: `Post ${nr} over de vijver Met een verhaal eronder 🤝`, om: "2099-01-01T15:00:00", online: false }
  expect(await sync([{ ...post, tekst: `Andere post ${nr} zonder kaart` }])).toEqual({ bijgewerkt: [] })
  expect(await sync([post])).toEqual({ bijgewerkt: [id] })
  // Niets veranderd, dus niets te doen; en hij wacht niet ook nog eens op Metricool.
  expect(await sync([post])).toEqual({ bijgewerkt: [] })
  expect((await (await request.get(api, { headers: kop })).json()).some((p: { id: string }) => p.id === id)).toBe(false)
  // Daar verzet, daarna online; een geplaatste post gaat nooit terug.
  expect(await sync([{ ...post, om: "2099-01-02T15:00" }])).toEqual({ bijgewerkt: [id] })
  expect(await sync([{ ...post, online: true }])).toEqual({ bijgewerkt: [id] })
  expect(await sync([post])).toEqual({ bijgewerkt: [] })

  // Twee kaarten met hetzelfde begin: liever niets dan de verkeerde.
  for (const k of ["a", "b"]) await maak(`Dubbel ${nr} ${k}`, `Dubbele tekst ${nr} voor twee kaarten`)
  expect(await sync([{ ...post, tekst: `Dubbele tekst ${nr} voor twee kaarten` }])).toEqual({ bijgewerkt: [] })
})
