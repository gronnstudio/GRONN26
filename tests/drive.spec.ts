import { createServer } from "node:http"
import { expect, test } from "./fixtures"
import { KOEKJE, maakKoekje } from "../src/lib/eigenaar"
import { DRIVE_RECHT, driveVraag, isDriveId } from "../src/lib/crm/drive"

// Drive in het dashboard (Nick, 31 dec 2026). Een nagemaakte Google op poort 3998 (GOOGLE_NEP), verzonnen bestanden.
process.env.AUTH_SECRET = "alleen-voor-tests"

test("de zoekvraag kan niet uit de aanhalingstekens breken", () => {
  expect(driveVraag("root", "' or 1")).toBe("name contains '\\'' and name contains 'or' and name contains '1' and trashed = false")
  expect(isDriveId("a' or 'b")).toBe(false)
})

test("koppelen, een map openen en zoeken", async ({ page, request }) => {
  expect((await request.get("/api/drive/koppel", { maxRedirects: 0 })).status()).toBe(401)
  const map = "application/vnd.google-apps.folder"
  const id = `x.${Buffer.from(JSON.stringify({ aud: "test", email: "hello@gronn.studio", email_verified: true })).toString("base64url")}.x`
  const google = createServer((req, res) => {
    const u = new URL(req.url!, "http://x")
    const q = u.searchParams.get("q") ?? ""
    const uit =
      u.pathname === "/token" ? { id_token: id, access_token: "nep", refresh_token: "nep", scope: `openid ${DRIVE_RECHT}` }
      : u.pathname.endsWith("/files/map1") ? { id: "map1", name: "Klanten", parents: ["bovenste"] }
      : u.pathname.endsWith("/files/bovenste") ? { id: "bovenste", name: "Mijn Drive" }
      : { files: q.startsWith("'root'") ? [{ id: "map1", name: "Klanten", mimeType: map }] : [{ id: "f1", name: "Tekening.pdf", mimeType: "application/pdf", webViewLink: "https://drive.google.com/file/d/f1/view" }] }
    res.setHeader("content-type", "application/json").end(JSON.stringify(uit))
  })
  await new Promise<void>((klaar) => google.listen(3998, klaar))
  try {
    await page.context().addCookies([{ name: KOEKJE, value: await maakKoekje("hello@gronn.studio"), url: "http://localhost:3210" }])
    await page.goto("/dashboard/drive")
    await expect(page.getByRole("link", { name: "Drive koppelen" })).toBeVisible()
    // Google zelf overslaan: de state pakken en terugkomen alsof Nick op Toestaan klikte.
    const naar = (await page.request.get("/api/drive/koppel", { maxRedirects: 0 })).headers().location
    expect(naar).toContain("drive.metadata.readonly")
    await page.goto(`/api/auth/callback/google?code=x&state=${new URL(naar).searchParams.get("state")}`)
    await expect(page).toHaveURL(/\/dashboard\/drive$/)
    await page.getByRole("link", { name: /^Klanten/ }).click()
    await expect(page.getByRole("heading", { level: 1, name: "Klanten" })).toBeVisible()
    await expect(page.getByRole("link", { name: /Tekening\.pdf/ })).toHaveAttribute("href", /drive\.google\.com/)
    await page.getByLabel("Zoek op naam").fill("tekening")
    await page.getByRole("search").getByRole("button", { name: "Zoeken" }).click()
    await expect(page.getByText('1 gevonden met "tekening"')).toBeVisible()
  } finally {
    google.closeAllConnections()
    google.close()
    const { rm } = await import("node:fs/promises")
    await rm(".crm-data/dashboard/drive-sleutel.json", { force: true })
  }
})
