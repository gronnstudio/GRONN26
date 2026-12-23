// Het nieuwe dashboard naast het oude (Nick, 23 dec 2026: "ik wil een volwaardig CRM", daarna
// "Ja, ga bouwen": het oude blijft staan tot hij ja zegt). Wie /dashboard/nieuw opent krijgt een
// koekje; zolang dat er is staat het nieuwe menu ook om de bestaande schermen heen en gaan
// Vandaag en Klanten naar de nieuwe versie. Zonder koekje verandert er niets.

export const NIEUW_KOEKJE = "crm-nieuw"
export const NIEUW_BASIS = "/dashboard/nieuw"

export const isNieuwPad = (pad: string) => pad === NIEUW_BASIS || pad.startsWith(`${NIEUW_BASIS}/`)

/**
 * De nieuwe plek van een oude pagina, of null als die er (nog) niet is. Een klantkaart met ?tab=
 * blijft oud: daar vul je tuinen, calculaties en gegevens in.
 */
export function nieuwePlek(pad: string, tab?: string | null): string | null {
  if (pad === "/dashboard") return NIEUW_BASIS
  if (pad === "/dashboard/klanten") return `${NIEUW_BASIS}/klanten`
  const klant = /^\/dashboard\/klanten\/([^/]+)$/.exec(pad)
  if (klant && (!tab || tab === "overzicht")) return `${NIEUW_BASIS}/klanten/${klant[1]}`
  return null
}

export type Onderdeel = { naam: string; href: string; teller?: "vandaag" | "aanvragen" | "facturen"; ook?: string[] }
export type Vak = { naam: string; onderdelen: Onderdeel[] }

/** Vijf vakken; de onderdelen van een vak staan in de regel eronder. `ook`: paden die er ook bij horen. */
export const VAKKEN: Vak[] = [
  { naam: "Vandaag", onderdelen: [{ naam: "Vandaag", href: NIEUW_BASIS, teller: "vandaag" }] },
  {
    naam: "Klanten",
    onderdelen: [
      { naam: "Alle klanten", href: `${NIEUW_BASIS}/klanten`, ook: ["/dashboard/klanten"] },
      { naam: "Aanvragen", href: "/dashboard/aanvragen", teller: "aanvragen" },
    ],
  },
  {
    naam: "Werk",
    onderdelen: [
      { naam: "Projecten", href: `${NIEUW_BASIS}/projecten` },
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
      { naam: "Instellingen", href: `${NIEUW_BASIS}/instellingen` },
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
        if ((pad === h || (h !== NIEUW_BASIS && pad.startsWith(`${h}/`))) && h.length > (beste?.lang ?? 0)) beste = { vak, onderdeel, lang: h.length }
  return beste
}
