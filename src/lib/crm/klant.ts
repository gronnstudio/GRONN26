import { PLANTGROEP_VOLGORDE, type PlantgroepSlug } from "../iconen"
import { schoonPlan, type PlanFase } from "./planning"
import { normaliseerProject, type Project } from "./project"
import { calculatieTitel, schoonRegel, type Regel } from "./calculatie"
import type { Bp, Centen, Milli } from "./geld"
import { INTAKE_SOORTEN, STANDAARD, ZONE_SOORTEN, vraagMap, type IntakeSoort, type Zone } from "./vragenlijst"

// Het klantmodel van het CRM: contact, lead, tuinen, calculaties en een
// tijdlijn, in één document per klant (ADR 0001). Dit bestand is veilig voor
// de browser: alleen typen, vaste lijsten en pure functies. Lezen en schrijven
// staat in src/lib/beheer/klanten.ts.
//
// Uitbreiding van de klantkaart van 29 okt 2026 (PR #148): alle oude velden
// blijven bestaan en `normaliseer` vult de nieuwe aan, dus de bestaande
// klanten in Blob hoeven niet omgezet te worden.

export const KLANT_FASEN = ["Aanvraag", "Opname", "Offerte", "Akkoord", "Gepland", "Uitvoering", "Opgeleverd", "Verloren"] as const
export type KlantFase = (typeof KLANT_FASEN)[number]
/** Van aanvraag tot opgeleverd; Verloren is geen stap. */
export const STAPPEN: KlantFase[] = KLANT_FASEN.filter((f) => f !== "Verloren")
/** Fasen waarin een klus nog loopt: niet afgerond en niet verloren. */
export const isOpen = (f: KlantFase) => f !== "Opgeleverd" && f !== "Verloren"

export const KLANT_SOORTEN = ["Particulier", "Zakelijk", "Leverancier", "Onderaannemer", "Architect", "Tuinontwerper", "Partner"] as const
export type KlantSoort = (typeof KLANT_SOORTEN)[number]

export const BRONNEN = ["Formulier", "WhatsApp", "Telefoon", "Instagram", "Google", "Via via", "Bord", "Anders"] as const
export const VOORKEUREN = ["Telefoon", "WhatsApp", "E-mail"] as const
export const PRIORITEITEN = ["Hoog", "Normaal", "Laag"] as const
export const VERLOREN_REDENEN = ["Te duur", "Koos een ander", "Doet het zelf", "Uitgesteld", "Geen reactie", "Past niet bij GRØNN", "Anders"] as const

export type Stuk = {
  id: string
  soort: "Offerte" | "Factuur"
  nummer: string
  /** Bedrag incl. btw in euro's (oude vorm, uit DigiBoox overgenomen) */
  bedrag: number
  datum: string
  /** Factuur: betaald. Offerte: akkoord. */
  rond?: boolean
  /** Offerte met een privélink: de sleutel van /offerte/[token]. */
  link?: string
  /** Gekoppelde Mollie-betaling (tr_…), zodat een betaling maar één keer telt. */
  mollie?: string
  /** Factuur uit het dashboard: de sleutel van /factuur/[token]. */
  factuur?: string
  /** Termijnfactuur: welke offerte (token) en welk deel (Bp), zodat de som bij het wegschrijven nog eens telt. */
  termijn?: { offerte: string; deel: number }
  /** Factuur: de dag waarop de kosteloze herinnering (aanmaning) is verstuurd, jjjj-mm-dd. */
  herinnerd?: string
  /** Uit de lijst gehaald, niet verwijderd (Nick, 28 dec 2026: naar links vegen, net als Gmail). */
  archief?: boolean
  /** Offerte: het moment waarop de klant de link voor het eerst opende. */
  bekeken?: string
}

/** Een ontwerp bij een klant (Nick, 30 dec 2026): een bestand in de privé-opslag, of een link naar elders. */
export type Ontwerp = { id: string; naam: string; datum: string; ext?: OntwerpExt; link?: string }
export const ONTWERP_TYPES = { "application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" } as const
export type OntwerpExt = (typeof ONTWERP_TYPES)[keyof typeof ONTWERP_TYPES]
/** Waar je het bekijkt: het bestand achter de inlog, of de link. */
export const ontwerpPad = (o: Pick<Ontwerp, "id" | "link">) => o.link ?? `/api/crm/ontwerp?id=${o.id}`

