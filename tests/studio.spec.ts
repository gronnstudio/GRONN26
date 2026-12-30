import { readFileSync, writeFileSync } from "node:fs"
import { expect, test, type Page } from "./fixtures"
import { montageVoor, passend, uitsnede } from "../src/lib/beheer/montage"
import { dagenGeel, inArchief } from "../src/lib/beheer/fasen"
import { gemist, volgendeRonde, vroegst, voorstel, zonderVragen } from "../src/lib/beheer/inplannen"
import { KOEKJE, maakKoekje } from "../src/lib/eigenaar"

// De Studio in het dashboard: idee, script, dag en geplaatst. De server heeft in de test geen
// sleutel voor Claude, dus daarvan testen we alleen dat Nick een duidelijke zin krijgt.
process.env.AUTH_SECRET = "alleen-voor-tests"
test.describe.configure({ mode: "serial" })

const log = async (page: Page) => page.context().addCookies([{ name: KOEKJE, value: await maakKoekje("hello@gronn.studio"), url: "http://localhost:3210" }])

test("het gezicht staat op elk beeld even hoog en valt nooit buiten beeld", () => {
  // Staand, vierkant, liggend en een telefoonfilm, met het gezicht laag, hoog en opzij.
  for (const [b, h] of [[1080, 1350], [1080, 1920]])
    for (const [breed, hoog, g] of [[1000, 1333, { x: 0.45, y: 0.18 }], [600, 800, { x: 0.56, y: 0.21 }], [720, 1280, { x: 0.43, y: 0.3 }], [1600, 1200, { x: 0.9, y: 0.3 }]] as const) {
      const u = uitsnede(breed, hoog, b, h, g)
      expect((g.y * hoog - u.top) / u.height).toBeCloseTo(0.3, 5)
      expect(u.left).toBeGreaterThanOrEqual(0)
      expect(u.top).toBeGreaterThanOrEqual(0)
      expect(u.left + u.width).toBeLessThanOrEqual(breed + 0.01)
      expect(u.top + u.height).toBeLessThanOrEqual(hoog + 0.01)
      expect(u.width / u.height).toBeCloseTo(b / h, 5)
    }
})

test("een foto krijgt nooit tekst voor beeld 1, 2 en 3", () => {
  const t = { script: "Beeld 1: Eerst de bodem\n- Beeld 2 (dichtbij) - Dan de planten\nFoto 3 jaar later", opnames: "Shot 1. Je handen\nShot 2. De border" }
  expect(passend("Foto", t)).toEqual({ script: "", opnames: "Je handen" })
  expect(passend("Carrousel", t)).toEqual({ script: "Eerst de bodem\nDan de planten\nFoto 3 jaar later", opnames: "Je handen\nDe border" })
  const beeld = (id: string, soort: "foto" | "tekst") => ({ id, soort, pad: soort === "foto" ? `media/${id}.jpg` : "", van: 0, tot: 3, tekst: "oud" })
  const m = { geluid: true, klaar: ["media/x.mp4"], beelden: [beeld("a", "tekst"), beeld("b", "foto"), beeld("c", "foto")] }
  expect(montageVoor("Foto", m, "Opening", "")).toMatchObject({ klaar: [], beelden: [{ id: "b", tekst: "Opening" }] })
  expect(montageVoor("Carrousel", m, "Opening", "Eén").beelden.map((b) => b.tekst)).toEqual(["Opening", "Eén", ""])
})

