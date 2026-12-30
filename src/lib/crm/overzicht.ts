import { reken } from "./calculatie"
import { deel, type Centen } from "./geld"
import { naInkoop } from "./inkoop"
import { KLANT_FASEN, betaalstand, geld, geplandeUren, gewogen, hoortBij, isOpen, laatsteCalculatie, type Klant, type KlantFase } from "./klant"
import { mailtoLink } from "./mail"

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

/** Klanten die je vandaag of eerder had moeten opvolgen, oudste eerst. Ook na de oplevering: daar hoort nazorg bij. */
export const opTeVolgen = (klanten: Klant[], nu: string) =>
  klanten.filter((k) => k.opvolgen && k.opvolgen <= nu && k.fase !== "Verloren").sort((a, b) => a.opvolgen.localeCompare(b.opvolgen))

/** Leads (Aanvraag t/m Offerte) gewogen naar de kans die je zelf invult, in centen. */
export const gewogenPijplijn = (klanten: Klant[]) => klanten.filter((k) => LEADS.includes(k.fase)).reduce((t, k) => t + gewogen(k), 0)

export type Openstaand = { klant: Klant; nummer: string; bedrag: number; datum: string; soort: "Offerte" | "Factuur"; herinnerd?: string; link?: string; bekeken?: string }

/**
 * Het geld uit de klantkaarten:
 * - gefactureerd deze maand: facturen met een datum in deze kalendermaand;
 * - te ontvangen: facturen die nog niet als betaald zijn afgevinkt;
 * - offertes open: offertes zonder akkoord bij klanten die nog niet verloren of opgeleverd zijn.
 * Wat er echt op de bank staat, zie je in DigiBoox; hier staat wat je hebt afgevinkt.
 */
export function geldOverzicht(klanten: Klant[], nu: string) {
  const maand = nu.slice(0, 7)
  const alle = klanten.flatMap((k) => k.stukken.map((s) => ({ klant: k, nummer: s.nummer, bedrag: s.bedrag, datum: s.datum, soort: s.soort, rond: !!s.rond, herinnerd: s.herinnerd, archief: !!s.archief, link: s.link, bekeken: s.bekeken })))
  const facturen = alle.filter((s) => s.soort === "Factuur")
  const som = (l: { bedrag: number }[]) => Math.round(l.reduce((t, s) => t + s.bedrag, 0) * 100) / 100
  const teOntvangen: Openstaand[] = facturen.filter((s) => !s.rond).sort((a, b) => a.datum.localeCompare(b.datum))
  // Over de betaaltermijn heen en nog geen herinnering: daar moet een herinnering heen.
  const teLaat = teOntvangen.filter((s) => betaalstand(s, nu).stand === "te laat")
  const offertesOpen: Openstaand[] = alle.filter((s) => s.soort === "Offerte" && !s.rond && !s.archief && isOpen(s.klant.fase)).sort((a, b) => a.datum.localeCompare(b.datum))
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

export type GeldMaand = { maand: string; gefactureerd: number; inkoop: number; over: number }

/**
 * De laatste maanden in hele euro's zonder btw (Nick, 30 dec 2026): wat je factureerde, wat je inkocht
 * en wat er overblijft voor je uren. Op factuurdatum; lege maanden vóór de eerste met geld vallen weg.
 */
export function geldPerMaand(klanten: Klant[], inkoop: { datum: string; bedrag: number }[], nu: string, aantal = 6): GeldMaand[] {
  const facturen = klanten.flatMap((k) => k.stukken.filter((s) => s.soort === "Factuur"))
  const [jaar, maand] = nu.split("-").map(Number)
  return Array.from({ length: aantal }, (_, i) => {
    const m = new Date(Date.UTC(jaar, maand - aantal + i, 1)).toISOString().slice(0, 7)
    const gefactureerd = Math.round(facturen.filter((s) => s.datum.startsWith(m)).reduce((t, s) => t + s.bedrag, 0) / 1.21)
    const uit = Math.round(inkoop.filter((r) => r.datum.startsWith(m)).reduce((t, r) => t + r.bedrag, 0) / 100)
    return { maand: m, gefactureerd, inkoop: uit, over: gefactureerd - uit }
  }).filter((_, i, l) => l.slice(0, i + 1).some((x) => x.gefactureerd || x.inkoop))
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

/** Een kant-en-klaar bericht: in WhatsApp als er een mobiel nummer is, anders per mail. Nick leest het na en verstuurt zelf. */
export function berichtLink(k: { telefoon: string; email: string }, onderwerp: string, tekst: string): { label: string; href: string; tekst: string } | undefined {
  const wa = contactKnoppen(k).find((c) => /wa\.me\/(316\d{8}|(?!31)\d{9,})$/.test(c.href))
  if (wa) return { label: "Stuur appje", href: `${wa.href}?text=${encodeURIComponent(tekst)}`, tekst }
  return k.email ? { label: "Stuur mail", href: mailtoLink(k.email, onderwerp, tekst), tekst } : undefined
}

export const dagenTussen = (van: string, tot: string) => Math.round((Date.parse(`${tot.slice(0, 10)}T12:00Z`) - Date.parse(`${van.slice(0, 10)}T12:00Z`)) / 86_400_000)

export type Winst = {
  /** Afgesproken of, als dat meer is, gefactureerd; zonder btw. */
  omzet: Centen
  inkoop: Centen
  /** Na inkoop. Loopt het werk nog, dan gaat minstens de gerekende inkoop eraf: die komt nog. */
  over: Centen
  uren: number
  /** Uit de calculatie, als die er is. */
  gerekend?: { inkoop: Centen; uren: number; perUur: Centen }
  /** Klaar werk: wat een uur echt opbracht. Loopt het nog: wat het wordt als inkoop en uren gaan zoals gerekend. */
  perUur?: Centen
  verwacht: boolean
}

/**
 * Winst per klus (30 dec 2026): wat er na de inkoop overblijft, en per uur. Bij werk dat nog loopt is
 * tussendoor delen door de uren tot nu toe misleidend (het hele bedrag telt al, de uren nog niet),
 * dus daar rekent hij met de calculatie, of met de echte uren en inkoop zodra die hoger zijn.
 */
export function winstVan(k: Klant, alleInkoop: { klantId?: string; bedrag: Centen }[], alleUren: { klant: string; uren: number }[]): Winst {
  const g = geld(k)
  const uren = alleUren.filter((r) => hoortBij(k, r.klant)).reduce((t, r) => t + r.uren, 0)
  const inkoop = alleInkoop.filter((i) => i.klantId === k.id).reduce((t, i) => t + i.bedrag, 0)
  const na = naInkoop(Math.max(g.akkoord, g.gefactureerd), inkoop, uren)
  const v = laatsteCalculatie(k)?.v
  const u = v && reken(v)
  const gerekend = v && u && v.uren > 0 ? { inkoop: u.kostprijs, uren: geplandeUren(k) || v.uren / 1000, perUur: u.perUur } : undefined
  const klaar = k.fase === "Opgeleverd"
  const [i, n] = klaar || !gerekend ? [inkoop, klaar ? uren : 0] : [Math.max(inkoop, gerekend.inkoop), Math.max(uren, gerekend.uren)]
  const over = na.omzet - i
  const perUur = na.omzet > 0 && n > 0 ? deel(over * 100, Math.round(n * 100)) : undefined
  return { omzet: na.omzet, inkoop, over, uren, gerekend, perUur, verwacht: !klaar }
}
