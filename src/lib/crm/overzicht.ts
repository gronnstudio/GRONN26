import { KLANT_FASEN, betaalstand, geld, gewogen, isOpen, laatsteCalculatie, type Klant, type KlantFase } from "./klant"
import { klusdagen, onderhoudsbeurten } from "./agenda"

// Wat Vandaag, Geld en de pijplijn laten zien, uitgerekend uit de klantkaarten
// en niet in de pagina zelf (masterprompt CRM: rekenen los van tonen). Elk
// getal heeft hier zijn omschrijving; de pagina toont die erbij.
//
// Bedragen van offertes en facturen zijn de oude vorm uit DigiBoox: euro's
// incl. btw (Stuk.bedrag). Calculaties zijn centen (geld.ts). Waar beide
// samenkomen (de waarde van een klus) is de uitkomst in euro's.

/** Vandaag in Nederland, als JJJJ-MM-DD. */
export const vandaagNL = (d = new Date()) => d.toLocaleDateString("sv-SE", { timeZone: "Europe/Amsterdam" })

/** Een dag verder of terug, als JJJJ-MM-DD (rekent op 12:00 UTC, dus zonder last van zomertijd). */
export const plusDagen = (dag: string, n: number) => {
  const d = new Date(`${dag}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

/** De waarde van een klus in euro's incl. btw: laatste offerte, anders de laatste calculatie, anders de geschatte waarde. */
export function waardeVan(k: Klant): number | undefined {
  const g = geld(k)
  if (g.offerte) return g.offerte
  const c = laatsteCalculatie(k)
  if (c) return c.v.totaal / 100
  return k.waarde ? k.waarde / 100 : undefined
}

export const LOPEND: KlantFase[] = ["Akkoord", "Gepland", "Uitvoering"]
export const LEADS: KlantFase[] = ["Aanvraag", "Opname", "Offerte"]

/** Klanten die je vandaag of eerder had moeten opvolgen, oudste eerst. */
export const opTeVolgen = (klanten: Klant[], nu: string) =>
  klanten.filter((k) => k.opvolgen && k.opvolgen <= nu && isOpen(k.fase)).sort((a, b) => a.opvolgen.localeCompare(b.opvolgen))

/** Per fase: hoeveel klanten en wat ze samen waard zijn. */
export function pijplijn(klanten: Klant[]) {
  return KLANT_FASEN.map((fase) => {
    const hier = klanten.filter((k) => k.fase === fase)
    return { fase, aantal: hier.length, waarde: hier.reduce((t, k) => t + (waardeVan(k) ?? 0), 0) }
  })
}

/** Leads (Aanvraag t/m Offerte) gewogen naar de kans die je zelf invult, in centen. */
export const gewogenPijplijn = (klanten: Klant[]) => klanten.filter((k) => LEADS.includes(k.fase)).reduce((t, k) => t + gewogen(k), 0)

export type Openstaand = { klant: Klant; nummer: string; bedrag: number; datum: string; soort: "Offerte" | "Factuur"; herinnerd?: string }

/**
 * Het geld uit de klantkaarten:
 * - gefactureerd deze maand: facturen met een datum in deze kalendermaand;
 * - te ontvangen: facturen die nog niet als betaald zijn afgevinkt;
 * - offertes open: offertes zonder akkoord bij klanten die nog niet verloren of opgeleverd zijn.
 * Wat er echt op de bank staat, zie je in DigiBoox; hier staat wat je hebt afgevinkt.
 */
export function geldOverzicht(klanten: Klant[], nu: string) {
  const maand = nu.slice(0, 7)
  const alle = klanten.flatMap((k) => k.stukken.map((s) => ({ klant: k, nummer: s.nummer, bedrag: s.bedrag, datum: s.datum, soort: s.soort, rond: !!s.rond, herinnerd: s.herinnerd })))
  const facturen = alle.filter((s) => s.soort === "Factuur")
  const som = (l: { bedrag: number }[]) => Math.round(l.reduce((t, s) => t + s.bedrag, 0) * 100) / 100
  const teOntvangen: Openstaand[] = facturen.filter((s) => !s.rond).sort((a, b) => a.datum.localeCompare(b.datum))
  // Over de betaaltermijn heen en nog geen herinnering: daar moet een herinnering heen.
  const teLaat = teOntvangen.filter((s) => betaalstand(s, nu).stand === "te laat")
  const offertesOpen: Openstaand[] = alle.filter((s) => s.soort === "Offerte" && !s.rond && isOpen(s.klant.fase)).sort((a, b) => a.datum.localeCompare(b.datum))
  return {
    dezeMaand: som(facturen.filter((s) => s.datum.startsWith(maand))),
    betaaldDezeMaand: som(facturen.filter((s) => s.rond && s.datum.startsWith(maand))),
    teOntvangen,
    teOntvangenSom: som(teOntvangen),
    teLaat,
    teLaatSom: som(teLaat),
    offertesOpen,
    offertesOpenSom: som(offertesOpen),
  }
}

export type JaarMaand = { maand: string; gefactureerd: number; ontvangen: number; uren: number; perUur?: number }

/**
 * Het jaaroverzicht (Nick, 2 nov 2026): per maand wat er is gefactureerd (incl. btw, op de
 * factuurdatum), hoeveel daarvan is afgevinkt als betaald, de uren, en wat een uur opbracht:
 * gefactureerd excl. 21 % btw gedeeld door de uren. Een marge staat er niet bij: facturen hangen
 * niet aan een calculatie, dus inkoop per maand is niet bekend. Uren komen binnen als losse regels
 * (de pagina geeft de reconstructieweken mee op hun maandag).
 */
export function jaarOverzicht(klanten: Klant[], uren: { datum: string; uren: number }[], jaar: string): JaarMaand[] {
  const maanden: JaarMaand[] = Array.from({ length: 12 }, (_, i) => ({ maand: `${jaar}-${String(i + 1).padStart(2, "0")}`, gefactureerd: 0, ontvangen: 0, uren: 0 }))
  const vak = (datum: string) => (datum.startsWith(`${jaar}-`) ? maanden[Number(datum.slice(5, 7)) - 1] : undefined)
  for (const k of klanten)
    for (const s of k.stukken) {
      const m = s.soort === "Factuur" ? vak(s.datum) : undefined
      if (!m) continue
      m.gefactureerd += s.bedrag
      if (s.rond) m.ontvangen += s.bedrag
    }
  for (const r of uren) {
    const m = vak(r.datum)
    if (m) m.uren += r.uren
  }
  for (const m of maanden) {
    m.gefactureerd = Math.round(m.gefactureerd * 100) / 100
    m.ontvangen = Math.round(m.ontvangen * 100) / 100
    m.uren = Math.round(m.uren * 10) / 10
    if (m.uren > 0 && m.gefactureerd > 0) m.perUur = Math.round(m.gefactureerd / 1.21 / m.uren)
  }
  return maanden
}

/** Alle manieren om deze klant te bereiken; wat hij het liefst heeft staat vooraan. */
export function contactKnoppen(k: { telefoon: string; email: string; voorkeur?: string }): { label: string; href: string }[] {
  const nummer = k.telefoon.replace(/\D/g, "").replace(/^00/, "").replace(/^0/, "31")
  const knoppen = [
    ...(k.telefoon ? [{ label: "Bellen", href: `tel:${k.telefoon.replace(/[^\d+]/g, "")}` }, { label: "WhatsApp", href: `https://wa.me/${nummer}` }] : []),
    ...(k.email ? [{ label: "Mailen", href: `mailto:${k.email}` }] : []),
  ]
  const liefst = { Telefoon: "Bellen", WhatsApp: "WhatsApp", "E-mail": "Mailen" }[k.voorkeur ?? ""]
  return knoppen.sort((a, b) => Number(b.label === liefst) - Number(a.label === liefst))
}

