import type { NextConfig } from "next"
import { readdirSync } from "node:fs"
import { join } from "node:path"
import { g27Bestand, g27Paginas } from "./src/lib/g27"

// De wireframes (WF-001 en verder) blijven als statische HTML bestaan onder
// /wireframes, met de naslag op /wireframes/archief. Ze stonden tot 5 okt 2026
// in de root; oude links worden doorgestuurd.
const WIREFRAMES = readdirSync(join(process.cwd(), "public/wireframes"))
  .filter((f) => f.endsWith(".html") && f !== "index.html")
  .map((f) => f.slice(0, -5))

// Namen die nu een echte pagina zijn (of die hieronder een eigen doorverwijzing
// hebben, zoals vijvers en tuinen), sturen we niet door.
const ECHTE_PAGINAS = new Set(["vijvers", "tuinen", "werk", "over", "kennismaken", "faq", "privacy", "404"])

// Adressen van de vorige site (gronn.studio tot 5 okt 2026). Ze staan nog in
// Google, in mails en op sociale media; zonder deze regels gaven ze een 404.
// Engels was zonder voorvoegsel, Nederlands onder /nl; beide komen uit op de
// ene nieuwe pagina.
const OUD: [string, string][] = [
  ["/projects", "/werk"],
  ["/projects/vijverrenovatie-twee-vijvers-waterval-beekloop", "/werk/vijverrenovatie"],
  ["/projects/terras-geulle-24-m2-betontegels", "/werk/terras-geulle"],
  ["/projects/:slug", "/werk"],
  ["/services", "/werk#vijvers"],
  ["/diensten", "/prijzen"],
  ["/diensten/:slug", "/prijzen"],
  ["/studio", "/over"],
  ["/contact", "/kennismaken"],
  ["/stack", "/techniek"],
  ["/calendar", "/"],
  ["/herfstbeurt", "/werk#vijvers"],
  ["/checklist", "/kennismaken"],
  ["/winkel", "/"],
  ["/voorwaarden-zakelijk", "/voorwaarden"],
  ["/journal", "/werk"],
  ["/journal/:slug", "/werk"],
  ["/kennisbank", "/faq"],
  ["/kennisbank/:slug*", "/faq"],
  ["/easter-eggs", "/"],
  ["/portaal", "/kennismaken"],
]

// De nieuwe site (G27) staat als gewone HTML in public/g27. Met G27_AAN=1 komen
// die pagina's voor de huidige te staan; dashboard, kassa, offertes en API
// blijven gelijk. Zonder de variabele verandert er niets. Zie docs/deployment/g27.md.
const G27 = process.env.G27_AAN === "1" ? g27Paginas() : []
// Eerste deel van de Engelse adressen die echt bestaan (/en/werk, /en/shop/…).
const EN = [...new Set(G27.filter((pad) => pad.startsWith("/en/")).map((pad) => pad.split("/")[2]))].join("|")
// Pagina's die in de nieuwe site zijn opgegaan. Tijdelijk (307), zodat uitzetten echt terug is.
const G27_OP: [string, string][] = [
  ["/vijvers", "/vijvers/aanleggen"],
  ["/tuinen", "/werk"],
  ["/tuinen/borderpakketten", "/shop"],
  ["/tuinen/materialen", "/werk"],
  ["/start-een-project", "/kennismaken"],
  ["/services", "/prijzen"],
  ["/herfstbeurt", "/prijzen"],
  ["/winkel", "/shop"],
  ["/techniek", "/over"],
  ["/stack", "/over"],
  ["/merk", "/over"],
  ["/colofon", "/voorwaarden"],
  ["/journal", "/journaal"],
  ["/journal/:slug", "/journaal"],
]

