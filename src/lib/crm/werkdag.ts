import { klusdagen, metTijd, onderhoudsbeurten } from "./agenda"
import { betaalstand, geld, hoortBij, isOpen, type Klant, type KlantFase, type Stuk } from "./klant"
import { metBtw, type Inkoop } from "./inkoop"
import { BERICHTEN } from "./mail"
import { berichtLink, dagenTussen, geldOverzicht, opTeVolgen, plusDagen, vandaagNL } from "./overzicht"

// Rekenwerk voor het nieuwe dashboard: wat er vandaag moet, wat er in de agenda staat en alles wat
// er bij een klant gebeurde op één rij. Puur, zonder opslag, net als overzicht.ts.

const hoofd = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
/** Na zoveel dagen zonder antwoord komt een offerte vanzelf op Vandaag (Jobber raadt 2 tot 3 dagen aan). */
export const OFFERTE_NABELLEN = 3
/** Een klant zonder volgende stap waar zo lang niets gebeurde, komt vanzelf boven (idee uit Pipedrive). */
export const STIL_NA = 7
/** Sinds deze dag wordt bijgehouden of een klant de offerte opende; over oudere offertes weten we niets. */
const BEKEKEN_SINDS = "2026-12-31"
/** Hooguit zoveel stille klanten tegelijk, zodat Vandaag kort blijft. */
const STIL_MAX = 3
/** Nazorg: twee weken na de oplevering vragen hoe het bevalt. */
export const NAZORG = "Vraag hoe het bevalt en om een review"
export const NAZORG_NA = 14

/** Naar een andere fase. Opgeleverd zet de nazorg klaar, tenzij er al een stap staat; terugzetten haalt hem weer weg. */
export function metFase(k: Klant, fase: KlantFase, nu: string): Klant {
  if (k.fase === fase) return k
  if (fase === "Opgeleverd" && !k.volgende && !k.opvolgen) return { ...k, fase, volgende: NAZORG, opvolgen: plusDagen(nu, NAZORG_NA) }
  if (k.fase === "Opgeleverd" && k.volgende === NAZORG) return { ...k, fase, volgende: "", opvolgen: "" }
  return { ...k, fase }
}

export type Dagtaak = {
  id: string
  soort: "stap" | "offerte" | "factuur" | "aanvraag" | "klaar" | "plannen" | "stil" | "agenda"
  /** Wat je doet, als opdracht: "Bel de familie Jansen". */
  kop: string
  naam: string
  wat: string
  /** Dagen te laat; 0 = vandaag. */
  laat: number
  href: string
  klantId?: string
  telefoon?: string
  email?: string
  /** Stuk-id van de factuur of aanvraag-id, voor de knop Gedaan. */
  doel?: string
  /** Bericht dat al geschreven is; opent WhatsApp of de mail. */
  bericht?: { label: string; href: string; tekst: string }
  /** Euro's van de factuur. */
  bedrag?: number
}

type Bakje = {
  aanvragen: { id: string; datum: string; naam: string; contact: string; wat: string; klaar?: boolean }[]
  planning: { id: string; datum: string; wat: string }[]
}

const euro = (n: number) => `€ ${n.toLocaleString("nl-NL", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}`
const klantPad = (id: string) => `/dashboard/klanten/${id}`

/** "geopend op 2 januari", of dat het nog niet gebeurde. Leeg als we het niet weten. */
export function geopend(s: Pick<Stuk, "link" | "datum" | "bekeken">, nu: string) {
  if (!s.bekeken) return s.link && s.datum >= BEKEKEN_SINDS ? "nog niet geopend" : ""
  const dag = vandaagNL(new Date(s.bekeken))
  return dag === nu ? "vandaag geopend" : `geopend op ${new Date(`${dag}T12:00:00Z`).toLocaleDateString("nl-NL", { day: "numeric", month: "long", timeZone: "UTC" })}`
}

function stapKop(naam: string, stap: string) {
  if (stap === NAZORG) return `Vraag ${naam} hoe het bevalt`
  if (/^(na|terug|op)?bel/i.test(stap) || /\b(na|terug|op)?bellen\b/i.test(stap)) return `Bel ${naam}`
  if (/^(app|stuur een app)/i.test(stap)) return `App ${naam}`
  if (/^mail/i.test(stap)) return `Mail ${naam}`
  return naam
}

/**
 * Wat er vandaag moet. Nieuwe aanvragen eerst, want wie snel antwoordt krijgt de klus; dan wat het
 * langst wacht, dan de agenda van vandaag, en onderaan klanten waar het stil is.
 */