test("een andere vorm past de hele post aan en bewaart wat je typte", async ({ page }) => {
  await log(page)
  await page.goto("/dashboard/studio")
  await page.getByLabel("Je idee").fill(`Vorm ${Date.now()}`)
  await page.getByRole("button", { name: "Zet erin" }).click()
  await page.getByLabel("Opening, de eerste zin").fill("Dit doek verstikt je border.")
  await page.getByLabel("Wat je zegt").fill("Beeld 1: kijk\nBeeld 2: doek")
  await page.getByLabel("Tekst onder de post").fill("Het verhaal")
  await page.getByRole("button", { name: "Foto", exact: true }).click()
  // Zonder Claude blijft de tekst staan, met een eerlijke zin; het blad is al dat van een foto.
  await expect(page.locator("main").getByRole("alert")).toHaveText(/^De tekst is nog die van een reel/)
  await expect(page.getByLabel("Welke foto je maakt")).toBeVisible()
  await expect(page.getByLabel("Tekst op de foto")).toHaveValue("Dit doek verstikt je border.")
  await expect(page.getByLabel("Tekst onder de post")).toHaveValue("Het verhaal")
  await expect(page.getByRole("button", { name: "Foto maken" })).toBeVisible()
  await expect(page.getByRole("button", { name: "Beeld met alleen tekst" })).toHaveCount(0)
  await expect(page.locator("main.nc")).not.toContainText(/beeld \d|filmen|script/i)
  await page.getByRole("button", { name: "Zet de vorige tekst terug" }).click()
  await expect(page.getByRole("button", { name: "Reel", exact: true })).toHaveAttribute("aria-pressed", "true")
  await expect(page.getByLabel("Wat je zegt")).toHaveValue("kijk\ndoek")
})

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
  await expect(page.getByRole("button", { name: "Carrousel" })).toHaveAttribute("aria-pressed", "true")

  // Is er tekst, dan kan Claude alleen de opening opnieuw doen; de opmerking blijft bewaard, ook als Claude niet antwoordt.
  await expect(page.getByRole("radio", { name: "Alleen drie nieuwe openingen" })).toBeChecked()
  const les = `Kortere zinnen ${Date.now()}`
  await page.getByLabel("Wat moet er anders?").fill(les)
  await page.getByLabel("Onthoud dit voor elke volgende post").check()
  await page.getByRole("button", { name: "Schrijf nieuw" }).click()
  await expect(page.locator("main").getByRole("alert")).toHaveText("Claude is niet ingesteld.")
  await expect(page.getByLabel("Tekst onder de post")).toHaveValue("Regel één\n\nRegel twee")
  const brein = await page.context().newPage()
  await brein.goto("/dashboard/studio/brein")
  await expect(brein.locator("textarea[name=geleerd]")).toHaveValue(new RegExp(`${les}$`))
  await brein.close()

  await page.getByRole("button", { name: "Ingepland" }).click()
  await expect(page.getByRole("button", { name: "Ingepland" })).toHaveAttribute("aria-current", "step")
  const adres = page.url()
  await page.goto("/dashboard/studio")
  await expect(page.locator(".bord b").getByText("Dit doek lag er twintig jaar.")).toBeVisible()

  await page.goto(adres)
  await page.getByRole("button", { name: "Verwijderen" }).click()
  await page.getByLabel("Typ het woord verwijderen").fill("verwijderen")
  await page.getByRole("dialog").getByRole("button", { name: "Verwijderen" }).click()
  await expect(page).toHaveURL(/\/dashboard\/studio$/)
  await expect(page.getByText("Dit doek lag er twintig jaar.")).toHaveCount(0)
})

test("een open vraag gaat nooit mee online: alleen die zin valt weg", () => {
  expect(zonderVragen("Eerste zin. Dit kostte [vul in: hoeveel]. Laatste zin!\n\n[vul in: wat was er. En waarom?]\n\nTot snel.")).toBe("Eerste zin. Laatste zin!\n\nTot snel.")
  expect(zonderVragen("Niets  open.\n\n\nBlijft zo. ")).toBe("Niets  open.\n\n\nBlijft zo. ")
  expect(zonderVragen("Alleen [vul in: wat]")).toBe("")
})