export const dagenTussen = (van: string, tot: string) => Math.round((Date.parse(`${tot.slice(0, 10)}T12:00Z`) - Date.parse(`${van.slice(0, 10)}T12:00Z`)) / 86_400_000)

export type Actie = {
  id: string
  naam: string
  wat: string
  fase?: KlantFase
  /** Dagen te laat; 0 = vandaag of nieuw. */
  laat: number
  wanneer: string
  href: string
  knop?: { label: string; href: string }
}

/**
 * De lijst "Nu doen" op Vandaag: opvolgen, nieuwe aanvragen, facturen over de betaaltermijn zonder
 * herinnering, en wat er vandaag gepland staat. Wat het langst wacht staat bovenaan.
 */
export function nuDoen(klanten: Klant[], stand: { aanvragen: { id: string; datum: string; naam: string; contact: string; wat: string; klaar?: boolean }[]; planning: { id: string; datum: string; wat: string }[] }, nu: string): Actie[] {
  const teLaat = (n: number) => `${n} ${n === 1 ? "dag" : "dagen"} te laat`
  const lijst: Actie[] = [
    ...opTeVolgen(klanten, nu).map((k) => {
      const laat = dagenTussen(k.opvolgen, nu)
      return { id: `o-${k.id}`, naam: k.naam, wat: k.volgende || "Opvolgen", fase: k.fase, laat, wanneer: laat ? teLaat(laat) : "Vandaag", href: `/dashboard/klanten/${k.id}`, knop: contactKnoppen(k)[0] }
    }),
    ...geldOverzicht(klanten, nu).teLaat.map((s) => {
      const b = betaalstand(s, nu)
      const laat = b.stand === "te laat" ? b.dagen : 0
      const href = `/dashboard/klanten/${s.klant.id}?tab=stukken`
      return { id: `f-${s.klant.id}-${s.nummer}`, naam: s.klant.naam, wat: `Herinnering sturen, € ${s.bedrag.toLocaleString("nl-NL", { minimumFractionDigits: s.bedrag % 1 ? 2 : 0, maximumFractionDigits: 2 })} staat open`, fase: s.klant.fase, laat, wanneer: teLaat(laat), href, knop: { label: "Herinneren", href } }
    }),
    ...stand.aanvragen.filter((a) => !a.klaar).map((a) => {
      const oud = dagenTussen(vandaagNL(new Date(a.datum)), nu)
      const mail = a.contact.includes("@")
      return { id: `a-${a.id}`, naam: a.naam, wat: a.wat.split("\n")[0] || "Nieuwe aanvraag", fase: "Aanvraag" as const, laat: 0, wanneer: oud <= 0 ? "Nieuw, vandaag" : oud === 1 ? "Nieuw, gisteren" : `Nieuw, ${oud} dagen`, href: "/dashboard/aanvragen", knop: contactKnoppen({ telefoon: mail ? "" : a.contact, email: mail ? a.contact : "" })[0] }
    }),
    ...[...klusdagen(klanten), ...onderhoudsbeurten(klanten, nu, nu), ...stand.planning.map((p) => ({ ...p, href: "/dashboard/planning" }))]
      .filter((p) => p.datum === nu)
      .map((p) => ({ id: `p-${p.id}`, naam: p.wat, wat: "", laat: 0, wanneer: "Vandaag", href: p.href })),
  ]
  return lijst.sort((a, b) => b.laat - a.laat)
}
