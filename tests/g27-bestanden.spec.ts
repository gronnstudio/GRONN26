import { readFileSync } from "node:fs"
import { expect, test } from "@playwright/test"

// Loopt altijd mee, ook zonder G27_AAN: op 28 dec 2026 vielen de titels voor Google weg zonder dat een test het zag.
test("Google: elke pagina heeft een titel en omschrijving, Home ook de bedrijfsgegevens", () => {
  const lees = (naam: string) => readFileSync(`public/g27/${naam}.html`, "utf8")
  for (const naam of ["index", "werk", "prijzen", "over", "shop", "vijvers/aanleggen", "journaal/vijver-bevroren", "en/index", "en/werk", "de/index", "de/werk"]) {
    const t = lees(naam)
    expect(t.match(/<title>(.*?)<\/title>/)?.[1], naam).toMatch(/.+ · GRØNN Studio$/)
    expect(t.match(/<meta name="description" content="(.*?)"/)?.[1]?.length ?? 0, naam).toBeGreaterThan(50)
  }
  expect(lees("index")).toContain("<title>Hovenier in Stein")
  expect(lees("index")).toContain('"@type":"ProfessionalService"')
})
