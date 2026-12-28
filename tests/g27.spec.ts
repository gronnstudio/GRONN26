import { devices, expect, test } from "@playwright/test"

// De nieuwe site (docs/deployment/g27.md). Draait alleen met de schakelaar aan:
// G27_AAN=1 npm run build && G27_AAN=1 npx playwright test g27
test.skip(process.env.G27_AAN !== "1", "G27 staat uit")

test("nieuwe pagina's op de gewone adressen, met titel en canoniek adres, vindbaar voor Google", async ({ request }) => {
  for (const pad of ["/", "/werk", "/werk/vijverrenovatie", "/over", "/prijzen", "/journaal/vijver-bevroren", "/shop/inheemse", "/vijvers/aanleggen", "/kennismaken", "/voorwaarden"]) {
    const r = await request.get(pad)
    const t = await r.text()
    expect(r.status(), pad).toBe(200)
    expect(t, pad).toContain("/g27/basis.css")
    expect(t, pad).toContain(`<link rel="canonical" href="https://gronn.studio${pad === "/" ? "" : pad}">`)
    expect(t, pad).not.toContain("noindex")
  }
})

test("dashboard, kassa en cadeaubon blijven zoals ze zijn", async ({ request }) => {
  expect((await request.get("/dashboard", { maxRedirects: 0 })).status()).toBe(307)
  for (const pad of ["/tuinen/borderpakketten/bestellen?pakket=inheemse", "/tuinen/cadeaubon", "/moodboard", "/visitekaartje"]) {
    const r = await request.get(pad)
    expect(r.status(), pad).toBe(200)
    expect(await r.text(), pad).not.toContain("/g27/basis.css")
  }
})

test("pagina's die hier blijven dragen dezelfde stijl", async ({ page }) => {
  for (const pad of ["/tuinen/cadeaubon", "/moodboard", "/faq", "/bestaat-niet"]) {
    await page.goto(pad)
    await expect(page.locator("body"), pad).toHaveCSS("background-color", "rgb(245, 240, 230)")
    await expect(page.locator(".g-voet"), pad).toBeAttached()
    await expect(page.locator(".zij-insta"), pad).toBeHidden()
  }
  await page.goto("/faq")
  expect(await page.locator("details:not([open])").count()).toBe(0)
})

test("Engels en Duits hebben eigen adressen, wat er niet is gaat naar het Nederlands", async ({ request }) => {
  for (const [pad, taal] of [["/en", "en"], ["/en/prijzen", "en"], ["/de/werk/vijverrenovatie", "de"], ["/de", "de"]]) {
    const r = await request.get(pad, { maxRedirects: 0 })
    const t = await r.text()
    expect(r.status(), pad).toBe(200)
    expect(t, pad).toContain(`<html lang="${taal}"`)
    expect(t, pad).toContain(`/g27/taal-${taal}.js`)
    expect(t, pad).toContain(`<link rel="canonical" href="https://gronn.studio${pad}">`)
  }
  for (const [van, naar] of [["/en/faq", "/faq"], ["/en/contact", "/kennismaken"], ["/nl/prijzen", "/prijzen"]])
    expect(new URL((await request.get(van)).url()).pathname, van).toBe(naar)
  expect(await (await request.get("/sitemap.xml")).text()).toContain("https://gronn.studio/de/prijzen")
})

test("voet: aanmelden voor de mailinglijst", async ({ page }) => {
  let post = ""
  await page.route("**/api/mailinglijst", (r) => { post = r.request().postData() ?? ""; return r.fulfill({ json: { ok: true } }) })
  await page.goto("/prijzen")
  await page.fill("#brief", "test@voorbeeld.nl")
  await page.getByRole("button", { name: "Aanmelden" }).click()
  await expect(page.locator("#brief-uit")).toContainText("Bijna klaar")
  expect(post).toBe('{"email":"test@voorbeeld.nl"}')
})

test("oude adressen komen goed terecht", async ({ request }) => {
  for (const [van, naar] of [["/vijvers", "/vijvers/aanleggen"], ["/tuinen/borderpakketten", "/shop"], ["/nl/contact", "/kennismaken"], ["/services", "/prijzen"]])
    expect(new URL((await request.get(van)).url()).pathname, van).toBe(naar)
})

