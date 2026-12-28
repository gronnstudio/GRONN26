import type { MetadataRoute } from "next"
import { STUKKEN } from "@/lib/data/blog"
import { g27Paginas } from "@/lib/g27"
import { VIJVER_PAGINAS } from "@/lib/data/vijver-paginas"

const BASIS = "https://gronn.studio"

// De publieke pagina's. /wireframes staat er bewust niet in.
const NU = [
  "/",
  ...VIJVER_PAGINAS.map((p) => `/vijvers/${p.slug}`),
  "/tuinen/borderpakketten",
  "/tuinen/cadeaubon",
  "/shop",
  "/tuinen/materialen",
  "/prijzen",
  "/werk",
  "/werk/vijverrenovatie",
  "/werk/terras-geulle",
  "/werk/parkeerplaats-beek",
  "/over",
  "/kennismaken",
  "/start-een-project",
  "/faq",
  "/privacy",
  "/voorwaarden",
  "/herroeping",
  "/colofon",
  "/merk",
  "/techniek",
  "/journaal",
]

// Met de nieuwe site aan (G27_AAN) de pagina's daarvan, plus wat ernaast blijft bestaan.
const ROUTES =
  process.env.G27_AAN === "1"
    ? [...g27Paginas().filter((p) => !p.endsWith("/kennismaken/bedankt") && !p.startsWith("/journaal/")), "/tuinen/cadeaubon", "/faq"]
    : NU

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    ...ROUTES.map((pad) => ({ url: pad === "/" ? BASIS : `${BASIS}${pad}` })),
    // journaalstukken met hun datum, zodat Google ziet wat nieuw is
    ...STUKKEN.map((s) => ({ url: `${BASIS}/journaal/${s.slug}`, lastModified: s.datum })),
  ]
}