test("de week, de vragen die alleen Nick kan beantwoorden en de laatste controle", async ({ page }) => {
  await log(page)
  await page.goto("/dashboard/studio")
  await expect(page.locator(".week li")).toHaveCount(7)
  await page.getByRole("button", { name: /^Bedenk .* voor me$/ }).click()
  await expect(page.locator("main").getByRole("alert")).toHaveText("Claude is niet ingesteld.")

  await page.getByLabel("Je idee").fill(`Doek ${Date.now()}`)
  await page.getByRole("button", { name: "Zet erin" }).click()
  await expect(page).toHaveURL(/\/dashboard\/studio\/[0-9a-f-]{36}$/)
  await page.getByLabel("Opening, de eerste zin").fill("Dit doek lag er [vul in: hoeveel jaar] jaar.")
  await page.getByLabel("Tekst onder de post").fill("Na [vul in: hoeveel jaar] jaar 🌿 in [vul in: welke plaats] 🌿 #tuin")
  const morgen = new Date(Date.now() + 864e5).toLocaleDateString("sv-SE", { timeZone: "Europe/Amsterdam" })
  await page.getByLabel("Online op").fill(morgen)
  await page.getByRole("button", { name: "Opslaan" }).click()
  const lijst = page.locator(".nakijken")
  await expect(lijst).toContainText("Op je beeld staat nog een open vraag")
  await expect(lijst).toContainText("In elke zin staat nog een open vraag")
  await expect(lijst).toContainText("Haal de hashtags weg")
  await expect(lijst).toContainText("Er staat een emoji dubbel in")

  // Eén antwoord vult elke plek; een leeg antwoord laat de vraag staan.
  await page.getByLabel("Hoeveel jaar", { exact: true }).fill("$& twintig")
  await page.getByRole("button", { name: "Zet in mijn tekst" }).click()
  await expect(page.locator("h1")).toHaveText("Dit doek lag er $& twintig jaar.")
  await expect(page.getByLabel("Tekst onder de post")).toHaveValue("Na $& twintig jaar 🌿 in [vul in: welke plaats] 🌿 #tuin")
  await page.getByLabel("Welke plaats", { exact: true }).fill("Geulle")
  await page.getByRole("button", { name: "Zet in mijn tekst" }).click()
  await expect(lijst).toContainText("Niets meer in te vullen")
  await expect(page.getByText("Dit weet alleen jij")).toHaveCount(0)

  await page.getByRole("button", { name: "Maak ze voor me" }).click()
  await expect(page.locator("aside").getByRole("alert")).toHaveText("Claude is niet ingesteld.")
  await page.goto("/dashboard/studio")
  await expect(page.locator(".week li").nth(1)).toContainText("Dit doek lag er $& twintig jaar.")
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

test("tien dagen geel is archief, tenzij er een dag gepland staat of het geen idee meer is", () => {
  const p = { fase: "Idee" as const, datum: "", sinds: "2027-01-01" }
  expect(dagenGeel(p, "2027-01-10")).toBe(9)
  expect(inArchief(p, "2027-01-10")).toBe(false)
  expect(inArchief(p, "2027-01-11")).toBe(true)
  expect(inArchief({ ...p, datum: "2027-01-12" }, "2027-01-11")).toBe(false)
  expect(inArchief({ ...p, fase: "Script" }, "2027-02-11")).toBe(false)
  expect(inArchief({ ...p, fase: "Script", archief: true }, "2027-01-02")).toBe(true)
  // Van voor deze regel: telt vanaf de eerste dag van de Studio.
  expect(inArchief({ fase: "Idee", datum: "" }, "2027-01-08")).toBe(false)
  expect(inArchief({ fase: "Idee", datum: "" }, "2027-01-09")).toBe(true)
})

test("een kaart slepen naar een stap, een dag en het archief, en een oud idee terugzetten", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 4000 })
  await log(page)
  const idee = `Sleep ${Date.now()}`
  await page.goto("/dashboard/studio")
  await page.getByLabel("Je idee").fill(idee)
  await page.getByRole("button", { name: "Zet erin" }).click()
  await expect(page).toHaveURL(/[0-9a-f-]{36}$/)
  const id = page.url().split("/").pop()!
  await page.goto("/dashboard/studio")
  await page.getByRole("button", { name: "Geef me vijf nieuwe ideeën" }).click()
  await expect(page.locator("main").getByRole("alert")).toHaveText("Claude is niet ingesteld.")

  const sleep = async (van: string, naar: string) => {
    await page.locator(van).first().scrollIntoViewIfNeeded()
    const a = (await page.locator(van).first().boundingBox())!
    const b = (await page.locator(naar).first().boundingBox())!
    await page.mouse.move(a.x + a.width / 2, a.y + 20)
    await page.mouse.down()
    await page.mouse.move(a.x + a.width / 2 + 12, a.y + 30, { steps: 3 })
    await page.mouse.move(b.x + b.width / 2, b.y + 30, { steps: 8 })
    await expect(page.locator(naar).first()).toHaveAttribute("data-op", "")
    await page.mouse.up()
  }
  const kaart = `.kaart:has(a[href$="${id}"])`
  await sleep(`.bord ${kaart}`, '.bord [data-doel="Filmen"]')
  await expect(page.locator('.bord [data-doel="Filmen"]').getByRole("link", { name: idee })).toBeVisible()
  await sleep(`.bord ${kaart}`, ".week li:nth-child(3)")
  const dag = page.locator(".week li").nth(2)
  await expect(dag.locator(`a[href$="${id}"]`)).toBeVisible()
  await sleep(`.week a[href$="${id}"]`, ".week li:nth-child(5)")
  await expect(page.locator(".week li").nth(4).locator(`a[href$="${id}"]`)).toBeVisible()
  await expect(page.getByText(/^Staat op /).last()).toBeVisible()
  await page.reload()
  await expect(page.locator(".week li").nth(4).locator(`a[href$="${id}"]`)).toBeVisible()
  await sleep(`.bord ${kaart}`, ".archief section")
  await expect(page.locator(".archief").getByRole("link", { name: idee })).toBeVisible()
  await expect(page.locator(`.week a[href$="${id}"]`)).toHaveCount(0)

  // Terug vanaf het blad van de post: hij staat weer waar hij stond.
  await expect(async () => {
    await page.goto(`/dashboard/studio/${id}`)
    await expect(page.locator(".inarchief")).toBeVisible({ timeout: 1000 })
  }).toPass()
  await page.locator(".inarchief").getByRole("button", { name: "Zet terug" }).click()
  await expect(page.locator(".inarchief")).toHaveCount(0)
  await expect(page.getByRole("button", { name: "Filmen", exact: true })).toHaveAttribute("aria-current", "step")

  // Een idee van lang geleden ligt vanzelf in het archief; terugzetten begint opnieuw te tellen.
  const bestand = ".crm-data/dashboard/studio.json"
  const s = JSON.parse(readFileSync(bestand, "utf8"))
  Object.assign(s.posts.find((p: { id: string }) => p.id === id), { fase: "Idee", datum: "", sinds: "2026-12-01" })
  writeFileSync(bestand, JSON.stringify(s))
  await page.goto("/dashboard/studio")
  await page.locator(".archief").getByRole("button", { name: `Zet terug ${idee}` }).click()
  await expect(page.locator('.bord [data-doel="Idee"]').getByRole("link", { name: idee })).toBeVisible()
  await expect(page.locator(".archief").getByRole("link", { name: idee })).toHaveCount(0)
})

