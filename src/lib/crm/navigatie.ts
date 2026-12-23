import type { Icoon } from "@/components/crm/iconen"

// De onderdelen van het bedrijfssysteem, in de volgorde van de zijbalk. Eén
// lijst: de zijbalk, het zoekvenster (⌘K) en "+ Nieuw" lezen hieruit, zodat
// een nieuw onderdeel op één plek bij komt.
export type Onderdeel = { href: string; naam: string; icoon: Icoon; teller?: "vandaag" | "aanvragen" | "facturen" }

/** Wat je elke dag gebruikt: altijd zichtbaar (Nick koos richting A, 23 dec 2026). */
export const HOOFD: Onderdeel[] = [
  { href: "/dashboard", naam: "Vandaag", icoon: "vandaag", teller: "vandaag" },
  { href: "/dashboard/klanten", naam: "Klanten", icoon: "klanten" },
  { href: "/dashboard/planning", naam: "Planning", icoon: "planning" },
  { href: "/dashboard/offertes", naam: "Offertes", icoon: "offerte" },
  { href: "/dashboard/facturen", naam: "Facturen", icoon: "factuur", teller: "facturen" },
]

/** De rest: twee groepen die je openklapt. */
export const GROEPEN: { naam: string; icoon: Icoon; onderdelen: Onderdeel[] }[] = [
  {
    naam: "Rekenen",
    icoon: "calculaties",
    onderdelen: [
      { href: "/dashboard/calculaties", naam: "Calculaties", icoon: "calculaties" },
      { href: "/dashboard/prijs", naam: "Prijs berekenen", icoon: "prijs" },
      { href: "/dashboard/catalogus", naam: "Catalogus", icoon: "catalogus" },
      { href: "/dashboard/leveranciers", naam: "Leveranciers", icoon: "leveranciers" },
      { href: "/dashboard/vragenlijst", naam: "Vragenlijst", icoon: "vragenlijst" },
    ],
  },
  {
    naam: "Bedrijf",
    icoon: "menu",
    onderdelen: [
      { href: "/dashboard/aanvragen", naam: "Aanvragen", icoon: "aanvragen", teller: "aanvragen" },
      { href: "/dashboard/geld", naam: "Geld en papieren", icoon: "geld" },
      { href: "/dashboard/inkoop", naam: "Inkoopfacturen", icoon: "inkoop" },
      { href: "/dashboard/uren", naam: "Uren", icoon: "uren" },
      { href: "/dashboard/media", naam: "Media", icoon: "media" },
      { href: "/dashboard/social", naam: "Social", icoon: "social" },
      { href: "/dashboard/instagram", naam: "Instagram", icoon: "instagram" },
      { href: "/dashboard/links", naam: "Links", icoon: "links" },
    ],
  },
]

export const ONDERDELEN = [...HOOFD, ...GROEPEN.flatMap((g) => g.onderdelen)]

/** Het onderdeel waar een pad onder valt: het langste dat past. */
export const onderdeelVan = (pad: string) =>
  ONDERDELEN.filter((o) => pad === o.href || (o.href !== "/dashboard" && pad.startsWith(`${o.href}/`)))
    .sort((a, b) => b.href.length - a.href.length)[0]

/** Wat je met "+ Nieuw" of ⌘K meteen kunt beginnen. */
export const NIEUW: { naam: string; href: string; uitleg: string }[] = [
  { naam: "Klant", href: "/dashboard/klanten?nieuw=1", uitleg: "Contact of lead" },
  { naam: "Aanvraag", href: "/dashboard/aanvragen?nieuw=1", uitleg: "WhatsApp of telefoontje" },
  { naam: "Calculatie", href: "/dashboard/prijs", uitleg: "Rekenblad, bewaren bij een klant" },
  { naam: "Afspraak", href: "/dashboard/planning?nieuw=1", uitleg: "In de planning" },
  { naam: "Uren", href: "/dashboard/uren", uitleg: "Een werkdag invullen" },
  { naam: "Inkoopfactuur", href: "/dashboard/inkoop", uitleg: "Factuur van een leverancier" },
  { naam: "Catalogusitem", href: "/dashboard/catalogus#nieuw", uitleg: "Inkoopprijs onthouden" },
]