export function dagtaken(klanten: Klant[], stand: Bakje, nu: string, review = ""): Dagtaak[] {
  const overOfferte = (k: Klant) => berichtLink(k, "Offerte van GRØNN Studio", BERICHTEN.offerte(k.naam, k.wat))
  const geldNu = geldOverzicht(klanten, nu)
  const stappen: Dagtaak[] = opTeVolgen(klanten, nu).map((k) => ({
    id: `stap-${k.id}`, soort: "stap", kop: stapKop(k.naam, k.volgende), naam: k.naam, wat: k.volgende === NAZORG ? "Een paar weken klaar. Vraag ook om een review op Google" : k.volgende || "Opvolgen", laat: dagenTussen(k.opvolgen, nu), href: klantPad(k.id), klantId: k.id, telefoon: k.telefoon, email: k.email,
    bericht: k.volgende === NAZORG ? berichtLink(k, "Hoe bevalt het?", BERICHTEN.nazorg(k.naam, review)) : /offerte/i.test(k.volgende) && geldNu.offertesOpen.some((s) => s.klant.id === k.id) ? overOfferte(k) : undefined,
  }))
  // Een offerte zonder antwoord, tenzij je bij deze klant zelf al een dag hebt gezet. Eén per klant.
  const gezien = new Set<string>()
  const offertes: Dagtaak[] = geldNu.offertesOpen.flatMap((s) => {
    const oud = dagenTussen(s.datum, nu)
    if (s.klant.opvolgen || oud < OFFERTE_NABELLEN || gezien.has(s.klant.id) || !["Aanvraag", "Opname", "Offerte"].includes(s.klant.fase)) return []
    gezien.add(s.klant.id)
    return [{ id: `offerte-${s.klant.id}`, soort: "offerte" as const, kop: `Vraag ${s.klant.naam} naar de offerte`, naam: s.klant.naam, wat: `Offerte van ${euro(s.bedrag)}, ${oud} dagen geleden, ${geopend(s, nu) || "nog geen antwoord"}`, laat: oud - OFFERTE_NABELLEN, href: klantPad(s.klant.id), klantId: s.klant.id, telefoon: s.klant.telefoon, email: s.klant.email, bericht: overOfferte(s.klant) }]
  })
  const facturen: Dagtaak[] = klanten.flatMap((k) =>
    k.stukken.flatMap((s) => {
      if (s.soort !== "Factuur") return []
      const b = betaalstand(s, nu)
      if (b.stand !== "te laat") return []
      return [{ id: `factuur-${s.id}`, soort: "factuur" as const, kop: `Herinner ${k.naam} aan de factuur`, naam: k.naam, wat: `${euro(s.bedrag)} staat nog open`, laat: b.dagen, href: `/dashboard/klanten/${k.id}?tab=stukken`, klantId: k.id, doel: s.id, bedrag: s.bedrag }]
    }),
  )
  // Het geld dat je het makkelijkst vergeet: de klus is klaar, maar de (laatste) factuur is er nog niet.
  // Een offerte in het archief telt niet mee, zo gaat de taak ook weg als de factuur ergens anders is gemaakt.
  const klaar: Dagtaak[] = klanten.flatMap((k) => {
    const open = geld({ ...k, stukken: k.stukken.filter((s) => s.soort === "Factuur" || !s.archief) }).teFactureren
    if (k.fase !== "Opgeleverd" || open < 1) return []
    return [{ id: `klaar-${k.id}`, soort: "klaar", kop: `Maak de factuur voor ${k.naam}`, naam: k.naam, wat: `${euro(open)} staat nog niet op een factuur`, laat: 0, href: `/dashboard/klanten/${k.id}?tab=stukken`, klantId: k.id }]
  })
  const plannen: Dagtaak[] = klanten
    .filter((k) => k.fase === "Akkoord" && !k.volgende && !k.opvolgen && !agendaBij(k, stand, nu).length)
    .map((k) => ({ id: `plannen-${k.id}`, soort: "plannen", kop: `Plan de klus van ${k.naam}`, naam: k.naam, wat: "Nog geen dag in de agenda", laat: 0, href: klantPad(k.id), klantId: k.id, telefoon: k.telefoon }))
  const aanvragen: Dagtaak[] = stand.aanvragen.filter((a) => !a.klaar).map((a) => ({
    id: `aanvraag-${a.id}`, soort: "aanvraag", kop: `Nieuwe aanvraag van ${a.naam}`, naam: a.naam, wat: a.wat.split("\n")[0] || "Geen bericht erbij", laat: Math.max(0, dagenTussen(vandaagNL(new Date(a.datum)), nu) - 1), href: "/dashboard/aanvragen", doel: a.id, telefoon: a.contact.includes("@") ? "" : a.contact, email: a.contact.includes("@") ? a.contact : "",
    bericht: berichtLink(a.contact.includes("@") ? { telefoon: "", email: a.contact } : { telefoon: a.contact, email: "" }, "Je aanvraag bij GRØNN Studio", BERICHTEN.aanvraag(a.naam)),
  }))
  const stil: Dagtaak[] = klanten
    .filter((k) => ["Aanvraag", "Opname", "Offerte"].includes(k.fase) && !k.volgende && !k.opvolgen && !gezien.has(k.id))
    .map((k) => ({ k, dagen: dagenTussen([...k.activiteit, ...k.stukken].reduce((d, g) => (g.datum > d ? g.datum : d), k.aangemaakt), nu) }))
    .filter(({ k, dagen }) => dagen >= STIL_NA && !agendaBij(k, stand, nu).length)
    .sort((a, b) => b.dagen - a.dagen)
    .slice(0, STIL_MAX)
    .map(({ k, dagen }) => ({ id: `stil-${k.id}`, soort: "stil", kop: `Hoe gaat het verder met ${k.naam}?`, naam: k.naam, wat: `Al ${dagen} dagen niets gebeurd en geen volgende stap`, laat: 0, href: klantPad(k.id), klantId: k.id, telefoon: k.telefoon }))
  const agenda: Dagtaak[] = agendaVan(klanten, stand, nu, nu).map((a) => ({ id: `agenda-${a.id}`, soort: "agenda", kop: a.wat, naam: a.wat, wat: "Staat vandaag in de agenda", laat: 0, href: a.href }))
  const opLaat = (a: Dagtaak, b: Dagtaak) => b.laat - a.laat
  return [...aanvragen.sort(opLaat), ...[...stappen, ...offertes, ...facturen, ...klaar, ...plannen].sort(opLaat), ...agenda, ...stil]
}

