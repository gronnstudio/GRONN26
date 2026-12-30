import { KLANT_FASEN, isOpen, zoekDubbel, type Klant, type KlantFase } from "./klant"

// Wat Greun kan klaarzetten. Greun voert niets uit: elk voorstel staat eerst op het scherm en
// gebeurt pas als Nick het bevestigt (ADR 0010, src/app/dashboard/greun-acties.ts). Veilig voor de
// browser: alleen typen en pure functies. De invoer komt uit een taalmodel en wordt hier nagekeken.

export const NOTITIESOORTEN = ["Notitie", "Gesprek", "Bezoek"] as const
export const UURSOORTEN = ["Klus bij klant", "Offerte en ontwerp", "Reistijd", "Inkoop en materiaal", "Administratie", "Acquisitie en netwerk", "Social media", "Website", "Vakkennis"] as const

export type Voorstel =
  | { soort: "notitie"; klantId: string; klant: string; tekst: string; als: (typeof NOTITIESOORTEN)[number] }
  | { soort: "stap"; klantId: string; klant: string; stap: string; datum: string }
  | { soort: "fase"; klantId: string; klant: string; fase: KlantFase }
  | { soort: "uren"; klant: string; datum: string; uren: number; als: (typeof UURSOORTEN)[number]; wat: string }
  | { soort: "agenda"; datum: string; wat: string }
  | { soort: "klant"; naam: string; wat: string; plaats: string }

/** Wat er nodig is om een voorstel dat gedaan is weer terug te draaien. */
export type Terug =
  | { soort: "notitie"; klantId: string; id: string }
  | { soort: "stap"; klantId: string; stap: string; datum: string }
  | { soort: "fase"; klantId: string; fase: KlantFase }
  | { soort: "uren" | "agenda" | "klant"; id: string }

export type Link = { naam: string; href: string }

const tekst = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "")
const een = <T extends string>(lijst: readonly T[], v: unknown): T | undefined => lijst.find((x) => x === v)

/** Een echte dag als jjjj-mm-dd; 31 februari valt af. */
export function dag(v: unknown): string {
  const s = tekst(v, 10)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return ""
  const d = new Date(`${s}T12:00:00Z`)
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== s ? "" : s
}

const kaal = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()

/** De klant die Nick bedoelt: het id, de hele naam, of een deel van de naam dat maar bij één klant past. */
export function vindKlant(klanten: Klant[], wie: unknown): Klant | string {
  const w = kaal(tekst(wie, 120))
  if (!w) return "Noem een klant."
  const precies = klanten.find((k) => k.id === wie || kaal(k.naam) === w)
  if (precies) return precies
  const past = klanten.filter((k) => ` ${kaal(`${k.naam} ${k.bedrijf}`)} `.includes(` ${w} `))
  if (past.length === 1) return past[0]
  if (past.length > 1) return `Er zijn meer klanten die zo heten: ${past.map((k) => k.naam).join(", ")}. Vraag welke.`
  return `Geen klant gevonden met de naam "${tekst(wie, 60)}".`
}

/** Kijkt na wat het model invulde. Geeft een voorstel, of een zin waarom het niet kan. */
export function maakVoorstel(soort: string, ruw: unknown, klanten: Klant[]): Voorstel | string {
  const d = (ruw && typeof ruw === "object" ? ruw : {}) as Record<string, unknown>
  if (soort === "agenda") {
    const datum = dag(d.datum)
    const wat = tekst(d.wat, 160)
    return datum && wat ? { soort, datum, wat } : "Een datum (jjjj-mm-dd) en een omschrijving zijn nodig."
  }
  if (soort === "klant") {
    const naam = tekst(d.naam, 80)
    if (!naam) return "Een naam is nodig."
    if (zoekDubbel(klanten, { naam })[0]) return `${naam} staat al bij de klanten.`
    return { soort, naam, wat: tekst(d.wat, 200), plaats: tekst(d.plaats, 60) }
  }
  if (soort === "uren") {
    const datum = dag(d.datum)
    const uren = Math.round(Number(d.uren) * 4) / 4
    const als = een(UURSOORTEN, d.als)
    if (!datum || !(uren > 0 && uren <= 16) || !als) return "Een datum, een soort en uren tussen een kwartier en 16 uur zijn nodig."
    const k = d.klant ? vindKlant(klanten, d.klant) : undefined
    if (typeof k === "string") return k
    return { soort, klant: k?.naam ?? "", datum, uren, als, wat: tekst(d.wat, 300) }
  }
  if (soort !== "notitie" && soort !== "stap" && soort !== "fase") return "Dat kan Greun niet klaarzetten."
  const k = vindKlant(klanten, d.klantId ?? d.klant)
  if (typeof k === "string") return k
  const wie = { klantId: k.id, klant: k.naam }
  if (soort === "notitie") {
    const t = tekst(d.tekst, 1000)
    return t ? { soort, ...wie, tekst: t, als: een(NOTITIESOORTEN, d.als) ?? "Notitie" } : "De tekst ontbreekt."
  }
  if (soort === "stap") {
    const stap = tekst(d.stap, 300)
    const datum = dag(d.datum)
    if (d.datum && !datum) return "De datum klopt niet, gebruik jjjj-mm-dd."
    if (!isOpen(k.fase) && datum) return `${k.naam} is afgerond, dus deze stap komt niet op Vandaag. Zet het in de agenda.`
    return stap ? { soort, ...wie, stap, datum } : "De stap ontbreekt."
  }
  const fase = een(KLANT_FASEN, d.fase)
  if (!fase) return `Kies een fase: ${KLANT_FASEN.join(", ")}.`
  return fase === k.fase ? `${k.naam} staat al op ${fase}.` : { soort, ...wie, fase }
}

