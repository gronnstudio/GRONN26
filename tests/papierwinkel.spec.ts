import { expect, test } from "./fixtures"
import { KOEKJE, maakKoekje } from "../src/lib/eigenaar"
import { bijwerken, schoon, zoekIn } from "../src/lib/crm/papierwinkel"

// Papierwinkel: alle documenten bij elkaar, met wat erin staat (Nick, 31 dec 2026). Verzonnen documenten.
process.env.AUTH_SECRET = "alleen-voor-tests"

test("papierwinkel: foute links en stukken zonder uitleg vallen weg, eigen stukken blijven", () => {
  const goed = { titel: "Polis", tekst: "Wat verzekerd is.", href: "https://example.com/a" }
  const l = schoon([{ naam: "Verzekering", map: "javascript:alert(1)", stukken: [goed, { ...goed, href: "javascript:alert(1)" }, { ...goed, tekst: "" }] }, { stukken: [goed] }])
  expect(l).toEqual([{ naam: "Verzekering", map: "", stukken: [{ ...goed, voor: "" }] }])
  const eigen = { ...goed, titel: "Zelf erbij", voor: "", eigen: true }
  expect(bijwerken([{ naam: "Oud", map: "", stukken: [eigen, { ...goed, voor: "" }] }], l).map((r) => [r.naam, r.stukken.length])).toEqual([["Verzekering", 1], ["Oud", 1]])
  expect(zoekIn(l, "verzekerd polis")).toHaveLength(1)
  expect(zoekIn(l, "vijver")).toHaveLength(0)
  expect(schoon(null)).toEqual([])
})

test("papierwinkel: neerzetten, zoeken en zelf een document erbij", async ({ page, request }) => {
  const zet = (data: object, token = "alleen-voor-tests-alleen-voor-tests") => request.post("/api/crm/claude/papierwinkel", { data, headers: { authorization: `Bearer ${token}` } })
  const inhoud = [{ naam: "Formulieren", stukken: [{ titel: "Fotoformulier", tekst: "De klant kiest welke foto's mogen.", voor: "de klant", href: "https://example.com/foto" }, { titel: "Briefpapier", tekst: "Leeg vel met logo.", href: "https://example.com/brief" }] }]
  expect((await zet(inhoud, "fout")).status()).toBe(401)
  expect((await zet([])).status()).toBe(400)
  expect((await zet(inhoud)).status()).toBe(200)

  await page.context().addCookies([{ name: KOEKJE, value: await maakKoekje("hello@gronn.studio"), url: "http://localhost:3210" }])
  await page.goto("/dashboard/papierwinkel")
  await page.getByLabel("Zoek in je documenten").fill("klant foto")
  await page.getByRole("search").getByRole("button", { name: "Zoeken" }).click()
  await expect(page.getByRole("link", { name: /Fotoformulier/ })).toBeVisible()
  await expect(page.getByRole("link", { name: /Briefpapier/ })).toHaveCount(0)

  await page.goto("/dashboard/papierwinkel")
  await page.getByRole("button", { name: "Document erbij" }).click()
  await page.getByLabel("Naam", { exact: true }).fill("Eigen stuk")
  await page.getByLabel("Link", { exact: true }).fill("https://example.com/eigen")
  await page.getByLabel("Wat staat erin?").fill("Iets van mezelf.")
  await page.getByRole("button", { name: "Opslaan" }).click()
  await expect(page.getByRole("link", { name: /Eigen stuk/ })).toBeVisible()
  await zet(inhoud)
  await page.reload()
  await expect(page.getByRole("link", { name: /Eigen stuk/ })).toBeVisible()
  await page.getByRole("button", { name: "Eigen stuk weghalen" }).click()
  await expect(page.getByRole("link", { name: /Eigen stuk/ })).toHaveCount(0)
})