export type Foto = {
  id: string
  datum: string
  bijschrift: string
  moment: "Opname" | "Voor" | "Tijdens" | "Na"
  /** Zone-id in de tuin */
  zone?: string
  /** Beeld uit een video: de tijdcode, bijv. "0:12" */
  tijd?: string
  /** Al door Claude bekeken */
  bekeken?: boolean
}

/** Wat Claude op de foto's zag: een voorstel tot Nick het bevestigt of afwijst (intake.md §5). */
export type Bevinding = {
  id: string
  datum: string
  zone: string
  tekst: string
  zeker: "zichtbaar" | "vermoed"
  /** Foto-id's waarop het te zien is */
  bron: string[]
  /** Een vraag uit de vragenlijst met een voorgesteld antwoord */
  vraag?: string
  antwoord?: string
  /** Een maat die nog gemeten moet worden */
  meting?: string
  status: "voorstel" | "bevestigd" | "afgewezen"
}

export type Opname = { datum: string; antwoorden: Record<string, string>; diensten: string[]; /** Vraagteksten van toen */ vragen?: Record<string, string> }

/** Een tuin of perceel: blijft bestaan los van een klus, met de geschiedenis van de opname. */
export type Tuin = {
  id: string
  naam: string
  adres: string
  /** Antwoord per vraag-id uit de vragenlijst (src/lib/crm/vragenlijst.ts). */
  antwoorden: Record<string, string>
  /** De vraagtekst zoals hij was toen het antwoord gegeven werd. */
  vragen: Record<string, string>
  /** Eigen aantekening per vraag. */
  notities: Record<string, string>
  /** Vragen die als aandachtspunt gemarkeerd zijn. */
  aandacht: string[]
  diensten: string[]
  /** De soort intake die nu loopt. */
  soort: IntakeSoort
  zones: Zone[]
  /** Eerdere versies van de opname, nieuwste eerst. */
  geschiedenis: Opname[]
  fotos: Foto[]
  bevindingen: Bevinding[]
  aangemaakt: string
  bijgewerkt: string
}

export type Versie = {
  nr: number
  /** Concept of definitief (Nick, 5 nov 2026); ontbreekt bij oudere versies. */
  soort?: "concept" | "definitief"
  datum: string
  beschrijving: string
  uren: Milli
  uurtarief: Centen
  onvoorzien: Bp
  korting: Bp
  /** Al betaald door de klant, incl. btw (voorschot); gaat af van wat nog moet komen. */
  betaald?: Centen
  /** Waarvoor het al betaalde bedrag was, bijv. "aanbetaald voor graven". */
  betaaldTekst?: string
  regels: Regel[]
  /** Werkplanning per fase (fase 5); ontbreekt bij oudere versies. */
  planning?: PlanFase[]
  /** Eerste werkdag van de planning (jjjj-mm-dd). */
  planStart?: string
  /** Uren per fase, als de klus in delen gaat (Regel.groep is de fase van een regel). */
  fasen?: { naam: string; uren: Milli }[]
  /** Momentopname van de uitkomst, voor lijsten zonder opnieuw te rekenen. */
  totaal: Centen
  winst: Centen
}

export type Calculatie = { id: string; titel: string; tuinId?: string; versies: Versie[]; aangemaakt: string }

export type Gebeurtenis = {
  id: string
  datum: string
  wie: "Nick" | "Formulier" | "Grønn"
  soort: "Notitie" | "Gesprek" | "Bezoek" | "Fase" | "Stuk" | "Opname" | "Calculatie" | "Klant"
  tekst: string
}

const UUID = "[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}"
/**
 * Het moodboard waar een aanvraag naar verwijst, als eigen pad op deze site. De tekst komt van het openbare
 * formulier, dus alleen de sleutel telt, nooit het adres dat erbij staat.
 */
