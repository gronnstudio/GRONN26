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
  /** Beginsituatie, keuze en wat er gemaakt is (Nicks prompt, 15 dec 2026), alleen uit de projecttekst. */
  kort: { begin: L; keuze: L; gemaakt: L }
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
    kort: {
      begin: { nl: "Een bestaande vijver onder een net, met een filter dat hersteld moest worden.", en: "An existing pond under a net, with a filter that needed repair." },
      keuze: { nl: "Twee vijvers, een waterval en een beekloop verbinden tot één watersysteem.", en: "Connect two ponds, a waterfall and a stream into one water system." },
      gemaakt: { nl: "Circa 5.000 liter water in één systeem, met techniek, beplanting en een natuurlijke afwerking. Ongeveer 120 uur werk.", en: "About 5,000 litres of water in one system, with technology, planting and a natural finish. About 120 hours of work." },
    },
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
    kort: {
      begin: { nl: "Een ruwe ondergrond. De materialen lagen er al, maar stratenmakers waren te duur of pas volgend jaar beschikbaar.", en: "Rough ground. The materials were already there, but paviours were too expensive or not available until next year." },
      keuze: { nl: "Eerst de voorbereiding goed, met het water de goede kant op: die bepaalt het resultaat.", en: "Get the preparation right first, with the water running the right way: that determines the result." },
      gemaakt: { nl: "24 m² betontegels van 60 × 60 × 4 cm, in twee dagen gelegd.", en: "24 m² of 60 × 60 × 4 cm concrete tiles, laid in two days." },
    },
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
    kort: {
      begin: { nl: "Een stuk tuin bij een kapsalon in Beek dat plaats moest maken voor parkeren.", en: "A piece of garden at a hair salon in Beek that had to make way for parking." },
      keuze: { nl: "Rode en grijze klinkers door elkaar, in halfsteensverband, met een antraciet rand. De klant koos de kleuren.", en: "Red and grey pavers mixed, in stretcher bond, with an anthracite border. The client chose the colours." },
      gemaakt: { nl: "Grond eruit na een KLIC-melding, een zandbed erin en circa 77 m² klinkers.", en: "Soil out after a KLIC notification, a sand bed in and about 77 m² of pavers." },
    },
  },
]

/** Het project na dit project, rond: na het laatste komt het eerste. */
export const volgende = (href: string) => {
  const i = WERK.findIndex((p) => p.href === href)
  return WERK[(i + 1) % WERK.length]
}
