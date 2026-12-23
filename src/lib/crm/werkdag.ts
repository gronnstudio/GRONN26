import { klusdagen, onderhoudsbeurten } from "./agenda"
import { betaalstand, geld, hoortBij, isOpen, type Klant, type KlantFase } from "./klant"
import { metBtw, type Inkoop } from "./inkoop"
import { dagenTussen, geldOverzicht, opTeVolgen, plusDagen, vandaagNL } from "./overzicht"

// Rekenwerk voor het nieuwe dashboard: wat er vandaag moet, wat er in de agenda staat en alles wat
// er bij een klant gebeurde op één rij. Puur, zonder opslag, net als overzicht.ts.

const hoofd = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
/** Na zoveel dagen zonder antwoord komt een offerte vanzelf op Vandaag. */
export const OFFERTE_NABELLEN = 7

export type Dagtaak = {
  id: string
  soort: "stap" | "offerte" | "factuur" | "aanvraag" | "agenda"
  /** Wat je doet, als opdracht: "Bel de familie Jansen". */
  kop: string
  naam: string
  wat: string
  /** Dagen te laat; 0 = vandaag. */
  laat: number
  href: string
  klantId?: string
  telefoon?: string
  /** Stuk-id van de factuur of aanvraag-id, voor de knop Gedaan. */
  doel?: string
}

type Bakje = {
  aanvragen: { id: string; datum: string; naam: string; contact: string; wat: string; klaar?: boolean }[]
  planning: { id: string; datum: string; wat: string }[]
}

const euro = (n: number) => `€ ${n.toLocaleString("nl-NL", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}`
const klantPad = (id: string) => `/dashboard/nieuw/klanten/${id}`

function stapKop(naam: string, stap: string) {
  if (/^(na|terug|op)?bel/i.test(stap) || /\b(na|terug|op)?bellen\b/i.test(stap)) return `Bel ${naam}`
  if (/^(app|stuur een app)/i.test(stap)) return `App ${naam}`
  if (/^mail/i.test(stap)) return `Mail ${naam}`
  return naam
}

/** Wat er vandaag moet, wat het langst wacht eerst; nieuwe aanvragen en de agenda van vandaag daarna. */
export function dagtaken(klanten: Klant[], stand: Bakje, nu: string): Dagtaak[] {
  const geldNu = geldOverzicht(klanten, nu)
  const stappen: Dagtaak[] = opTeVolgen(klanten, nu).map((k) => ({
    id: `stap-${k.id}`, soort: "stap", kop: stapKop(k.naam, k.volgende), naam: k.naam, wat: k.volgende || "Opvolgen", laat: dagenTussen(k.opvolgen, nu), href: klantPad(k.id), klantId: k.id, telefoon: k.telefoon,
  }))
  // Een offerte zonder antwoord, tenzij je bij deze klant zelf al een dag hebt gezet. Eén per klant.
  const gezien = new Set<string>()
  const offertes: Dagtaak[] = geldNu.offertesOpen.flatMap((s) => {
    const oud = dagenTussen(s.datum, nu)
    if (s.klant.opvolgen || oud < OFFERTE_NABELLEN || gezien.has(s.klant.id) || !["Aanvraag", "Opname", "Offerte"].includes(s.klant.fase)) return []
    gezien.add(s.klant.id)
    return [{ id: `offerte-${s.klant.id}`, soort: "offerte" as const, kop: `Vraag ${s.klant.naam} naar de offerte`, naam: s.klant.naam, wat: `Offerte van ${euro(s.bedrag)}, ${oud} dagen geleden, nog geen antwoord`, laat: oud - OFFERTE_NABELLEN, href: klantPad(s.klant.id), klantId: s.klant.id, telefoon: s.klant.telefoon }]
  })
  const facturen: Dagtaak[] = klanten.flatMap((k) =>
    k.stukken.flatMap((s) => {
      if (s.soort !== "Factuur") return []
      const b = betaalstand(s, nu)
      if (b.stand !== "te laat") return []
      return [{ id: `factuur-${s.id}`, soort: "factuur" as const, kop: `Herinner ${k.naam} aan de factuur`, naam: k.naam, wat: `${euro(s.bedrag)} staat nog open`, laat: b.dagen, href: `/dashboard/klanten/${k.id}?tab=stukken`, klantId: k.id, doel: s.id }]
    }),
  )
  const aanvragen: Dagtaak[] = stand.aanvragen.filter((a) => !a.klaar).map((a) => ({
    id: `aanvraag-${a.id}`, soort: "aanvraag", kop: `Nieuwe aanvraag van ${a.naam}`, naam: a.naam, wat: a.wat.split("\n")[0] || "Geen bericht erbij", laat: Math.max(0, dagenTussen(vandaagNL(new Date(a.datum)), nu) - 1), href: "/dashboard/aanvragen", doel: a.id, telefoon: a.contact.includes("@") ? "" : a.contact,
  }))
  const agenda: Dagtaak[] = agendaVan(klanten, stand, nu, nu).map((a) => ({ id: `agenda-${a.id}`, soort: "agenda", kop: a.wat, naam: a.wat, wat: "Staat vandaag in de agenda", laat: 0, href: a.href }))
  return [...[...stappen, ...offertes, ...facturen, ...aanvragen].sort((a, b) => b.laat - a.laat), ...agenda]
}