export function moodboardIn(tekst: string): string | undefined {
  const beeld = tekst.match(new RegExp(`/api/moodboard\\?id=(${UUID})`))?.[1]
  return beeld ? `/api/moodboard?id=${beeld}` : bordIn(tekst)
}
/** Het volledige bord op het canvas, als de klant dat meestuurde. */
function bordIn(tekst: string): string | undefined {
  const bord = tekst.match(new RegExp(`/moodboard#(${UUID})`))?.[1]
  return bord && `/moodboard#${bord}`
}
/** Het nieuwste volledige moodboard van een klant. Is er alleen een afbeelding, dan die. */
export const moodboardVan = (k: { activiteit: Pick<Gebeurtenis, "tekst">[] }) => {
  const eerste = (zoek: (tekst: string) => string | undefined) => k.activiteit.map((g) => zoek(g.tekst)).find(Boolean)
  return eerste(bordIn) ?? eerste(moodboardIn)
}
/** Dezelfde tekst zonder de kale links: de knop staat bovenaan de klant. */
export const zonderMoodboardlink = (tekst: string) => tekst.replace(/^(Bekijken|Op het canvas): https:\/\/\S*moodboard\S*\n?/gm, "").trim()

export const DIENSTEN = ["Ontwerp", "Aanleg", "Onderhoud"] as const
export type Dienst = (typeof DIENSTEN)[number]
export const BEELDSOORTEN = ["Echt werk", "Sfeerbeeld", "AI-visualisatie"] as const

/** Wat het overzicht van een klus wil weten en nergens anders staat (24 dec 2026). Alles mag leeg zijn. */
export type Dossier = {
  /** Afstand vanaf Stein; leeg is uitrekenen uit de plaats (dossier.ts). */
  km?: number
  dienst: Dienst | ""
  /** Plantgroep uit src/lib/iconen.ts */
  groep: PlantgroepSlug | ""
  /** Bijvoorbeeld "Voorjaar 2027"; leeg is afleiden uit de planning. */
  seizoen: string
  /** Betaald voor de vijverdoorlichting, incl. btw. */
  doorlichting: Centen
  /** Die betaling gaat nog van de offerte af. */
  verreken: boolean
  beeld: (typeof BEELDSOORTEN)[number] | ""
  /** De klant vindt foto's online goed; bij ander beeld: het label staat erbij. */
  akkoord: boolean
  /** Locatie en cameragegevens zijn uit de bestanden. */
  schoon: boolean
  /** Een geschreven antwoord dat nog goedgekeurd moet worden. */
  concept: string
}

export type Klant = {
  id: string
  naam: string
  soort: KlantSoort
  bedrijf: string
  wat: string
  plaats: string
  /** Vrij veld van vóór de splitsing in e-mail en telefoon; blijft zichtbaar zolang het gevuld is. */
  contact: string
  email: string
  telefoon: string
  voorkeur: (typeof VOORKEUREN)[number] | ""
  /** Factuuradres */
  adres: string
  bron: string
  tags: string[]
  fase: KlantFase
  volgende: string
  /** Datum van de volgende opvolging (JJJJ-MM-DD) */
  opvolgen: string
  prioriteit: (typeof PRIORITEITEN)[number]
  /** Geschatte waarde van de lead excl. btw, voordat er een calculatie is */
  waarde: Centen
  /** Kans op opdracht, 0–100 */
  kans: number
  verlorenReden: string
  notities: string
  stukken: Stuk[]
  /** Nieuwste eerst. */
  ontwerpen: Ontwerp[]
  tuinen: Tuin[]
  calculaties: Calculatie[]
  projecten: Project[]
  activiteit: Gebeurtenis[]
  dossier: Dossier
  /** Wat de klant wil uitgeven, incl. btw; 0 is niet bekend. */
  budget: Centen
  /** Naam van de partner die meewerkt (Samenwerkingen), of leeg. */
  partner: string
  /** Afgevinkte punten van de vaste lijst (brein.ts). */
  brein: string[]
  aangemaakt: string
}

