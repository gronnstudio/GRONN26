import { expect, test } from "@playwright/test"

// Natuurgeluid met een aan-uitknop (22 dec 2026): standaard uit, en niets wordt geladen voor de klik.
test("geluid: laadt pas na de klik, blijft aan op een andere pagina en kan weer uit", async ({ page }) => {
  test.slow()
  const geladen: string[] = []
  page.on("request", (r) => { if (r.url().includes("/geluid/")) geladen.push(new URL(r.url()).pathname) })
  await page.goto("/over")
  const knop = page.getByRole("button", { name: "Geluid" })
  await expect(knop).toHaveAttribute("aria-pressed", "false")
  expect(geladen).toEqual([])
  await knop.click()
  await expect(knop).toHaveAttribute("aria-pressed", "true")
  await expect.poll(() => geladen.length).toBe(4)
  await page.getByRole("link", { name: "Privacy" }).first().click()
  await expect(page).toHaveURL(/privacy/)
  await expect(knop).toHaveAttribute("aria-pressed", "true")
  await knop.click()
  await expect(knop).toBeHidden()
})
