// De onderdelen van het CRM. Eén lijst: het menu, de sneltoetsen en het zoekvenster (Ctrl K) lezen hieruit.
export type Teller = "aanvragen" | "doorlichtingen" | "offertes" | "facturen" | "projecten" | "onderhoud" | "concepten"
export type Onderdeel = { naam: string; href: string; teller?: Teller; ook?: string[] }
/** `toets`: de letter na G. `pad`: het lijnicoon in het menu, op 24 bij 24. */
export type Vak = { naam: string; toets?: string; teller?: Teller; pad: string; onderdelen: Onderdeel[] }

/** Het menu links (Nick, 24 dec 2026). De schermen van een vak staan bovenaan de pagina. `ook`: paden die er ook bij horen. */
export const VAKKEN: Vak[] = [
  {
    naam: "Overzicht",
    toets: "H",
    pad: "M4 11l8-7 8 7v9H4z",
    onderdelen: [
      { naam: "Overzicht", href: "/dashboard" },
      { naam: "Alle klanten", href: "/dashboard/klanten" },
      { naam: "Drafts en log", href: "/dashboard/log", teller: "concepten" },
    ],
  },
  { naam: "Pipeline", toets: "B", pad: "M4 5h5v14H4zM11 5h5v9h-5zM18 5h3v5h-3z", onderdelen: [{ naam: "Pipeline", href: "/dashboard/pipeline" }] },
  { naam: "Aanvragen", toets: "V", teller: "aanvragen", pad: "M4 6h16v12H4zM4 7l8 6 8-6", onderdelen: [{ naam: "Aanvragen", href: "/dashboard/aanvragen" }, { naam: "Doorlichtingen", href: "/dashboard/doorlichtingen", teller: "doorlichtingen" }] },
  { naam: "Ontwerpen", toets: "O", pad: "M4 20l1-5L16 4l4 4L9 19zM13 7l4 4", onderdelen: [{ naam: "Ontwerpen", href: "/dashboard/ontwerpen" }] },
  {
    naam: "Offertes",
    toets: "P",
    teller: "offertes",
    pad: "M6 3h9l4 4v14H6zM9 12h7M9 16h7",
    onderdelen: [
      { naam: "Offertes", href: "/dashboard/offertes" },
      { naam: "Calculaties", href: "/dashboard/calculaties", ook: ["/dashboard/calculatie"] },
      { naam: "Prijs berekenen", href: "/dashboard/prijs" },
    ],
  },
  {
    naam: "Projecten",
    toets: "W",
    teller: "projecten",
    pad: "M4 20l9-9M11 5l8 8M14 2l8 8-4 3-7-7z",
    onderdelen: [
      { naam: "Projecten", href: "/dashboard/projecten" },
      { naam: "Foto's en video's", href: "/dashboard/media" },
      { naam: "Samenwerkingen", href: "/dashboard/samenwerkingen" },
    ],
  },
  { naam: "Papierwinkel", toets: "D", pad: "M3 6h7l2 3h9v10H3z", onderdelen: [{ naam: "Papierwinkel", href: "/dashboard/papierwinkel" }, { naam: "Drive", href: "/dashboard/drive" }] },
  {
    naam: "Agenda",
    toets: "A",
    pad: "M4 6h16v14H4zM4 10.5h16M8 3v5M16 3v5",
    onderdelen: [
      { naam: "Agenda", href: "/dashboard/planning" },
      { naam: "Uren", href: "/dashboard/uren" },
    ],
  },
  {
    naam: "Geld",
    toets: "E",
    teller: "facturen",
    pad: "M18 6.5a7 7 0 1 0 0 11M4 10.5h9M4 13.5h9",
    onderdelen: [
      { naam: "Geld", href: "/dashboard/geld" },
      { naam: "Facturen", href: "/dashboard/facturen", teller: "facturen" },
      { naam: "Inkoop", href: "/dashboard/inkoop" },
    ],
  },
  { naam: "Onderhoud", teller: "onderhoud", pad: "M20 12a8 8 0 1 1-3-6M20 3v5h-5", onderdelen: [{ naam: "Onderhoud", href: "/dashboard/onderhoud" }] },
  {
    naam: "Studio",
    toets: "S",
    pad: "M4 6h16v13H4zM4 10.5h16M8 6l3 4.5M13 6l3 4.5",
    onderdelen: [
      { naam: "Studio", href: "/dashboard/studio" },
      { naam: "Wat werkt", href: "/dashboard/instagram" },
      { naam: "Brein", href: "/dashboard/studio/brein" },
      { naam: "Feed", href: "/dashboard/social" },
    ],
  },
  {
    naam: "Instellingen",
    pad: "M4 8h10M18 8h2M4 16h2M10 16h10M14 6v4M8 14v4",
    onderdelen: [
      { naam: "Instellingen", href: "/dashboard/instellingen" },
      { naam: "Catalogus", href: "/dashboard/catalogus" },
      { naam: "Leveranciers", href: "/dashboard/leveranciers" },
      { naam: "Vragenlijst", href: "/dashboard/vragenlijst" },
      { naam: "Mailing", href: "/dashboard/mailing" },
      { naam: "Links", href: "/dashboard/links" },
    ],
  },
]