export type Agendaregel = { id: string; datum: string; wat: string; href: string }

/** Klusdagen, onderhoudsbeurten en eigen afspraken van `van` tot en met `tot`, op datum. */
export function agendaVan(klanten: Klant[], stand: Pick<Bakje, "planning">, van: string, tot: string): Agendaregel[] {
  return [...klusdagen(klanten), ...onderhoudsbeurten(klanten, van, tot), ...stand.planning.map((p) => ({ ...p, href: "/dashboard/planning" }))]
    .filter((p) => p.datum >= van && p.datum <= tot)
    .map(({ id, datum, wat, href }) => ({ id, datum, wat, href }))
    .sort((a, b) => a.datum.localeCompare(b.datum))
}

/** De agenda van één klant: zijn klusdagen en de eigen afspraken waar zijn naam in staat. */
export const agendaBij = (k: Klant, stand: Pick<Bakje, "planning">, van: string): Agendaregel[] =>
  agendaVan([k], { planning: stand.planning.filter((p) => hoortBij(k, p.wat)) }, van, plusDagen(van, 365))

export type Logregel = { id: string; datum: string; soort: "Gesprek" | "Geld" | "Uren" | "Overig"; wie: string; tekst: string; rechts?: string }

/** Alles wat er bij een klant gebeurde, nieuwste eerst: gesprekken, stukken, uren en inkoop. */
export function klantlijn(k: Klant, uren: { id: string; datum: string; klant: string; soort: string; wat: string; uren: number }[], inkoop: Inkoop[]): Logregel[] {
  return [
    ...k.activiteit.map((g): Logregel => ({
      id: g.id,
      datum: g.datum,
      soort: ["Gesprek", "Bezoek", "Notitie", "Klant"].includes(g.soort) ? "Gesprek" : g.soort === "Stuk" ? "Geld" : "Overig",
      wie: g.wie === "Formulier" ? "Via de website" : g.soort,
      tekst: g.soort === "Fase" ? hoofd(g.tekst.replace(/^(\S+) → (\S+)/, "van $1 naar $2")) : g.tekst,
    })),
    ...uren.filter((r) => hoortBij(k, r.klant)).map((r): Logregel => ({ id: r.id, datum: r.datum, soort: "Uren", wie: "Uren", tekst: r.wat || r.soort, rechts: `${r.uren.toLocaleString("nl-NL")} uur` })),
    ...inkoop.filter((i) => i.klantId === k.id).map((i): Logregel => ({ id: i.id, datum: i.datum, soort: "Geld", wie: "Inkoop", tekst: [i.leverancier, i.omschrijving].filter(Boolean).join(", "), rechts: euro(metBtw(i) / 100) })),
  ].sort((a, b) => b.datum.localeCompare(a.datum))
}

/** Waar de knop op Vandaag voor een klus naar wijst: de eerste stap die nog open staat. */
export const eersteStap = (k: Klant) => k.projecten.find((p) => !p.opgeleverd)?.taken.find((t) => !t.klaar)?.naam ?? ""

/** Moet er nog een KLIC-stap in de lijst? Alleen als het werk eraan komt en er nog niets over staat. */
export const mistKlic = (k: Klant) => (["Akkoord", "Gepland"] as KlantFase[]).includes(k.fase) && !k.projecten.some((p) => p.taken.some((t) => /klic/i.test(t.naam)))

/** Wat er in de tabel met klanten te kiezen valt. */
export const KLANTKEUZES = ["Iedereen", "Lopend werk", "Onderhoud", "Zakelijk"] as const
export const kiesKlanten = (klanten: Klant[], keuze: string) =>
  klanten.filter((k) => (keuze === "Lopend werk" ? isOpen(k.fase) : keuze === "Onderhoud" ? k.tags.some((t) => t.trim().toLowerCase() === "onderhoud") : keuze === "Zakelijk" ? k.soort === "Zakelijk" || !!k.bedrijf : true))

export const openBedrag = (k: Klant) => geld(k).open
