// De betaalde maandmail (Nick, 28 dec 2026: "premium versie voor 1 euro per maand";
// hij koos € 12 per jaar met automatische incasso, omdat Mollie per keer € 0,35 rekent).

/** Per jaar, incl. btw. */
export const MAANDMAIL_PRIJS = 12
export const BEDENKDAGEN = 14

const dag = (d: Date) => d.toISOString().slice(0, 10)

/** Dezelfde dag een jaar later; 29 februari wordt 1 maart. */
export function jaarLater(iso: string) {
  const d = new Date(`${iso.slice(0, 10)}T12:00Z`)
  d.setUTCFullYear(d.getUTCFullYear() + 1)
  return dag(d)
}

/** Wat iemand terugkrijgt bij opzeggen, in euro's: alles binnen de bedenktijd, niets in de rest
 *  van het eerste jaar, daarna de hele maanden die nog over zijn. */
export function terugBijOpzeggen(gekocht: string, tot: string, nu: string) {
  const dagen = (Date.parse(nu.slice(0, 10)) - Date.parse(gekocht.slice(0, 10))) / 86_400_000
  if (dagen <= BEDENKDAGEN) return MAANDMAIL_PRIJS
  if (nu.slice(0, 10) < jaarLater(gekocht)) return 0
  const [j, m, d] = nu.split("-").map((x) => parseInt(x)), [tj, tm, td] = tot.split("-").map(Number)
  return Math.max(0, (tj - j) * 12 + tm - m - (td < d ? 1 : 0)) * (MAANDMAIL_PRIJS / 12)
}
