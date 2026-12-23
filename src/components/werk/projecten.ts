import { FOTOS, VIJVER, type Foto } from "@/lib/data/vijverrenovatie"
import { TERRAS, TERRAS_FOTOS } from "@/lib/data/terras-geulle"
import { BEEK, BEEK_FOTOS } from "@/lib/data/parkeerplaats-beek"
import type { L } from "@/lib/i18n"

// De twee echte projecten, in de vorm die /werk en "Volgend project" nodig
// hebben. Titels, type, plaats en status komen uit de data; code, jaar en
// korte naam komen uit het wireframe (WF-012). Een project zonder plaats
// toont "—": de vijvertekst noemt er geen, en er wordt er geen bedacht.

export type WerkProject = {
  href: string
  code: string
  jaar: string
  titel: L
  naam: L
  type: L
  plaats: string
  status: L
  /** Het beeld in lijst en raster: hetzelfde als bovenaan de projectpagina, zodat het ernaartoe kan groeien. */
  foto: Foto
  /** Uitsnede van dat beeld (object-position), als het belangrijke deel aan een rand zit. */
  brandpunt?: string
  /** Naam voor de View Transition tussen lijst en projectpagina. */
  morph: string
}

export const WERK: WerkProject[] = [
  {
    href: "/werk/vijverrenovatie",
    code: "GR / 001",
    jaar: "2026",
    titel: { nl: VIJVER.titel, en: VIJVER.en.titel },
    naam: { nl: VIJVER.categorie, en: VIJVER.en.categorie },
    type: { nl: VIJVER.categorie, en: VIJVER.en.categorie },
    plaats: "Elsloo",
    status: { nl: VIJVER.status, en: VIJVER.en.status },
    foto: FOTOS.F10 as Foto,
    // de rode canna staat linksboven (eigenaar, 13 dec 2026: "beter in beeld")
    brandpunt: "0% 0%",
    morph: "project-vijverrenovatie",
  },
  {
    href: "/werk/terras-geulle",
    code: "GR / 002",
    jaar: "2026",
    titel: { nl: TERRAS.titel, en: TERRAS.en.titel },
    naam: { nl: "Terras Geulle", en: "Patio Geulle" },
    type: { nl: TERRAS.categorie, en: TERRAS.en.categorie },
    plaats: "Geulle",
    status: { nl: TERRAS.status, en: TERRAS.en.status },
    foto: TERRAS_FOTOS.hoofd,
    morph: "project-terras-geulle",
  },
  {
    href: "/werk/parkeerplaats-beek",
    code: "GR / 003",
    jaar: "2026",
    titel: { nl: BEEK.titel, en: BEEK.en.titel },
    naam: { nl: "Parkeerplaats Beek", en: "Parking area Beek" },
    type: { nl: BEEK.categorie, en: BEEK.en.categorie },
    plaats: "Beek",
    status: { nl: BEEK.status, en: BEEK.en.status },
    foto: BEEK_FOTOS.hoofd,
    morph: "project-parkeerplaats-beek",
  },
]

/** Het project na dit project, rond: na het laatste komt het eerste. */
export const volgende = (href: string) => {
  const i = WERK.findIndex((p) => p.href === href)
  return WERK[(i + 1) % WERK.length]
}
