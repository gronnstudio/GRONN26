import { expect, test, type Page } from "./fixtures"
import { KOEKJE, maakKoekje } from "../src/lib/eigenaar"
import { moodboardVan } from "../src/lib/crm/klant"

// De knop "Bedragen verbergen" naast Vraag Greun (Nick, 31 dec 2026).
process.env.AUTH_SECRET = "alleen-voor-tests"

/** Elk stuk tekst met een bedrag dat niet is afgedekt. */
const open = (page: Page) =>
  page.evaluate(() => {
    const dicht = [...(CSS.highlights.get("bedrag") ?? [])] as Range[]
    const loop = document.createTreeWalker(document.querySelector(".crm-nieuw")!, NodeFilter.SHOW_TEXT)
    const uit: string[] = []
    while (loop.nextNode()) {
      const t = loop.currentNode as Text
      if (/€\s*-?\d/.test(t.data) && t.parentElement!.tagName !== "OPTION" && !dicht.some((r) => r.startContainer === t)) uit.push(t.data)
    }
    return uit
  })

test("bedragen verbergen: overal dicht, ook na een klik en herladen, open na uitloggen", async ({ page }) => {
  await page.context().addCookies([{ name: KOEKJE, value: await maakKoekje("hello@gronn.studio"), url: "http://localhost:3210" }])
  await page.goto("/dashboard")
  expect((await open(page)).length).toBeGreaterThan(0)
  await page.getByRole("button", { name: "Bedragen verbergen" }).click()
  await expect(page.getByRole("button", { name: "Bedragen tonen" })).toBeVisible()
  expect(await open(page)).toEqual([])

  // Naar een ander scherm, en opnieuw laden: blijft dicht.
  await page.getByRole("navigation", { name: "Hoofdmenu" }).getByRole("link", { name: "Pipeline" }).click()
  await expect(page).toHaveURL(/pipeline/)
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
  await expect.poll(() => open(page)).toEqual([])
  await page.goto("/dashboard/geld")
  await expect(page.locator(".crm-nieuw[data-afgedekt]")).toBeVisible()
  expect(await open(page)).toEqual([])

  // Het koekje heeft geen einddatum: de browser afsluiten is genoeg.
  const koekje = async () => (await page.context().cookies("http://localhost:3210/dashboard")).find((c) => c.name === "crm-bedragen-dicht")
  expect((await koekje())?.expires).toBe(-1)
  await page.getByRole("button", { name: "Bedragen tonen" }).click()
  expect((await open(page)).length).toBeGreaterThan(0)
  await page.getByRole("button", { name: "Bedragen verbergen" }).click()
  await page.request.get("/api/uitloggen")
  expect(await koekje()).toBeUndefined()
})

test("moodboardknop: het volledige bord gaat voor de losse afbeelding", () => {
  const a = "11111111-1111-4111-8111-111111111111"
  const b = "22222222-2222-4222-8222-222222222222"
  const beeld = { tekst: `Moodboard\nBekijken: https://gronn.studio/api/moodboard?id=${a}` }
  const bord = { tekst: `Moodboard\nBekijken: https://gronn.studio/api/moodboard?id=${b}\nOp het canvas: https://gronn.studio/moodboard#${b}` }
  expect(moodboardVan({ activiteit: [beeld, bord] })).toBe(`/moodboard#${b}`)
  expect(moodboardVan({ activiteit: [beeld] })).toBe(`/api/moodboard?id=${a}`)
  expect(moodboardVan({ activiteit: [{ tekst: "Gebeld" }] })).toBeUndefined()
})