/** De opslag bij Vercel, nagebootst: uploaden lukt, en ophalen geeft altijd de testopname terug. */
async function nepOpslag(page: Page) {
  const data = readFileSync("tests/media/tuin.webm")
  const paden: string[] = []
  await page.route(/\/api\/media/, async (r) => {
    if (r.request().method() === "POST") return r.fulfill({ json: { type: "blob.generate-client-token", clientToken: "vercel_blob_client_test_eA==" } })
    const [, a, z] = /bytes=(\d+)-(\d*)/.exec(r.request().headers().range ?? "") ?? []
    if (!a) return r.fulfill({ contentType: "video/webm", body: data })
    const eind = Math.min(data.length - 1, z ? +z : data.length - 1)
    return r.fulfill({ status: 206, contentType: "video/webm", headers: { "content-range": `bytes ${a}-${eind}/${data.length}`, "accept-ranges": "bytes" }, body: data.subarray(+a, eind + 1) })
  })
  await page.route("https://vercel.com/api/blob/**", async (r) => {
    const headers = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" }
    if (r.request().method() === "OPTIONS") return r.fulfill({ status: 204, headers })
    const pathname = new URL(r.request().url()).searchParams.get("pathname")!
    paden.push(pathname)
    return r.fulfill({ headers, json: { url: `https://x.private.blob.vercel-storage.com/${pathname}`, downloadUrl: "", pathname, contentType: "", contentDisposition: "", etag: "" } })
  })
  return paden
}