const tekst = (v: unknown, n = 4000) => (typeof v === "string" ? v.slice(0, n) : "")
const uitLijst = <T extends string>(lijst: readonly T[], v: unknown, standaard: T): T => (lijst.includes(v as T) ? (v as T) : standaard)
const geheel = (v: unknown, min: number, max: number) => (Number.isSafeInteger(v) ? Math.min(max, Math.max(min, v as number)) : 0)
const datumOf = (v: unknown) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}/.test(v) ? v : "")

const tekstMap = (v: unknown, n: number): Record<string, string> =>
  v && typeof v === "object" ? Object.fromEntries(Object.entries(v as Record<string, unknown>).filter(([, w]) => typeof w === "string" && w).map(([id, w]) => [id.slice(0, 64), (w as string).slice(0, n)])) : {}
const STANDAARD_VRAGEN = vraagMap(STANDAARD)
// Punten van de oude afvinklijst die geen vraag met hetzelfde id kregen. Een
// vinkje daarop blijft bewaard als antwoord "Ja" met de tekst van toen.
const OUDE_PUNTEN: Record<string, string> = {
  "hoe-gebruiken-ze-de-tuin-kinderen-hond-z": "Hoe gebruiken ze de tuin: kinderen, hond, zitten, eten, moestuin?",
  "welke-sfeer-willen-ze-laat-ze-2-of-3-voo": "Welke sfeer willen ze? Laat ze 2 of 3 voorbeelden aanwijzen.",
  "hoeveel-onderhoud-willen-ze-zelf-doen": "Hoeveel onderhoud willen ze zelf doen?",
  "wat-moet-blijven-staan-bomen-terras-schu": "Wat moet blijven staan: bomen, terras, schuur, planten?",
  "budget-welk-bedrag-hebben-ze-in-hun-hoof": "Budget: welk bedrag hebben ze in hun hoofd?",
  "wanneer-willen-ze-het-af-hebben-zijn-er": "Wanneer willen ze het af hebben? Zijn er data waarop het niet kan?",
  "alle-vlakken-in-m2-bestrating-gazon-bord": "Alle vlakken in m²: bestrating, gazon, borders, grind",
  "strekkende-meters-hekwerk-kantopsluiting": "Strekkende meters: hekwerk, kantopsluiting, keermuur",
  "hoogtes-keerhoogte-van-muren-boven-1-m-i": "Hoogtes: keerhoogte van muren (boven 1 m is een berekening nodig), hoogte van het hekwerk",
  "wat-voor-grond-klei-zand-loss-steek-een": "Wat voor grond: klei, zand, löss? Steek een schop in de grond.",
  "blijft-er-water-staan-na-regen": "Blijft er water staan na regen?",
  "waar-zitten-de-regenpijpen-en-de-put": "Waar zitten de regenpijpen en de put?",
  "bomen-in-de-buurt-waarvan-de-wortels-in": "Bomen in de buurt waarvan de wortels in de weg zitten",
  "hoe-breed-is-de-doorgang-naar-de-tuin-pa": "Hoe breed is de doorgang naar de tuin? Past er een minigraver of dumper door?",
  "parkeren-voor-de-bus": "Parkeren voor de bus",
  "planten-sfeer-kleuren-bloeitijd-en-wat-z": "Planten: sfeer, kleuren, bloeitijd, en wat ze absoluut niet willen",
  "hoe-ze-betalen-aanbetaling-of-reserverin": "Hoe ze betalen: aanbetaling of reservering, termijnen",
  "wie-ruimt-wat-op-voor-de-start-spullen-p": "Wie ruimt wat op voor de start: spullen, planten, meubels",
  "wie-geeft-er-water-na-de-oplevering": "Wie geeft er water na de oplevering?",
  "wanneer-stuur-je-de-offerte": "Wanneer stuur je de offerte?",
}

function normaliseerZone(z: Partial<Zone>): Zone {
  return {
    id: tekst(z.id, 64) || crypto.randomUUID(),
    naam: tekst(z.naam, 60) || "Zone",
    soort: uitLijst(ZONE_SOORTEN, z.soort, "Overig"),
    lengte: tekst(z.lengte, 12),
    breedte: tekst(z.breedte, 12),
    oppervlak: tekst(z.oppervlak, 12),
    diepte: tekst(z.diepte, 12),
    notitie: tekst(z.notitie, 1000),
  }
}

