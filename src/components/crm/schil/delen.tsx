import Link from "next/link"

// Kleine onderdelen die op meer dan één nieuwe pagina staan. Alleen opmaak, geen gegevens.

const NL = "Europe/Amsterdam"

/** "vandaag", "morgen", "gisteren" of "ma 4 jan"; met het jaar erbij als dat een ander is. */
export function kort(datum: string, nu: string) {
  if (!datum) return ""
  const dag = datum.length > 10 ? new Date(datum).toLocaleDateString("sv-SE", { timeZone: NL }) : datum
  const verschil = Math.round((Date.parse(`${dag}T12:00Z`) - Date.parse(`${nu}T12:00Z`)) / 86_400_000)
  const woord = { "0": "vandaag", "1": "morgen", "-1": "gisteren" }[String(verschil)]
  if (woord) return woord
  return new Date(`${dag}T12:00Z`).toLocaleDateString("nl-NL", { weekday: "short", day: "numeric", month: "short", ...(dag.slice(0, 4) !== nu.slice(0, 4) ? { year: "numeric" } : {}), timeZone: NL })
}
export const hoofd = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

export function Kop({ titel, sub, children }: { titel: string; sub?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="kop">
      <div>
        <h1>{titel}</h1>
        {sub && <p className="dim">{sub}</p>}
      </div>
      <div className="rij">{children}</div>
    </div>
  )
}

export function Deel({ id, titel, rechts, children }: { id?: string; titel: string; rechts?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section id={id}>
      <div className="kop">
        <h2>{titel}</h2>
        {rechts}
      </div>
      {children}
    </section>
  )
}

/** Keuzeknoppen als links, zodat terug en verversen gewoon werken. */
export function Chips({ label, keuzes, nu, href }: { label: string; keuzes: readonly string[]; nu: string; href: (k: string) => string }) {
  return (
    <nav aria-label={label} className="chips">
      {keuzes.map((k) => (
        <Link key={k} href={href(k)} scroll={false} aria-current={k === nu ? "true" : undefined}>{k}</Link>
      ))}
    </nav>
  )
}

/** Een tabel die op de telefoon een lijst wordt; `rechts` zijn de kolommen met bedragen. */
export function Tabel({ kop, rechts = [], rijen, leeg }: { kop: string[]; rechts?: number[]; rijen: { id: string; cellen: React.ReactNode[] }[]; leeg: string }) {
  if (!rijen.length) return <p className="leeg">{leeg}</p>
  const klas = (i: number) => (rechts.includes(i) ? "rechts" : undefined)
  return (
    <table>
      <thead>
        <tr>{kop.map((k, i) => <th key={k} className={klas(i)}>{k}</th>)}</tr>
      </thead>
      <tbody>
        {rijen.map((r) => (
          <tr key={r.id}>{r.cellen.map((c, i) => <td key={kop[i]} data-l={kop[i]} className={klas(i)}>{c}</td>)}</tr>
        ))}
      </tbody>
    </table>
  )
}

/** Feiten onder elkaar; wat leeg is valt weg. */
export function Feiten({ lijst }: { lijst: [string, React.ReactNode][] }) {
  return (
    <dl>
      {lijst.filter(([, w]) => w !== "" && w !== null && w !== undefined && w !== false).map(([t, w]) => (
        <div key={t}><dt>{t}</dt><dd>{w}</dd></div>
      ))}
    </dl>
  )
}

export function Agenda({ regels, nu, leeg }: { regels: { id: string; datum: string; wat: string; href: string }[]; nu: string; leeg: string }) {
  if (!regels.length) return <p className="leeg">{leeg}</p>
  return (
    <ul className="lijst">
      {regels.map((r) => (
        <li key={r.id}><Link href={r.href} className="kort"><span>{r.wat}</span><span className="dim klein">{kort(r.datum, nu)}</span></Link></li>
      ))}
    </ul>
  )
}
