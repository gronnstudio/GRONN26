import { expect, test } from "./fixtures"
import { BREIN, PARTNERPUNTEN, bovenBudget, deelVan } from "../src/lib/crm/brein"
import { KLANT_FASEN, normaliseer } from "../src/lib/crm/klant"
import { KOEKJE, maakKoekje } from "../src/lib/eigenaar"

// Niet vergeten (Nick, 31 dec 2026: "een soort tweede brein"). Verzonnen klant.
process.env.AUTH_SECRET = "alleen-voor-tests"

test("elke fase heeft een lijst, elk punt een eigen id", () => {
  for (const f of KLANT_FASEN) if (f !== "Verloren") expect(deelVan(f), f).toBeTruthy()
  const ids = [...BREIN.flatMap((d) => d.punten), ...PARTNERPUNTEN].map((p) => p.id)
  expect(new Set(ids).size).toBe(ids.length)
})

test("boven budget telt met btw en alleen als er een budget is", () => {
  const k = normaliseer({ id: "x", naam: "Proef", waarde: 1_000_000, fase: "Offerte" } as never)
  expect(bovenBudget(k)).toBe(0)
  expect(bovenBudget({ ...k, budget: 1_200_000 })).toBe(100)
  expect(bovenBudget({ ...k, budget: 1_300_000 })).toBe(0)
})

test("nieuwe klant met budget en partner: lijst afvinken en waarschuwing", async ({ page }) => {
  await page.context().addCookies([{ name: KOEKJE, value: await maakKoekje("hello@gronn.studio"), url: "http://localhost:3210" }])
  const partner = `Houtbouw ${Date.now()}`
  await page.goto("/dashboard/samenwerkingen")
  await page.getByRole("button", { name: "Partner erbij" }).click()
  await page.getByLabel("Naam", { exact: true }).fill(partner)
  await page.getByRole("button", { name: "Opslaan" }).click()
  await expect(page.getByRole("heading", { level: 1, name: partner })).toBeVisible()
  await expect(page.getByRole("checkbox", { name: "Overeenkomst getekend" })).toBeVisible()

  await page.goto("/dashboard/klanten?nieuw=1")
  const venster = page.getByRole("dialog", { name: "Klant erbij" })
  await expect(venster.getByText(/vraag naar het budget/)).toBeVisible()
  await venster.getByLabel("Naam", { exact: true }).fill(`Proefklant ${Date.now()}`)
  await venster.getByLabel("Budget met btw, in euro").fill("25.000")
  await venster.getByLabel("Partner die meewerkt").selectOption(partner)
  await venster.getByRole("button", { name: "Opslaan" }).click()
  await expect(page.getByRole("heading", { name: "Niet vergeten" })).toBeVisible()
  await expect(page.getByRole("checkbox", { name: "Vraag naar het budget" })).toBeChecked()
  await expect(page.getByRole("heading", { name: `${partner} werkt mee` })).toBeVisible()
  await page.getByRole("checkbox", { name: "Schrijf de wensen op" }).click()
  await expect(page.getByRole("checkbox", { name: "Schrijf de wensen op" })).toBeChecked()
  await page.reload()
  await expect(page.getByRole("checkbox", { name: "Schrijf de wensen op" })).toBeChecked()
})
