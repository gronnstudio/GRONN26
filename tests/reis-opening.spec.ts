import { expect, test } from "@playwright/test"

// Deze pagina's openen met een eigen 3D-scène (22 dec 2026).
for (const pad of ["/werk", "/over", "/prijzen", "/kennismaken", "/shop", "/journaal", "/vijvers/aanleggen", "/vijvers/renoveren-en-onderhoud", "/vijvers/waterval-en-beekloop"]) {
  test(`3D-opening ${pad}: de scène laadt en de pagina zelf volgt na het scrollen`, async ({ page }) => {
    test.slow() // de 3D wordt in de test door de processor getekend
    await page.setViewportSize({ width: 480, height: 640 })
    await page.goto(pad)
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
    await expect(page.locator(".ro[data-klaar] .ro-doek")).toBeVisible({ timeout: 20_000 })
    await page.evaluate(() => scrollTo({ top: document.querySelector(".ro")!.clientHeight, behavior: "instant" }))
    await expect(page.locator(".ro")).not.toBeInViewport()
  })
}

test("3D-opening: minder beweging toont een stil beeld van één scherm", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/werk")
  await expect(page.locator(".ro-stil img")).toBeVisible()
  await expect(page.locator(".ro-doek")).toHaveCount(0)
  const [hoog, scherm] = await page.evaluate(() => [document.querySelector(".ro")!.clientHeight, innerHeight])
  expect(hoog).toBe(scherm)
})