const datumNL = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("nl-NL", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" })

/** Kop en regel van een voorstel, zoals het op het scherm staat. */
export function inWoorden(v: Voorstel): { kop: string; wat: string } {
  if (v.soort === "notitie") return { kop: `${v.als} bij ${v.klant}`, wat: v.tekst }
  if (v.soort === "stap") return { kop: `Volgende stap bij ${v.klant}`, wat: v.datum ? `${v.stap}\n${datumNL(v.datum)}` : v.stap }
  if (v.soort === "fase") return { kop: v.klant, wat: `Naar de fase ${v.fase}` }
  if (v.soort === "uren") return { kop: `${v.uren.toLocaleString("nl-NL")} uur${v.klant ? ` voor ${v.klant}` : ""}`, wat: [v.wat || v.als, datumNL(v.datum)].join("\n") }
  if (v.soort === "agenda") return { kop: "In de agenda", wat: `${v.wat}\n${datumNL(v.datum)}` }
  return { kop: `Nieuwe klant ${v.naam}`, wat: [v.wat, v.plaats].filter(Boolean).join("\n") || "Alleen de naam, de rest vul je zelf aan." }
}

/** Zegt Nick ja of nee tegen wat er klaarstaat? Alleen bij een kort antwoord, anders is het een nieuwe vraag. */
export function jaOfNee(zin: string): "ja" | "nee" | undefined {
  const z = kaal(zin)
  if (/^(ja|jawel|jazeker|ja hoor|ja graag|ja doe maar|doe maar|ja klopt|klopt|ja prima|prima|akkoord|ok|oke|is goed|ja is goed)$/.test(z)) return "ja"
  if (/^(nee|nee hoor|niet doen|nee niet doen|laat maar|nee laat maar|nee dank je)$/.test(z)) return "nee"
}

// Spraakherkenning schrijft de naam op allerlei manieren. "Groen" en "green" tellen alleen vooraan.
const NAAM = /(?:^|[.!?]\s*|\bh[eéè]y?,?\s+)(?:greun|gr[uüöø]n+|groen|kreun|gruen|green)(?![a-zà-ÿ])[,.!?]?\s*/i

/** Wat er na de naam Greun gezegd is; undefined als zijn naam niet viel. */
export function naGreun(zin: string): string | undefined {
  const m = NAAM.exec(zin)
  return m ? zin.slice(m.index + m[0].length).trim() : undefined
}

/** Het stuk dat hardop gaat: de eerste alinea, zonder tekens die een stem raar uitspreekt. */
export const hardop = (antwoord: string) =>
  antwoord.split(/\n\s*\n/)[0].replace(/GRØNN|Grønn/g, "Greun").replace(/[#*_`|>]/g, "").replace(/\bexcl\./g, "exclusief").replace(/\bincl\./g, "inclusief").replace(/\s+/g, " ").trim().slice(0, 600)

const MAANDEN = ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"]
/** Schrijft bedragen, maten en datums uit zoals je ze zegt: "€ 2.520,50" wordt "2520 euro 50". */
export const uitspraak = (tekst: string) =>
  tekst
    .replace(/€\s?(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{2}))?/g, (_, heel: string, cent?: string) => `${heel.replaceAll(".", "")} euro${cent && cent !== "00" ? ` ${Number(cent)}` : ""}`)
    .replace(/m²|\bm2\b/g, "vierkante meter")
    .replace(/m³|\bm3\b/g, "kubieke meter")
    .replace(/\b(\d{1,2})-(\d{1,2})(?:-(\d{4}))?\b/g, (alles, d: string, m: string, j?: string) => (j && MAANDEN[Number(m) - 1] ? `${Number(d)} ${MAANDEN[Number(m) - 1]}` : alles))

/** Hoort of er gepraat wordt, ook buiten: de drempel loopt mee met het geluid op de achtergrond. */
export function gehoor() {
  let vloer: number | undefined
  return (sterkte: number) => {
    // Snel omlaag in een stilte, langzaam omhoog: zo telt een lange zin niet als achtergrond.
    vloer = vloer === undefined ? Math.min(sterkte, 0.03) : sterkte < vloer ? (vloer + sterkte) / 2 : vloer + (sterkte - vloer) * 0.012
    return sterkte > Math.max(0.012, vloer * 2.5)
  }
}
