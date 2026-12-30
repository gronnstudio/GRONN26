// Zet de nieuwe site (repo gronnstudio/g27, gewone HTML) klaar in public/g27.
// Eerst `npm run build` (titels, omschrijvingen en JSON-LD komen uit de huidige
// pagina's, zodat Google ze terugkent), dan: node scripts/g27.mjs ../g27
// Aan of uit gaat met G27_AAN, zie docs/deployment/g27.md.
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs"
import { dirname, join } from "node:path"

const BRON = process.argv[2]
if (!BRON || !existsSync(join(BRON, "index.html"))) throw new Error("Geef de map van g27 mee: node scripts/g27.mjs ../g27")
const DOEL = "public/g27"
const BUILD = ".next/server/app"
const SITE = "https://gronn.studio"
// Zonder build vallen alle titels en gegevens voor Google stil weg (gebeurd op 28 dec 2026, PR #361).
if (!existsSync(join(BUILD, "index.html"))) throw new Error("Draai eerst npm run build: daar komen de titels en omschrijvingen uit")

const alles = readdirSync(BRON, { recursive: true }).map(String).filter((f) => !/^(\.git|bron)(\/|$)/.test(f))
const paginas = alles.filter((f) => f.endsWith(".html"))
rmSync(DOEL, { recursive: true, force: true })

const schrijf = (f, inhoud) => {
  mkdirSync(dirname(join(DOEL, f)), { recursive: true })
  writeFileSync(join(DOEL, f), inhoud)
}
// Bestanden krijgen /g27/ ervoor, links naar pagina's blijven zoals ze zijn.
const bestanden = (t) =>
  t
    .replace(/(["'`(])\/?((?:img|film|documenten|geluid)\/)/g, "$1/g27/$2")
    .replace(/(["'`])\/?([\w-]+\.(?:css|js|woff2))(?=["'`])/g, "$1/g27/$2")
    .replaceAll(`${SITE}/tuinen/`, "/tuinen/")

let html = ""
for (const f of paginas) {
  const naam = f.slice(0, -5)
  const pad = `/${naam}`.replace(/\/index$/, "") || "/"
  // Nederlands staat op de gewone adressen, Engels en Duits onder /en en /de.
  const taal = pad.match(/^\/(en|de)(?=\/|$)/)?.[1] ?? "nl"
  const kaal = taal === "nl" ? pad : pad.slice(3) || "/"
  const adres = (t) => SITE + (t === "nl" ? "" : `/${t}`) + (kaal === "/" ? "" : kaal)
  let t = bestanden(readFileSync(join(BRON, f), "utf8"))
  const oud = existsSync(join(BUILD, f)) ? readFileSync(join(BUILD, f), "utf8") : ""
  const uit = (tekst, re) => tekst.match(re)?.[1]
  const titel = uit(oud, /<title>(.*?)<\/title>/) ?? uit(t, /<title>(.*?)<\/title>/).replace(/, GRØNN Studio$/, " · GRØNN Studio")
  const oms = uit(oud, /<meta name="description" content="(.*?)"/) ?? uit(t, /<meta name="description" content="(.*?)"/)
  const beeld = uit(t, /<img src="(\/g27\/img\/[^"]+\.jpg)"/) ?? "/projecten/vijverrenovatie/F08-2.jpg"
  const ld = [...oud.matchAll(/<script type="application\/ld\+json">.*?<\/script>/gs)].map((m) => m[0])
  const kop = [
    kaal === "/kennismaken/bedankt"
      ? '<meta name="robots" content="noindex">'
      : `<link rel="canonical" href="${adres(taal)}">` +
        ["nl", "en", "de"].map((t) => `<link rel="alternate" hreflang="${t}" href="${adres(t)}">`).join("") +
        `<link rel="alternate" hreflang="x-default" href="${adres("nl")}">`,
    `<title>${titel}</title>`,
    `<meta name="description" content="${oms}">`,
    `<meta property="og:title" content="${titel}">`,
    `<meta property="og:description" content="${oms}">`,
    `<meta property="og:image" content="${SITE}${beeld}">`,
    `<meta property="og:type" content="website"><meta property="og:locale" content="${{ nl: "nl_NL", en: "en_GB", de: "de_DE" }[taal]}"><meta property="og:site_name" content="GRØNN Studio">`,
    '<meta name="twitter:card" content="summary_large_image">',
    '<link rel="icon" href="/icon.png?v=4" type="image/png"><link rel="apple-touch-icon" href="/apple-icon.png?v=4"><link rel="manifest" href="/manifest.webmanifest">',
    ...ld,
    // Bezoeken en laadsnelheid, zoals op de rest van de site (zonder cookies); niet in het voorproefje van de volgende pagina.
    `<script>if(self===top)for(const s of["insights","speed-insights"])document.head.append(Object.assign(document.createElement("script"),{src:"/_vercel/"+s+"/script.js"}))</script>`,
  ].join("\n")
  t = t
    .replace(/<meta name="robots"[^>]*>\n/, "")
    .replace(/<link rel="icon"[^\n]*\n/, "")
    .replace(/<meta name="description"[^>]*>\n/, "")
    .replace(/<title>.*?<\/title>/, () => kop)
  schrijf(f, t)
  html += t
}
for (const f of alles.filter((f) => /^[^/]+\.(css|js)$/.test(f))) {
  const t = bestanden(readFileSync(join(BRON, f), "utf8"))
  schrijf(f, t)
  html += t
}
// Alleen de beelden die echt gebruikt worden; film, geluid en pdf's in hun geheel.
const los = alles.filter((f) => /^(film|documenten|geluid)\/.+\.\w+$/.test(f) || f.endsWith(".woff2") || (/^img\/.+\.\w+$/.test(f) && html.includes(`/g27/${f}`)))
for (const f of los) {
  mkdirSync(dirname(join(DOEL, f)), { recursive: true })
  cpSync(join(BRON, f), join(DOEL, f))
}
console.log(`${paginas.length} pagina's en ${los.length} bestanden in ${DOEL}`)
