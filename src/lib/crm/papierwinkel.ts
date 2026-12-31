import { veilig } from "@/lib/crm/samenwerking"

// De papierwinkel: alle documenten bij elkaar, per rubriek, met erbij wat erin staat en voor wie het is.
// De inhoud staat in de privé opslag, nooit in de code: deze repo is openbaar.

/** `eigen`: door Nick zelf in het dashboard gezet; blijft staan als Claude de rest bijwerkt. */
export type Stuk = { titel: string; tekst: string; voor: string; href: string; eigen?: boolean }
export type Rubriek = { naam: string; map: string; stukken: Stuk[] }

const tekst = (x: unknown, n: number) => (typeof x === "string" ? x.trim().slice(0, n) : "")
const lijst = (x: unknown) => (Array.isArray(x) ? x.slice(0, 200).filter((r): r is Record<string, unknown> => !!r && typeof r === "object") : [])

export const stuk = (r: Record<string, unknown>): Stuk => ({ titel: tekst(r.titel, 120), tekst: tekst(r.tekst, 600), voor: tekst(r.voor, 80), href: tekst(r.href, 500) })

/** Wat binnenkomt nakijken: een stuk zonder naam, uitleg of goede link valt weg, net als een rubriek zonder naam. */
export const schoon = (ruw: unknown): Rubriek[] =>
  lijst(ruw)
    .map((r) => ({ naam: tekst(r.naam, 80), map: veilig(tekst(r.map, 500)) ? tekst(r.map, 500) : "", stukken: lijst(r.stukken).map(stuk).filter((s) => s.titel && s.tekst && veilig(s.href)) }))
    .filter((r) => r.naam)

/** Een nieuwe lijst over de oude: wat Nick er zelf bij zette blijft staan, ook als zijn rubriek is verdwenen. */
export function bijwerken(oud: Rubriek[], nieuw: Rubriek[]): Rubriek[] {
  const eigen = (r?: Rubriek) => r?.stukken.filter((s) => s.eigen) ?? []
  const namen = new Set(nieuw.map((r) => r.naam))
  return [
    ...nieuw.map((r) => ({ ...r, stukken: [...r.stukken, ...eigen(oud.find((o) => o.naam === r.naam))] })),
    ...oud.filter((r) => !namen.has(r.naam) && eigen(r).length).map((r) => ({ ...r, stukken: eigen(r) })),
  ]
}

/** Zoeken: elk woord moet ergens in de naam, de uitleg, voor wie of de rubriek staan. Lege rubrieken vallen weg. */
export function zoekIn(alles: Rubriek[], zoek: string): Rubriek[] {
  const woorden = zoek.toLowerCase().split(/\s+/).filter(Boolean)
  if (!woorden.length) return alles
  return alles
    .map((r) => ({ ...r, stukken: r.stukken.filter((s) => woorden.every((w) => `${s.titel} ${s.tekst} ${s.voor} ${r.naam}`.toLowerCase().includes(w))) }))
    .filter((r) => r.stukken.length)
}
