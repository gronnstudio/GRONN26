import { expect, test, type Page } from "./fixtures"
import { KOEKJE, maakKoekje } from "../src/lib/eigenaar"

// De Studio in het dashboard: idee, script, dag en geplaatst. De server heeft in de test geen
// sleutel voor Claude, dus daarvan testen we alleen dat Nick een duidelijke zin krijgt.
process.env.AUTH_SECRET = "alleen-voor-tests"
test.describe.configure({ mode: "serial" })

const log = async (page: Page) => page.context().addCookies([{ name: KOEKJE, value: await maakKoekje("hello@gronn.studio"), url: "http://localhost:3210" }])

test("zonder inlog is de Studio dicht", async ({ request }) => {
  for (const pad of ["/dashboard/studio", "/dashboard/studio/brein", "/dashboard/studio/x"]) {
    const r = await request.get(pad, { maxRedirects: 0 })
    expect(r.status(), pad).toBe(307)
    expect(r.headers().location, pad).toContain("/api/inloggen")
  }
})

test("van idee tot geplaatst, en daarna weg", async ({ page }) => {
  await log(page)
  const idee = `Worteldoek onder een border ${Date.now()}`
  await page.goto("/dashboard/studio")
  await page.getByLabel("Je idee").fill(idee)
  await page.getByRole("radio", { name: "Carrousel" }).check()
  await page.getByRole("button", { name: "Zet erin" }).click()
  await expect(page).toHaveURL(/\/dashboard\/studio\/[0-9a-f-]{36}$/)
  await expect(page.locator("h1")).toHaveText(idee)

  await page.getByRole("button", { name: "Schrijf mijn post" }).click()
  await expect(page.locator("main").getByRole("alert")).toHaveText("Claude is niet ingesteld.")

  await page.getByLabel("Opening, de eerste zin").fill("Dit doek lag er twintig jaar.")
  await page.getByLabel("Tekst onder de post").fill("Regel één\n\nRegel twee")
  await page.getByLabel("Online op").fill("2030-05-01")
  await page.getByRole("button", { name: "Opslaan" }).click()
  await expect(page.locator("h1")).toHaveText("Dit doek lag er twintig jaar.")
  await page.reload()
  await expect(page.getByLabel("Tekst onder de post")).toHaveValue("Regel één\n\nRegel twee")
  await expect(page.getByLabel("Vorm")).toHaveValue("Carrousel")

  await page.getByRole("button", { name: "Ingepland" }).click()
  await expect(page.getByRole("button", { name: "Ingepland" })).toHaveAttribute("aria-current", "step")
  const adres = page.url()
  await page.goto("/dashboard/studio")
  await expect(page.locator("aside").getByText("Dit doek lag er twintig jaar.")).toBeVisible()

  await page.goto(adres)
  await page.getByRole("button", { name: "Verwijderen" }).click()
  await page.getByLabel("Typ het woord verwijderen").fill("verwijderen")
  await page.getByRole("dialog").getByRole("button", { name: "Verwijderen" }).click()
  await expect(page).toHaveURL(/\/dashboard\/studio$/)
  await expect(page.getByText("Dit doek lag er twintig jaar.")).toHaveCount(0)
})

test("een vervolg op een uitschieter komt als idee in de Studio; het Brein wordt bewaard", async ({ page }) => {
  await log(page)
  await page.goto("/dashboard/instagram")
  await page.getByRole("button", { name: /^Maak een vervolg/ }).first().click()
  await expect(page).toHaveURL(/\/dashboard\/studio\/[0-9a-f-]{36}$/)
  await expect(page.locator("textarea[name=idee]")).toHaveValue(/dezelfde aanpak/)

  await page.goto("/dashboard/studio/brein")
  const bewijs = page.locator("textarea[name=bewijs]")
  const echt = "Gazon: 90 vierkante meter graszoden in één dag gelegd."
  for (const [tekst, vol] of [["", "80% gevuld"], [echt, "100% gevuld"]]) {
    await bewijs.fill(tekst)
    await page.getByRole("button", { name: "Opslaan" }).click()
    await expect(page.getByRole("heading", { name: vol })).toBeVisible()
  }
  await page.reload()
  await expect(bewijs).toHaveValue(echt)
})