/** G en dan een letter. De klantentabel en de doorlichtingen hebben een eigen toets, naast de vakken. */
export const SPRONGEN = [...VAKKEN.filter((v) => v.toets).map((v) => ({ naam: v.naam, toets: v.toets!, href: v.onderdelen[0].href })), { naam: "Alle klanten", toets: "K", href: "/dashboard/klanten" }, { naam: "Doorlichtingen", toets: "T", href: "/dashboard/doorlichtingen" }]

/** Het vak en het onderdeel waar een pad onder valt: het langste dat past. */
export function plekVan(pad: string): { vak: Vak; onderdeel: Onderdeel } | undefined {
  let beste: { vak: Vak; onderdeel: Onderdeel; lang: number } | undefined
  for (const vak of VAKKEN)
    for (const onderdeel of vak.onderdelen)
      for (const h of [onderdeel.href, ...(onderdeel.ook ?? [])])
        if ((pad === h || (h !== "/dashboard" && pad.startsWith(`${h}/`))) && h.length > (beste?.lang ?? 0)) beste = { vak, onderdeel, lang: h.length }
  return beste
}

export const ONDERDELEN = VAKKEN.flatMap((v) => v.onderdelen)

/** Wat je met ⌘K meteen kunt beginnen. */
export const NIEUW: { naam: string; href: string; uitleg: string }[] = [
  { naam: "Klant", href: "/dashboard/klanten?nieuw=1", uitleg: "Contact of lead" },
  { naam: "Aanvraag", href: "/dashboard/aanvragen?nieuw=1", uitleg: "WhatsApp of telefoontje" },
  { naam: "Calculatie", href: "/dashboard/prijs", uitleg: "Rekenblad, bewaren bij een klant" },
  { naam: "Afspraak", href: "/dashboard/planning?nieuw=1", uitleg: "In de planning" },
  { naam: "Ontwerp", href: "/dashboard/ontwerpen?nieuw=1", uitleg: "Tekening of link bij een klant" },
  { naam: "Uren", href: "/dashboard/uren?nieuw=1", uitleg: "Een werkdag invullen" },
  { naam: "Inkoopfactuur", href: "/dashboard/inkoop?nieuw=1", uitleg: "Factuur van een leverancier" },
  { naam: "Catalogusitem", href: "/dashboard/catalogus?nieuw=1", uitleg: "Inkoopprijs onthouden" },
]

/** Koekje: bedragen in het dashboard verborgen tot je de browser afsluit of uitlogt. */
export const BEDRAGEN_DICHT = "crm-bedragen-dicht"