function normaliseerTuin(t: Partial<Tuin> & { checklist?: unknown }): Tuin {
  const antwoorden = tekstMap(t.antwoorden, 2000)
  const vragen = tekstMap(t.vragen, 200)
  // Afvinklijst van vóór de vragenlijst (PR #155): een vinkje wordt "Ja".
  if (Array.isArray(t.checklist))
    for (const id of t.checklist) {
      if (typeof id !== "string" || antwoorden[id]) continue
      const oud = STANDAARD_VRAGEN.get(id)?.tekst ?? OUDE_PUNTEN[id]
      if (!oud) continue
      antwoorden[id] = "Ja"
      vragen[id] = oud
    }
  return {
    id: tekst(t.id, 64) || crypto.randomUUID(),
    naam: tekst(t.naam, 80) || "Tuin",
    adres: tekst(t.adres, 200),
    antwoorden,
    vragen,
    notities: tekstMap(t.notities, 2000),
    aandacht: Array.isArray(t.aandacht) ? t.aandacht.filter((x) => typeof x === "string").slice(0, 300) : [],
    diensten: Array.isArray(t.diensten) ? t.diensten.map(String) : [],
    soort: uitLijst(INTAKE_SOORTEN, t.soort, "uitgebreid"),
    zones: (Array.isArray(t.zones) ? t.zones : []).slice(0, 30).map(normaliseerZone),
    geschiedenis: Array.isArray(t.geschiedenis) ? t.geschiedenis.slice(0, 50) : [],
    fotos: Array.isArray(t.fotos) ? t.fotos : [],
    bevindingen: Array.isArray(t.bevindingen) ? t.bevindingen.slice(0, 200) : [],
    aangemaakt: datumOf(t.aangemaakt) || "2026-10-29",
    bijgewerkt: datumOf(t.bijgewerkt) || datumOf(t.aangemaakt) || "2026-10-29",
  }
}

function normaliseerCalculatie(c: Partial<Calculatie>): Calculatie {
  return {
    id: tekst(c.id, 64) || crypto.randomUUID(),
    titel: tekst(c.titel, 120) || "Calculatie",
    tuinId: c.tuinId ? tekst(c.tuinId, 64) : undefined,
    aangemaakt: datumOf(c.aangemaakt) || "2026-10-29",
    versies: (Array.isArray(c.versies) ? c.versies : []).map((v) => ({
      ...v,
      regels: (v.regels ?? []).map((r) => schoonRegel(r as Regel & Record<string, unknown>)),
      ...(v.planning ? { planning: schoonPlan(v.planning) } : {}),
    })),
  }
}

/** Een klant uit opslag (elke versie) naar de huidige vorm. */
function normaliseerDossier(d: Partial<Dossier> = {}): Dossier {
  return {
    ...(typeof d.km === "number" && d.km >= 0 ? { km: Math.min(999, Math.round(d.km)) } : {}),
    dienst: uitLijst(["", ...DIENSTEN] as const, d.dienst, ""),
    groep: uitLijst(["", ...PLANTGROEP_VOLGORDE] as const, d.groep, ""),
    seizoen: /^(Voorjaar|Najaar) \d{4}$/.test(tekst(d.seizoen)) ? tekst(d.seizoen) : "",
    doorlichting: geheel(d.doorlichting, 0, 1e7),
    verreken: d.verreken === true,
    beeld: uitLijst(["", ...BEELDSOORTEN] as const, d.beeld, ""),
    akkoord: d.akkoord === true,
    schoon: d.schoon === true,
    concept: tekst(d.concept, 2000),
  }
}