test("formulier: mail, kopie naar het dashboard en de bedankpagina", async ({ page }) => {
  let kopie: { naam: string } | undefined
  await page.route("**formsubmit.co/**", (r) => r.fulfill({ json: { success: "true" } }))
  await page.route("**/api/aanvraag", (r) => { kopie = r.request().postDataJSON(); return r.fulfill({ json: { ok: true } }) })
  await page.goto("/kennismaken")
  await page.fill("#naam", "Test")
  await page.fill("#email", "test@voorbeeld.nl")
  await page.fill("#bericht", "Proef")
  await page.locator('[name="budget"]').first().check({ force: true })
  await page.getByRole("button", { name: "Verstuur" }).click()
  await page.waitForURL("**/kennismaken/bedankt")
  expect(kopie?.naam).toBe("Test")
})

test("voet op Home: het woordmerk staat onder de gegevens", async ({ page }) => {
  await page.goto("/")
  await page.locator(".voetnaam").scrollIntoViewIfNeeded()
  const [naam, boven] = [await page.locator(".voetnaam").boundingBox(), await page.locator(".voet .on").boundingBox()]
  expect(naam!.y).toBeGreaterThan(boven!.y + boven!.height)
  expect(naam!.height).toBeLessThan(naam!.width / 4)
})

test("geluid speelt door bij een klik in het menu, terug werkt gewoon", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto("/")
  await page.locator('.zij [data-paneel="weergave"]').click()
  await page.locator("#weergave [data-geluid]").click()
  // Blijft dit merkje staan, dan is de pagina met het geluid niet herladen
  await page.evaluate(() => { document.body.dataset.zelfde = "ja" })
  await page.locator('.dock a.desk[href="/werk"]').click()
  await expect(page).toHaveURL(/\/werk$/)
  const kader = page.frameLocator(".kader.aan")
  await expect(kader.locator("h1")).toBeVisible()
  await kader.locator('.dock a.desk[href="/prijzen"]').click()
  await expect(page).toHaveURL(/\/prijzen$/)
  await expect(page.locator("body")).toHaveAttribute("data-zelfde", "ja")
  await page.goBack()
  await page.goBack()
  await expect(page.locator(".kader")).toHaveCount(0)
  await expect(page).toHaveTitle(/^Hovenier/)
})

test("koppen in Syne, Montserrat is te kiezen en geldt ook op de oude pagina's", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto("/prijzen")
  await expect(page.locator("h1")).toHaveCSS("font-family", /Syne/)
  await page.locator(".zij [data-paneel=weergave]").click()
  await page.locator('input[name=kop][value=montserrat]').check({ force: true })
  await expect(page.locator("h1")).toHaveCSS("font-family", /Montserrat/)
  await page.goto("/faq")
  await expect(page.locator("h1")).toHaveCSS("font-weight", "300")
})

test("alle beelden en bestanden bestaan, ook wat scripts zelf laden", async ({ page }) => {
  const mis: string[] = []
  page.on("response", (r) => { if (r.status() >= 400 && r.url().includes("/g27/")) mis.push(r.url()) })
  page.on("pageerror", (e) => mis.push(e.message))
  for (const pad of ["/", "/werk", "/over", "/prijzen", "/journaal", "/shop", "/kennismaken", "/werk/vijverrenovatie"]) {
    await page.goto(pad)
    await page.waitForLoadState("networkidle")
  }
  expect(mis).toEqual([])
})

test("geluid op de iPhone: speelt als muziek, ook met het schuifje op stil", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, "audioSession", { value: { type: "auto" } }))
  await page.goto("/")
  const knop = page.locator(".knopjes [data-geluid]")
  const soort = () => page.evaluate(() => (navigator as unknown as { audioSession: { type: string } }).audioSession.type)
  await knop.click()
  await expect(knop).toHaveAttribute("aria-pressed", "true")
  expect(await soort()).toBe("playback")
  await knop.click()
  await expect(knop).toHaveAttribute("aria-pressed", "false")
  expect(await soort()).toBe("auto")
})

test("knop naar boven: bovenaan een pagina terug, twee keer snel naar Home", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto("/prijzen")
  await page.locator(".boven").click()
  await page.waitForURL(/\/over$/)
  await page.goto("/prijzen")
  await page.locator(".boven").dblclick()
  await page.waitForURL(/localhost:\d+\/$/)
  await expect(page.locator("body")).toHaveAttribute("data-pagina", "home")
  expect(await page.evaluate(() => scrollY)).toBe(0)
})

