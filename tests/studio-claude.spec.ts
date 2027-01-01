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