/** Heeft iemand meer facturen open, dan is dat één ding om te doen: één herinnering voor alles samen. */
export function bundelFacturen(taken: Dagtaak[]): Dagtaak[] {
  const van = (t: Dagtaak) => taken.filter((x) => x.soort === "factuur" && x.klantId === t.klantId)
  return taken.flatMap((t) => {
    const samen = t.soort === "factuur" ? van(t) : []
    if (samen.length < 2) return [t]
    if (samen[0] !== t) return []
    return [{ ...t, id: `facturen-${t.klantId}`, kop: `Herinner ${t.naam} aan ${samen.length} facturen`, wat: `Samen ${euro(samen.reduce((n, x) => n + (x.bedrag ?? 0), 0))}`, doel: undefined }]
  })
}

export type Agendaregel = { id: string; datum: string; wat: string; href: string }

/** Klusdagen, onderhoudsbeurten en eigen afspraken van `van` tot en met `tot`, op datum. */
export function agendaVan(klanten: Klant[], stand: Pick<Bakje, "planning">, van: string, tot: string): Agendaregel[] {
  return [...klusdagen(klanten), ...onderhoudsbeurten(klanten, van, tot), ...stand.planning.map((p) => ({ ...p, wat: metTijd(p), href: "/dashboard/planning" }))]
    .filter((p) => p.datum >= van && p.datum <= tot)
    .map(({ id, datum, wat, href }) => ({ id, datum, wat, href }))
    .sort((a, b) => a.datum.localeCompare(b.datum) || a.wat.localeCompare(b.wat))
}

/** Berichten die klaarstaan om na te kijken: wat Nick zelf schreef eerst, dan wat bij de taken van vandaag hoort. */
export type Conceptbericht = { id: string; naam: string; waarom: string; tekst: string; telefoon: string; email: string; klantId?: string; bewaard?: boolean }
export const conceptenVan = (klanten: Klant[], taken: Dagtaak[]): Conceptbericht[] => [
  ...klanten.filter((k) => k.dossier.concept).map((k) => ({ id: `bericht-eigen-${k.id}`, naam: k.naam, waarom: "Zelf geschreven", tekst: k.dossier.concept, telefoon: k.telefoon, email: k.email, klantId: k.id, bewaard: true })),
  ...taken.filter((t) => t.bericht).map((t) => ({ id: `bericht-${t.id}`, naam: t.naam, waarom: t.soort === "aanvraag" ? "Nieuwe aanvraag" : hoofd(t.wat), tekst: t.bericht!.tekst, telefoon: t.telefoon ?? "", email: t.email ?? "", klantId: t.klantId })),
]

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

export const openBedrag = (k: Klant) => geld(k).open