test("melding app: komt pas bij het tweede bezoek, legt het op de iPhone uit, scrolt weg en blijft na sluiten weg", async ({ browser }) => {
  const context = await browser.newContext({ ...devices["iPhone 13"] })
  const eerste = await context.newPage()
  await eerste.goto("/prijzen")
  await eerste.waitForTimeout(3000)
  await expect(eerste.locator(".app")).toHaveCount(0) // niet bij het eerste bezoek
  await eerste.close()
  const page = await context.newPage()
  await page.goto("/prijzen")
  const melding = page.locator(".app")
  await expect(melding).toContainText("Zet op beginscherm")
  await page.evaluate(() => scrollTo(0, 500))
  await expect(melding).not.toBeInViewport()
  await page.evaluate(() => scrollTo(0, 0))
  await melding.getByRole("button", { name: "Melding sluiten" }).click()
  await expect(melding).toHaveCount(0)
  expect(await page.evaluate(() => localStorage.getItem("gronn-app"))).toBe("1")
  await context.close()
})

test("Donker: wat altijd zwart of oranje is houdt zijn eigen tekstkleur", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("gronn-weergave", JSON.stringify({ kleur: "donker" })))
  await page.goto("/prijzen")
  const kleuren = (vak: string) => page.locator(vak).first().evaluate(e => [getComputedStyle(e).color, getComputedStyle(e).backgroundColor])
  expect(await kleuren(".ka.zw")).toEqual(["rgb(245, 240, 230)", "rgb(20, 20, 18)"])
  expect((await kleuren(".ka.or"))[0]).toBe("rgb(20, 20, 18)")
})

test("favicon en app-iconen bestaan, ook /favicon.ico", async ({ page, request }) => {
  await page.goto("/")
  const iconen = await page.locator('link[rel="icon"], link[rel="apple-touch-icon"]').evaluateAll(l => l.map(e => e.getAttribute("href")!))
  const manifest = await (await request.get("/manifest.webmanifest")).json()
  for (const pad of ["/favicon.ico", ...iconen, ...manifest.icons.map((i: { src: string }) => i.src)]) {
    const r = await request.get(pad)
    expect(r.status(), pad).toBe(200)
    expect(r.headers()["content-type"], pad).toContain("image/")
  }
})

test("Kennismaken op de telefoon: niets onzichtbaars over de pagina, scrollen werkt ook met geluid aan", async ({ browser }) => {
  const context = await browser.newContext({ ...devices["iPhone 13"] })
  const page = await context.newPage()
  await page.addInitScript(() => sessionStorage.setItem("app", "1"))
  await page.goto("/kennismaken")
  await expect(page.locator(".paneel").first()).toBeHidden()
  await expect(page.locator(".paneel").last()).toBeHidden()
  await page.goto("/")
  await page.evaluate(() => { sessionStorage.setItem("geluid", "1"); (window as unknown as { ga: (a: string) => void }).ga("/kennismaken") })
  await expect(page.locator(".kader.aan")).toBeVisible()
  const cdp = await context.newCDPSession(page)
  const vinger = (type: "touchStart" | "touchMove" | "touchEnd", y?: number) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: y ? [{ x: 190, y }] : [] })
  await vinger("touchStart", 480)
  for (let y = 450; y >= 150; y -= 30) await vinger("touchMove", y)
  await vinger("touchEnd")
  await expect.poll(() => page.evaluate(() => (document.querySelector(".kader.aan") as HTMLIFrameElement).contentWindow!.scrollY)).toBeGreaterThan(200)
  await context.close()
})

