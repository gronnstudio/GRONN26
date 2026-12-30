import { expect, test } from "./fixtures"
import { KOEKJE, maakKoekje } from "../src/lib/eigenaar"

// Schermen van het dashboard naast elkaar: hooguit drie, elk met een eigen zoom.
process.env.AUTH_SECRET = "alleen-voor-tests"

test("naast elkaar: tabbladen, plek, zoom, en alles staat er nog na verversen", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.context().addCookies([{ name: KOEKJE, value: await maakKoekje("hello@gronn.studio"), url: "http://localhost:3210" }])
  await page.goto("/dashboard/offertes")
  await page.getByRole("link", { name: "Naast elkaar" }).click()
  await expect(page).toHaveURL(/\/dashboard\/naast$/)
  const deel = (n: string) => page.getByRole("region", { name: n, exact: true })
  const breed = async (n: string) => Math.round(((await deel(n).boundingBox())!.width / 1440) * 100)
  // In het kader staat alleen het scherm, zonder het menu.
  const kader = page.frameLocator('iframe[title="Offertes"]')
  await expect(kader.getByRole("heading", { level: 1 })).toHaveText("Offertes")
  await expect(kader.getByRole("navigation", { name: "Hoofdmenu" })).toBeHidden()

  await page.locator(".kies").getByRole("button", { name: "Agenda", exact: true }).click()
  await expect(deel("Agenda")).toBeVisible()
  expect(await breed("Offertes")).toBe(await breed("Agenda"))
  await page.getByRole("button", { name: "Tabblad erbij" }).click()
  await page.locator(".kies").getByRole("button", { name: "Geld", exact: true }).click()
  await expect(deel("Geld")).toBeVisible()
  await expect(page.getByRole("button", { name: "Tabblad erbij" })).toHaveCount(0)
  const hoog = async (n: string) => (await deel(n).boundingBox())!.height
  expect(await hoog("Offertes")).toBeGreaterThan(1.9 * (await hoog("Geld")))

  // Zoom geldt voor één deel; een ander tabblad groot zetten laadt niets opnieuw.
  await deel("Geld").getByRole("button", { name: "Uitzoomen" }).click()
  await expect(deel("Geld")).toContainText("90%")
  await expect(deel("Agenda")).toContainText("100%")
  await page.frameLocator('iframe[title="Geld"]').locator("body").evaluate((b) => (b.dataset.merk = "zelfde"))
  await page.locator(".naastkop").getByRole("button", { name: "Geld", exact: true }).click()
  await expect.poll(() => hoog("Geld")).toBeGreaterThan(1.9 * (await hoog("Offertes")))
  await expect(page.frameLocator('iframe[title="Geld"]').locator("body")).toHaveAttribute("data-merk", "zelfde")

  await page.reload()
  await expect(deel("Geld")).toContainText("90%")
  await page.getByRole("button", { name: "Eén tegelijk" }).click()
  await expect(deel("Agenda")).toBeHidden()
  await page.locator(".naastkop").getByRole("button", { name: "Agenda", exact: true }).click()
  await expect(deel("Agenda")).toBeVisible()
  await page.getByRole("button", { name: "Geld sluiten" }).click()
  await expect(page.locator("iframe")).toHaveCount(2)

  // Alleen schermen van het dashboard gaan open.
  await page.evaluate(() => sessionStorage.clear())
  await page.goto("/dashboard/naast?open=https://voorbeeld.nl")
  await expect(page.getByText("Wat wil je hier openen?")).toHaveCount(2)
  await expect(page.locator("iframe")).toHaveCount(0)
})