test("monteren op het blad: opname erbij, tekst, een video, en daarna een carrousel", async ({ page }) => {
  test.setTimeout(90_000)
  await log(page)
  const paden = await nepOpslag(page)
  await page.goto("/dashboard/studio")
  await page.getByLabel("Je idee").fill(`Montage ${Date.now()}`)
  await page.getByRole("button", { name: "Zet erin" }).click()
  await page.getByLabel(/^Kies je opnames/).setInputFiles("tests/media/tuin.webm")
  await expect(page.getByText(/^Samen \d/)).toBeVisible()
  await page.getByRole("button", { name: "Laat Claude monteren" }).click()
  await expect(page.locator("main").getByRole("alert")).toHaveText("Claude is niet ingesteld.")

  await page.getByLabel("Tekst in beeld, beeld 1").fill("Dit hoort hier niet.")
  const eind = page.getByLabel(/^Einde/)
  await eind.fill("0.6")
  await page.getByRole("button", { name: "Maak de video" }).click()
  const video = page.getByLabel("De gemaakte video")
  await expect(video).toBeVisible({ timeout: 60_000 })
  expect(await video.evaluate(async (v: HTMLVideoElement) => {
    if (!v.videoWidth) await new Promise((k) => v.addEventListener("loadedmetadata", k, { once: true }))
    return [v.videoWidth, v.videoHeight, Math.round(v.duration * 10)]
  })).toEqual([1080, 1920, 6])
  expect(paden).toEqual(["media/tuin.webm", "media/gronn-reel.mp4"])

  // Alles staat er nog na opnieuw laden, en de post staat op Monteren.
  await page.reload()
  await expect(page.getByLabel("Tekst in beeld, beeld 1")).toHaveValue("Dit hoort hier niet.")
  await expect(page.getByText("Samen 0,6 s.")).toBeVisible()
  await expect(video).toBeVisible()
  await expect(page.getByRole("button", { name: "Monteren", exact: true })).toHaveAttribute("aria-current", "step")

  await page.getByRole("button", { name: "Carrousel" }).click()
  await expect(page.getByRole("heading", { name: "Je beelden" })).toBeVisible()
  await page.getByRole("button", { name: "Beeld met alleen tekst" }).click()
  await page.getByLabel("Tekst in beeld, beeld 2").fill("Eerst de bodem, dan de planten.")
  await page.getByRole("button", { name: /^Omhoog.*beeld 2/ }).click()
  await expect(page.getByLabel("Tekst in beeld, beeld 1")).toHaveValue("Eerst de bodem, dan de planten.")
  await page.getByRole("button", { name: "Maak de beelden" }).click()
  await expect(page.getByAltText("Beeld 2")).toBeVisible({ timeout: 20_000 })
  await expect(page.getByAltText("Beeld 1")).toHaveJSProperty("naturalHeight", 1350)
})

test("inplannen kiest een moment dat Metricool nog haalt", () => {
  expect(volgendeRonde("2026-12-30T15:00")).toBe("2026-12-30T16:20")
  expect(volgendeRonde("2026-12-31T20:20")).toBe("2027-01-01T07:20")
  expect(vroegst("2026-12-30T15:00")).toBe("2026-12-30T16:45")
  const tijden = [{ dag: "Di", tijd: "19:30" }, { dag: "Do", tijd: "12:00" }]
  expect(voorstel("", "2026-12-30T15:00", tijden)).toBe("2026-12-31T12:00")
  expect(voorstel("2026-12-30", "2026-12-30T15:00", tijden)).toBe("2026-12-30T19:30")
  expect(voorstel("2026-12-01", "2026-12-31T12:00", tijden)).toBe("2027-01-05T19:30")
  expect(gemist({ om: "2026-12-30T12:00", linkedin: false, stand: "wacht" }, "2026-12-30T12:00")).toBe(true)
})