const nextConfig: NextConfig = {
  // Foto's als AVIF waar de browser dat kan (kleiner bij dezelfde scherpte), anders WebP.
  images: { formats: ["image/avif", "image/webp"] },
  // Prijslijsten van leveranciers als CSV naar de catalogus (29 okt 2026):
  // die van Tuinvariant is 0,8 MB, de standaardgrens is 1 MB. Vercel zelf stopt bij 4,5 MB.
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
  // De digitale gidsen staan versleuteld buiten public/ (alleen voor kopers) en gaan mee met de downloadroute.
  outputFileTracingIncludes: { "/api/gids": ["./prive/gidsen/*.enc"] },
  async headers() {
    return [
      // Basisbeveiliging (21 okt 2026): geen inbedding op andere sites, geen
      // raden naar bestandstypen, alleen het domein als verwijzer, en camera
      // en locatie dicht. De microfoon blijft voor de assistent in het dashboard.
      {
        source: "/:pad*",
        headers: [
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), geolocation=(), microphone=(self), payment=(), usb=()" },
        ],
      },
      // De wireframes zijn werkmateriaal: nooit in zoekmachines.
      { source: "/wireframes/:pad*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
      // De kale bestanden van de nieuwe site: alleen de pagina's zelf horen in Google.
      { source: "/g27/:pad*.html", headers: [{ key: "X-Robots-Tag", value: "noindex" }] },
      { source: "/g27/:map(img|film|geluid)/:pad*", headers: [{ key: "Cache-Control", value: "public, max-age=86400" }] },
      // Alleen gronn.studio in Google: gronn26.vercel.app toont dezelfde site (24 nov 2026).
      { source: "/:pad*", has: [{ type: "host", value: ".*\\.vercel\\.app" }], headers: [{ key: "X-Robots-Tag", value: "noindex" }] },
    ]
  },
  async rewrites() {
    return {
      beforeFiles: G27.map((pad) => ({ source: pad, destination: g27Bestand(pad) })),
      afterFiles: [
        { source: "/wireframes", destination: "/wireframes/index.html" },
        { source: "/wireframes/:naam((?!.*\\.).*)", destination: "/wireframes/:naam.html" },
      ],
      fallback: [],
    }
  },
  async redirects() {
    const g27 = G27.length
      ? G27_OP.flatMap(([van, naar]) => ["", "/nl", "/en"].map((taal) => ({ source: `${taal}${van}`, destination: naar, permanent: false })))
      : []
    const oud = OUD.flatMap(([van, naar]) => [
      { source: van, destination: naar, permanent: true },
      { source: `/nl${van}`, destination: naar, permanent: true },
      { source: `/en${van}`, destination: naar, permanent: true },
    ])
    const talen = [
      { source: "/nl", destination: "/", permanent: true },
      // overige /nl/… en /en/… (faq, privacy, voorwaarden, …) bestaan zonder voorvoegsel
      { source: "/nl/:pad*", destination: "/:pad*", permanent: true },
      ...(EN
        ? // de nieuwe site heeft Engels; alleen wat daar niet bestaat gaat naar het Nederlands
          [{ source: `/en/:deel((?!(?:${EN})$)[^/]+)/:pad*`, destination: "/:deel/:pad*", permanent: false }]
        : [
            { source: "/en", destination: "/", permanent: true },
            { source: "/en/:pad*", destination: "/:pad*", permanent: true },
          ]),
    ]
    // Beheer heet sinds 10 okt 2026 Dashboard (eigenaar: "maak van beheer dashboard").
    const dashboard = [
      { source: "/beheer", destination: "/dashboard", permanent: true },
      { source: "/beheer/:pad*", destination: "/dashboard/:pad*", permanent: true },
    ]
    // De QR-code op het tuinbord wijst naar /bord (eigenaar, 15 okt 2026). Staat
    // het bord bij een project, dan wijst deze regel naar dat project; tijdelijk,
    // zodat browsers de bestemming niet onthouden. Sinds 26 nov 2026 naar de
    // voorpagina (eigenaar: "verwijs hem voor nu naar de hoofdpagina").
    const bord = [{ source: "/bord", destination: "/", permanent: false }]
    // Vijvers, Tuinen en Werk zijn sinds 13 dec 2026 één pagina Werk (eigenaar:
    // weinig meerwaarde in drie pagina's). De vijverpagina's voor Google en de
    // pagina's onder /tuinen/ blijven waar ze zijn.
    const werk = [
      { source: "/vijvers", destination: "/werk#vijvers", permanent: true },
      { source: "/tuinen", destination: "/werk#tuinen", permanent: true },
    ]
    // De blog heet sinds 22 okt 2026 Journaal (eigenaar koos de naam).
    const journaal = [
      { source: "/blog", destination: "/journaal", permanent: true },
      // alleen pagina-slugs (zonder punt): de foto's in /public/blog moeten gewoon laden
      { source: "/blog/:slug([^.]+)", destination: "/journaal/:slug", permanent: true },
    ]
    return [...g27, ...oud, ...talen, ...werk, ...dashboard, ...bord, ...journaal, ...WIREFRAMES.filter((n) => !ECHTE_PAGINAS.has(n)).map((n) => ({
      source: `/${n}`,
      destination: `/wireframes/${n}`,
      permanent: false,
    }))]
  },
}

export default nextConfig