export function normaliseer(k: Partial<Klant> & Pick<Klant, "id" | "naam">): Klant {
  return {
    id: k.id,
    naam: tekst(k.naam, 80),
    soort: uitLijst(KLANT_SOORTEN, k.soort, "Particulier"),
    bedrijf: tekst(k.bedrijf, 120),
    wat: tekst(k.wat, 200),
    plaats: tekst(k.plaats, 60),
    contact: tekst(k.contact, 200),
    email: tekst(k.email, 160),
    telefoon: tekst(k.telefoon, 40),
    voorkeur: uitLijst(["", ...VOORKEUREN] as const, k.voorkeur, ""),
    adres: tekst(k.adres, 200),
    bron: tekst(k.bron, 40),
    tags: Array.isArray(k.tags) ? k.tags.map((t) => tekst(t, 30)).filter(Boolean).slice(0, 20) : [],
    fase: uitLijst(KLANT_FASEN, k.fase, "Aanvraag"),
    volgende: tekst(k.volgende, 300),
    opvolgen: datumOf(k.opvolgen),
    prioriteit: uitLijst(PRIORITEITEN, k.prioriteit, "Normaal"),
    waarde: geheel(k.waarde, 0, 1e11),
    kans: geheel(k.kans, 0, 100),
    verlorenReden: tekst(k.verlorenReden, 200),
    notities: tekst(k.notities, 8000),
    stukken: Array.isArray(k.stukken) ? k.stukken : [],
    ontwerpen: Array.isArray(k.ontwerpen) ? k.ontwerpen : [],
    tuinen: (Array.isArray(k.tuinen) ? k.tuinen : []).map(normaliseerTuin),
    // Oude calculaties zonder eigen titel krijgen er bij het lezen een uit klantnaam en tuin (30 okt 2026).
    calculaties: (Array.isArray(k.calculaties) ? k.calculaties : []).map(normaliseerCalculatie).map((c) =>
      c.titel === "Calculatie" || /[#*|]/.test(c.titel) ? { ...c, titel: calculatieTitel(tekst(k.naam, 120) || "Klant", (Array.isArray(k.tuinen) ? k.tuinen : []).find((t) => t?.id === c.tuinId)?.naam, c.versies.at(-1)?.beschrijving ?? "") } : c,
    ),
    projecten: (Array.isArray(k.projecten) ? k.projecten : []).map(normaliseerProject),
    activiteit: Array.isArray(k.activiteit) ? k.activiteit.slice(0, 500) : [],
    dossier: normaliseerDossier(k.dossier ?? undefined),
    budget: geheel(k.budget, 0, 1e11),
    partner: tekst(k.partner, 80),
    brein: Array.isArray(k.brein) ? k.brein.map((b) => tekst(b, 40)).filter(Boolean).slice(0, 200) : [],
    aangemaakt: datumOf(k.aangemaakt) || "2026-10-29",
  }
}

/** Gefactureerd, betaald en open in euro's; plus de laatste offerte. */
export function geld(k: Klant) {
  const facturen = k.stukken.filter((s) => s.soort === "Factuur")
  const gefactureerd = facturen.reduce((t, s) => t + s.bedrag, 0)
  const betaald = facturen.filter((s) => s.rond).reduce((t, s) => t + s.bedrag, 0)
  const offertes = k.stukken.filter((s) => s.soort === "Offerte")
  const offerte = offertes.at(-1)?.bedrag
  // Wat de klant heeft goedgekeurd; nog niet gefactureerd is het verschil met wat al op een factuur staat.
  const akkoord = offertes.filter((s) => s.rond).reduce((t, s) => t + s.bedrag, 0)
  const rond = (n: number) => Math.round(n * 100) / 100
  return { akkoord, teFactureren: rond(Math.max(0, akkoord - gefactureerd)), gefactureerd, betaald, open: rond(gefactureerd - betaald), offerte }
}

/**
 * Betaaltermijn en herinnering uit de algemene voorwaarden (art. betaling): veertien dagen na
 * factuurdatum, daarna eerst een kosteloze herinnering met weer veertien dagen. Pas als ook die
 * termijn voorbij is, mogen rente en incassokosten. Idee uit Plancraft (4 nov 2026): open,
 * te laat en herinnerd apart laten zien.
 */
export const BETAALTERMIJN = 14

const dagErbij = (dag: string, n: number) => {
  const d = new Date(`${dag.slice(0, 10)}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}
const dagenTussen = (van: string, tot: string) => Math.round((Date.parse(`${tot.slice(0, 10)}T12:00Z`) - Date.parse(`${van.slice(0, 10)}T12:00Z`)) / 86_400_000)

export type Betaalstand =
  | { stand: "betaald" }
  | { stand: "open"; vervalt: string }
  | { stand: "te laat"; vervalt: string; dagen: number }
  | { stand: "herinnerd"; herinnerd: string; uiterlijk: string; voorbij: boolean }

/** Waar een factuur staat op dag `nu` (jjjj-mm-dd). Offertes hebben geen betaalstand. */
export function betaalstand(s: Pick<Stuk, "datum" | "rond" | "herinnerd">, nu: string): Betaalstand {
  if (s.rond) return { stand: "betaald" }
  if (s.herinnerd) {
    const uiterlijk = dagErbij(s.herinnerd, BETAALTERMIJN)
    return { stand: "herinnerd", herinnerd: s.herinnerd, uiterlijk, voorbij: uiterlijk < nu }
  }
  const vervalt = dagErbij(s.datum, BETAALTERMIJN)
  return vervalt < nu ? { stand: "te laat", vervalt, dagen: dagenTussen(vervalt, nu) } : { stand: "open", vervalt }
}

/** Uren per werkdag waarmee de planning (in dagen) naar uren gaat: één man, een volle dag. */
export const UREN_PER_DAG = 8

/**
 * Geplande uren van de klant: per calculatie (één klus) de planning van de nieuwste versie, opgeteld.
 * De uren uit de registratie hangen aan de klant en niet aan een klus, dus de planning telt ook over
 * alle klussen; een herziene calculatie telt maar één keer. 0 als er geen planning is.
 */
export function geplandeUren(k: Klant): number {
  const dagen = k.calculaties.reduce((t, c) => t + (c.versies.at(-1)?.planning ?? []).reduce((s, f) => s + f.dagen, 0), 0)
  return dagen * UREN_PER_DAG
}

/** De meest recente calculatieversie van een klant, als die er is. */
export function laatsteCalculatie(k: Klant) {
  let beste: { c: Calculatie; v: Versie } | undefined
  for (const c of k.calculaties) {
    const v = c.versies.at(-1)
    if (v && (!beste || v.datum > beste.v.datum)) beste = { c, v }
  }
  return beste
}

/** Gewogen waarde in de pijplijn: calculatie (of geschatte waarde) × kans. */
export function gewogen(k: Klant): Centen {
  const basis = laatsteCalculatie(k)?.v.totaal ?? k.waarde
  return Math.round((basis * (k.kans || 0)) / 100)
}

/** Hoort een regel uit de urenregistratie bij deze klant? Op een woord uit de naam. */
export function hoortBij(k: Klant, klantVeld: string) {
  const veld = klantVeld.toLowerCase()
  return k.naam
    .toLowerCase()
    .split(/[^a-zà-ÿ]+/)
    .some((w) => w.length > 3 && veld.includes(w))
}

const alleenCijfers = (s: string) => s.replace(/\D/g, "").replace(/^31/, "0").replace(/^0031/, "0")

/**
 * Bestaat deze persoon al? Zelfde e-mail, zelfde telefoonnummer (laatste
 * negen cijfers) of exact dezelfde naam. Voor het omzetten van een aanvraag.
 */
export function zoekDubbel(klanten: Klant[], kandidaat: { naam?: string; email?: string; telefoon?: string; contact?: string }) {
  const mail = (kandidaat.email || (kandidaat.contact?.includes("@") ? kandidaat.contact : "") || "").trim().toLowerCase()
  const tel = alleenCijfers(kandidaat.telefoon || (!kandidaat.contact?.includes("@") ? kandidaat.contact ?? "" : "")).slice(-9)
  const naam = (kandidaat.naam ?? "").trim().toLowerCase()
  return klanten.filter((k) => {
    const kMail = (k.email || (k.contact.includes("@") ? k.contact.match(/\S+@\S+/)?.[0] ?? "" : "")).toLowerCase()
    const kTel = alleenCijfers(k.telefoon || k.contact).slice(-9)
    return (mail && kMail === mail) || (tel.length === 9 && kTel === tel) || (naam && k.naam.trim().toLowerCase() === naam)
  })
}

/**
 * Korte vingerafdruk van opgeslagen gegevens, als `key` op een formulier: na
 * bewaren zet React een formulier terug naar zijn beginwaarden, en een select
 * houdt dan de waarde van vóór het bewaren. Een nieuwe key bouwt het formulier
 * opnieuw op met wat er echt bewaard is.
 */
export function sleutel(waarde: unknown) {
  const s = JSON.stringify(waarde)
  let h = 0
  for (let i = 0; i < s.length; i++) h = (Math.imul(31, h) + s.charCodeAt(i)) | 0
  return (h >>> 0).toString(36)
}

/** "Stanni" en "Stanni Otten": elk woord van de kortste naam staat in de langste. */
export function lijktOp(a: string, b: string) {
  const woorden = (s: string) => new Set(s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").split(/[^a-z0-9]+/).filter((w) => w.length > 1))
  const [kort, lang] = [woorden(a), woorden(b)].sort((x, y) => x.size - y.size)
  return kort.size > 0 && [...kort].every((w) => lang.has(w))
}

/** Staat er alleen een aanvraag op? Aan stukken, calculaties en projecten hangen bestanden die naar deze kaart wijzen. */
const isLicht = (k: Klant) => !k.stukken.length && !k.calculaties.length && !k.projecten.length

/** Kaarten die van dezelfde persoon lijken (eigenaar, 30 dec 2026), met voorop de kaart die blijft. */
export function zoekParen(klanten: Klant[]): [Klant, Klant][] {
  const open = klanten.filter((k) => k.fase !== "Verloren")
  return open.flatMap((a, i) =>
    open.slice(i + 1).flatMap((b): [Klant, Klant][] => {
      const contact = zoekDubbel([b], { email: a.email, telefoon: a.telefoon, contact: a.contact }).length > 0
      if (!contact && !lijktOp(a.naam, b.naam)) return []
      const stap = STAPPEN.indexOf(a.fase) - STAPPEN.indexOf(b.fase)
      const [blijft, weg] = isLicht(b) && (!isLicht(a) || stap > 0 || (stap === 0 && a.naam.length >= b.naam.length)) ? [a, b] : [b, a]
      return isLicht(weg) ? [[blijft, weg]] : []
    }),
  )
}

/** Twee kaarten worden er één: lege velden worden aangevuld en er gaat niets verloren. */
export function voegSamen(blijft: Klant, weg: Klant): Klant {
  const uit = { ...blijft }
  for (const v of ["bedrijf", "wat", "plaats", "contact", "email", "telefoon", "adres", "bron", "volgende", "opvolgen"] as const) uit[v] ||= weg[v]
  uit.voorkeur ||= weg.voorkeur
  uit.waarde ||= weg.waarde
  uit.budget ||= weg.budget
  uit.partner ||= weg.partner
  uit.brein = [...new Set([...blijft.brein, ...weg.brein])]
  if (!uit.dossier.concept) uit.dossier = { ...uit.dossier, concept: weg.dossier.concept }
  if (weg.naam.length > uit.naam.length && lijktOp(weg.naam, uit.naam)) uit.naam = weg.naam
  // Wat niet in de velden past, komt in de notities.
  const ook = (["wat", "contact", "email", "telefoon", "adres"] as const).filter((v) => weg[v] && weg[v] !== uit[v]).map((v) => `Ook: ${weg[v]}`)
  uit.notities = [blijft.notities, weg.notities, ...ook].filter(Boolean).join("\n").slice(0, 8000)
  uit.tags = [...new Set([...blijft.tags, ...weg.tags])]
  uit.tuinen = [...blijft.tuinen, ...weg.tuinen]
  uit.ontwerpen = [...blijft.ontwerpen, ...weg.ontwerpen].sort((a, b) => b.datum.localeCompare(a.datum))
  uit.activiteit = [...blijft.activiteit, ...weg.activiteit].sort((a, b) => b.datum.localeCompare(a.datum)).slice(0, 500)
  if (weg.aangemaakt < uit.aangemaakt) uit.aangemaakt = weg.aangemaakt
  return uit
}
