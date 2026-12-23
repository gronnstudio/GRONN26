// De onderdelen van het CRM. Eén lijst: het menu, het zoekvenster (Ctrl K) en "Nieuw" lezen hieruit.
export type Onderdeel = { naam: string; href: string; teller?: "aanvragen" | "facturen"; ook?: string[] }
export type Vak = { naam: string; onderdelen: Onderdeel[] }

/** Vijf vakken; de onderdelen van een vak staan in de regel eronder. `ook`: paden die er ook bij horen. */
export const VAKKEN: Vak[] = [
  { naam: "Vandaag", onderdelen: [{ naam: "Vandaag", href: "/dashboard" }] },
  {
    naam: "Klanten",
    onderdelen: [
      { naam: "Alle klanten", href: "/dashboard/klanten" },
      { naam: "Aanvragen", href: "/dashboard/aanvragen", teller: "aanvragen" },
    ],
  },
  {
    naam: "Werk",
    onderdelen: [
      { naam: "Projecten", href: "/dashboard/projecten" },
      { naam: "Agenda", href: "/dashboard/planning" },
      { naam: "Uren", href: "/dashboard/uren" },
      { naam: "Foto's en video's", href: "/dashboard/media" },
    ],
  },
  {
    naam: "Geld",
    onderdelen: [
      { naam: "Overzicht", href: "/dashboard/geld" },
      { naam: "Offertes", href: "/dashboard/offertes" },
      { naam: "Facturen", href: "/dashboard/facturen", teller: "facturen" },
      { naam: "Inkoop", href: "/dashboard/inkoop" },
      { naam: "Calculaties", href: "/dashboard/calculaties", ook: ["/dashboard/calculatie"] },
      { naam: "Prijs berekenen", href: "/dashboard/prijs" },
    ],
  },
  {
    naam: "Meer",
    onderdelen: [
      { naam: "Instellingen", href: "/dashboard/instellingen" },
      { naam: "Catalogus", href: "/dashboard/catalogus" },
      { naam: "Leveranciers", href: "/dashboard/leveranciers" },
      { naam: "Vragenlijst", href: "/dashboard/vragenlijst" },
      { naam: "Social", href: "/dashboard/social" },
      { naam: "Instagram", href: "/dashboard/instagram" },
      { naam: "Links", href: "/dashboard/links" },
    ],
  },
]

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

/** Wat je met "+ Nieuw" of ⌘K meteen kunt beginnen. */
export const NIEUW: { naam: string; href: string; uitleg: string }[] = [
  { naam: "Klant", href: "/dashboard/klanten?nieuw=1", uitleg: "Contact of lead" },
  { naam: "Aanvraag", href: "/dashboard/aanvragen?nieuw=1", uitleg: "WhatsApp of telefoontje" },
  { naam: "Calculatie", href: "/dashboard/prijs", uitleg: "Rekenblad, bewaren bij een klant" },
  { naam: "Afspraak", href: "/dashboard/planning?nieuw=1", uitleg: "In de planning" },
  { naam: "Uren", href: "/dashboard/uren?nieuw=1", uitleg: "Een werkdag invullen" },
  { naam: "Inkoopfactuur", href: "/dashboard/inkoop?nieuw=1", uitleg: "Factuur van een leverancier" },
  { naam: "Catalogusitem", href: "/dashboard/catalogus?nieuw=1", uitleg: "Inkoopprijs onthouden" },
]
