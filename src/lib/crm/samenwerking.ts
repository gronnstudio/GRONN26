// Eén samenwerking met een ander bedrijf: hoe het ervoor staat, wat er is afgesproken en wat er nog moet.
// De inhoud staat in de privé opslag, nooit in de code: deze repo is openbaar.

export type Punt = { id: string; groep: string; naam: string; uitleg: string; wie: string; klaar: boolean; eigen?: boolean }
/** `eigen`: door Nick zelf in het dashboard gezet; blijft staan als Claude de rest bijwerkt. */
export type Regel = { titel: string; tekst: string; eigen?: boolean }
export type Samenwerking = {
  id: string
  naam: string
  sub: string
  stand: string
  datum: string
  afspraken: Regel[]
  klus: Regel[]
  punten: Punt[]
  bestanden: (Regel & { href: string })[]
  berichten: Regel[]
}

const tekst = (x: unknown, n: number) => (typeof x === "string" ? x.trim().slice(0, n) : "")
const lijst = (x: unknown) => (Array.isArray(x) ? x.slice(0, 60).filter((r): r is Record<string, unknown> => !!r && typeof r === "object") : [])
const regels = (x: unknown): Regel[] => lijst(x).map((r) => ({ titel: tekst(r.titel, 120), tekst: tekst(r.tekst, 2000) })).filter((r) => r.titel && r.tekst)

/** Alleen een https-adres of een pad binnen het dashboard; de rest valt weg. */
export const veilig = (href: string) => /^https:\/\/[^\s]+$/.test(href) || /^\/dashboard(\/[\w/?=&-]*)?$/.test(href)

/** Wat binnenkomt nakijken. Zonder geldig id of naam: niets. */
export function schoon(ruw: unknown): Samenwerking | null {
  const r = (ruw ?? {}) as Record<string, unknown>
  const id = tekst(r.id, 60)
  const naam = tekst(r.naam, 80)
  if (!/^[a-z0-9-]+$/.test(id) || !naam) return null
  const gezien = new Set<string>()
  return {
    id,
    naam,
    sub: tekst(r.sub, 160),
    stand: tekst(r.stand, 1000),
    datum: /^\d{4}-\d{2}-\d{2}$/.test(tekst(r.datum, 10)) ? tekst(r.datum, 10) : "",
    afspraken: regels(r.afspraken),
    klus: regels(r.klus),
    punten: lijst(r.punten)
      .map((p) => ({ id: tekst(p.id, 60), groep: tekst(p.groep, 60) || "Nog te doen", naam: tekst(p.naam, 160), uitleg: tekst(p.uitleg, 400), wie: tekst(p.wie, 60), klaar: p.klaar === true }))
      .filter((p) => p.id && p.naam && !gezien.has(p.id) && gezien.add(p.id)),
    bestanden: lijst(r.bestanden).map((b) => ({ titel: tekst(b.titel, 120), tekst: tekst(b.tekst, 300), href: tekst(b.href, 500) })).filter((b) => b.titel && veilig(b.href)),
    berichten: regels(r.berichten),
  }
}

/** Een nieuwe versie over de oude: wat Nick afvinkte blijft afgevinkt, en wat hij er zelf bij zette blijft staan. */
export function bijwerken(oud: Samenwerking | undefined, nieuw: Samenwerking): Samenwerking {
  if (!oud) return nieuw
  const was = new Map(oud.punten.map((p) => [p.id, p]))
  const ids = new Set(nieuw.punten.map((p) => p.id))
  const erbij = <T extends Regel>(o: T[], n: T[]) => [...n, ...o.filter((r) => r.eigen && !n.some((x) => x.titel === r.titel))]
  return { ...nieuw, afspraken: erbij(oud.afspraken, nieuw.afspraken), bestanden: erbij(oud.bestanden, nieuw.bestanden), punten: [...nieuw.punten.map((p) => ({ ...p, klaar: was.get(p.id)?.klaar ?? p.klaar })), ...oud.punten.filter((p) => p.eigen && !ids.has(p.id))] }
}

const START: [groep: string, naam: string, wie: string][] = [
  ["Voordat jullie tekenen", "KvK- en btw-nummer opgevraagd", "Partner"],
  ["Voordat jullie tekenen", "Verzekering van de partner gezien", "Partner"],
  ["Voordat jullie tekenen", "Je eigen verzekering dekt werk van een onderaannemer", "Jij"],
  ["Voordat jullie tekenen", "Btw verlegd bevestigd door je boekhouder", "Jij"],
  ["Voordat jullie tekenen", "Overeenkomst getekend", "Samen"],
  ["Bij elke klus", "Zijn prijs binnen voordat jouw offerte weggaat", "Partner"],
  ["Bij elke klus", "Projectblad getekend: werk, prijs en planning", "Samen"],
  ["Bij elke klus", "De klant heeft betaald, dan pas de partner betalen", "Jij"],
]

/** Een nieuwe partner begint met dezelfde opzet als de rest. */
export function nieuweSamenwerking(naam: string, sub: string, datum: string, bezet: string[]): Samenwerking {
  const basis = naam.normalize("NFD").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50) || "partner"
  let id = basis
  for (let n = 2; bezet.includes(id); n++) id = `${basis}-${n}`
  return { id, naam, sub, stand: "", datum, afspraken: [], klus: [], bestanden: [], berichten: [], punten: START.map(([groep, naam, wie], i) => ({ id: `start-${i + 1}`, groep, naam, wie, uitleg: "", klaar: false, eigen: true })) }
}