test("een klare post inplannen: Claude haalt hem op, meldt terug, en het beeld is alleen met de link te zien", async ({ page, request }) => {
  await log(page)
  await page.goto("/dashboard/studio")
  await page.getByLabel("Je idee").fill(`Inplannen ${Date.now()}`)
  await page.getByRole("radio", { name: "Foto" }).check()
  await page.getByRole("button", { name: "Zet erin" }).click()
  await expect(page).toHaveURL(/[0-9a-f-]{36}$/)
  const id = page.url().split("/").pop()!
  await page.getByLabel("Tekst op de foto").fill("Water dat leeft.")
  await page.getByLabel("Tekst onder de post").fill("Het verhaal van deze vijver. Dat duurde [vul in: hoeveel dagen] dagen.")
  await page.getByRole("button", { name: "Opslaan" }).click()
  const plan = page.locator("#inplannen")
  await expect(plan).toContainText("Maak de foto met tekst")
  await expect(plan.getByRole("button")).toHaveCount(0)

  // Het maken van de foto zelf vraagt de echte opslag; hier zetten we alleen neer dat hij er is.
  const bestand = ".crm-data/dashboard/studio.json"
  const s = JSON.parse(readFileSync(bestand, "utf8"))
  s.posts.find((p: { id: string }) => p.id === id).montage = { beelden: [], geluid: true, klaar: ["media/test vijver.jpg"] }
  writeFileSync(bestand, JSON.stringify(s))
  await page.reload()
  await expect(plan).toContainText("Zinnen met een open vraag laat ik weg")
  await expect(plan.locator(".zoonline")).toHaveText("Zo gaat hij onlineHet verhaal van deze vijver.")
  await plan.getByLabel("Dag").fill(new Date(Date.now() + 5 * 864e5).toLocaleDateString("sv-SE", { timeZone: "Europe/Amsterdam" }))
  await plan.getByLabel("Tijd").fill("12:00")
  await plan.getByRole("button", { name: "Inplannen" }).click()
  await expect(plan).toContainText("naar Metricool")

  const api = "/api/crm/claude/planning"
  const kop = { authorization: "Bearer alleen-voor-tests-alleen-voor-tests" }
  expect((await request.get(api)).status()).toBe(401)
  expect((await request.post(api, { data: {} })).status()).toBe(401)
  const mijn = async () => (await (await request.get(api, { headers: kop })).json()).find((x: { id: string }) => x.id === id)
  const wacht = await mijn()
  expect(wacht).toMatchObject({ soort: "POST", instagram: "Het verhaal van deze vijver.", linkedin: "" })

  // De link is niet te veranderen: ander bestand, andere tijd of andere handtekening is dicht.
  const link = new URL(wacht.media[0]).pathname
  expect(link).toMatch(/\.jpg$/)
  expect((await request.get(link)).status()).toBe(404) // mag, alleen staat het testbestand niet in de opslag
  for (const fout of [link.replace("vijver", "ander"), link.replace(/deel\/(\d)/, "deel/9$1"), link.replace(/.(\/media\/)/, "-$1"), link.replace("/media/", "/media/../dashboard/")])
    expect((await request.get(fout)).status(), fout).not.toBe(200)
  expect((await request.get(link.replace("vijver", "ander"))).status()).toBe(403)

  expect((await request.post(api, { headers: kop, data: { id, om: "2020-01-01T12:00", stand: "klaar" } })).status()).toBe(409)
  expect((await request.post(api, { headers: kop, data: { id, om: wacht.om, stand: "klaar", link: "https://app.metricool.com/planner" } })).status()).toBe(200)
  expect(await mijn()).toBeUndefined()
  await page.reload()
  await expect(plan).toContainText("Hij staat in Metricool")
  await expect(plan.getByRole("link", { name: "Bekijk in Metricool" })).toHaveAttribute("href", "https://app.metricool.com/planner")
})