test("voet: alle links bestaan, en het dashboard vraagt om inloggen", async ({ page, request }) => {
  for (const pagina of ["/", "/kennismaken", "/de/over", "/shop", "/en/shop/vijverrand", "/faq"]) {
    await page.goto(pagina)
    const links = await page.locator("footer nav a").evaluateAll((l) => l.map((a) => a.getAttribute("href")!))
    expect(links, pagina).toContain("/dashboard")
    await page.setViewportSize({ width: 390, height: 800 })
    expect(await page.locator("footer nav a:visible").evaluateAll((l) => new Set(l.map((a) => Math.round(a.getBoundingClientRect().left))).size), `${pagina}: twee kolommen`).toBe(2)
    expect(await page.locator("footer nav a").evaluateAll((l) => l.filter((a) => a.getBoundingClientRect().right > innerWidth - 10).map((a) => a.textContent)), pagina).toEqual([])
    for (const href of links.filter((h) => h.startsWith("/") && h !== "/dashboard")) expect((await request.get(href)).status(), `${pagina} → ${href}`).toBe(200)
  }
  const r = await request.get("/dashboard", { maxRedirects: 0 })
  expect(r.status()).toBe(307)
  expect(r.headers().location).toContain("/api/inloggen")
})

test("omlaag trekken vernieuwt, doortrekken gaat een pagina terug", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true })
  const page = await context.newPage()
  const cdp = await context.newCDPSession(page)
  const trek = async (ver: number) => {
    await page.evaluate(() => Object.assign(window, { oud: true }))
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: 200, y: 150 }] })
    for (let d = 10; d <= ver; d += 10) await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: 200, y: 150 + d }] })
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] })
  }
  const vers = () => page.evaluate(() => !("oud" in window)).catch(() => false)
  for (const pagina of ["/", "/werk"]) {
    await page.goto(pagina)
    await trek(40)
    await page.waitForTimeout(600)
    expect(await vers(), `${pagina}: te kort getrokken`).toBe(false)
    await trek(140)
    await expect.poll(vers, { message: pagina }).toBe(true)
    await page.waitForLoadState()
    expect(new URL(page.url()).pathname).toBe(pagina)
  }
  await trek(360)
  await expect(page).toHaveURL(/\/$/)
  await context.close()
})

test("proefbetaling van 1 euro: alleen na inloggen", async ({ request }) => {
  const r = await request.get("/tuinen/cadeaubon/proef", { maxRedirects: 0 })
  expect(r.status()).toBe(307)
  expect(r.headers().location).toContain("/api/inloggen")
})

test("cookies: geen cookies en dus geen melding, het menu legt het uit", async ({ page, context }) => {
  await page.setViewportSize({ width: 390, height: 800 })
  await page.goto("/")
  await expect(page.locator("#cookies")).toBeHidden()
  expect(await context.cookies()).toEqual([])
  await page.locator('.dock [popovertarget="menu"]').click()
  await page.locator('#menu [data-paneel="cookies"]').click()
  await expect(page.locator("#cookies")).toBeVisible()
  await expect(page.locator("#cookies")).toContainText("geen cookies")
  await expect(page.locator("#cookies button")).toHaveCount(0)
})

test("cookies: komt er een dienst bij, dan vraagt de site het en laadt die pas na Toestaan", async ({ page }) => {
  let geladen = 0
  await page.route("**/proefdienst.js", (r) => { geladen++; return r.fulfill({ contentType: "text/javascript", body: "" }) })
  await page.addInitScript(() => { Object.assign(window, { COOKIES: [{ naam: "Proefdienst", script: "/proefdienst.js" }] }) })
  await page.goto("/over")
  const vraag = page.locator("#cookies")
  await expect(vraag).toContainText("Proefdienst")
  await vraag.getByRole("button", { name: "Weigeren" }).click()
  await page.reload()
  await expect(vraag).toBeHidden()
  expect(geladen).toBe(0)
  await page.locator('.zij [data-paneel="cookies"]').click()
  await vraag.getByRole("button", { name: "Toestaan" }).click()
  await expect.poll(() => geladen).toBe(1)
  await page.reload()
  await expect(vraag).toBeHidden()
  await expect.poll(() => geladen).toBe(2)
})

test("WCAG: springlink, knoppen met een naam en labels die met Escape weggaan", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto("/prijzen")
  await page.keyboard.press("Tab")
  await expect(page.getByRole("link", { name: "Naar de inhoud" })).toBeInViewport()
  await page.keyboard.press("Enter")
  await expect(page.locator("main")).toBeFocused()
  const knop = page.getByRole("button", { name: "Instellingen" }), label = page.locator(".zij span", { hasText: "Instellingen" })
  await knop.hover()
  await expect(label).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(label).toBeHidden()
})
