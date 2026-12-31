import Link from "next/link"
import { breinPunt, zetBrein } from "@/app/dashboard/klanten/acties"
import { BREIN, PARTNERPUNTEN, bovenBudget, deelVan, isAf, type Breinpunt } from "@/lib/crm/brein"
import { toonDecimaal } from "@/lib/crm/geld"
import type { Klant } from "@/lib/crm/klant"
import { euro } from "@/lib/format"
import { Deel } from "./delen"
import { Knop, Venster } from "./venster"

/** Budget en partner, bij een nieuwe klant en op de klantkaart. */
export function BreinVelden({ k, partners }: { k?: Klant; partners: string[] }) {
  // Een partner die niet meer in de lijst staat, blijft bij de klant kiesbaar.
  const namen = [...new Set([...partners, ...(k?.partner ? [k.partner] : [])])]
  return (
    <>
      <label>Budget met btw, in euro<input name="budget" inputMode="decimal" autoComplete="off" defaultValue={k?.budget ? toonDecimaal(k.budget, 2, 2) : ""} /></label>
      {namen.length > 0 && <label>Partner die meewerkt<select name="partner" defaultValue={k?.partner ?? ""}><option value="">Niemand</option>{namen.map((p) => <option key={p}>{p}</option>)}</select></label>}
    </>
  )
}

function Punten({ k, punten }: { k: Klant; punten: Breinpunt[] }) {
  return (
    <ul className="lijst">
      {punten.map((p) => {
        const vanzelf = !!p.af?.(k)
        const af = isAf(k, p)
        return (
          <li key={p.id} className="stap afvink">
            <form action={breinPunt.bind(null, k.id, p.id, !af)}>
              <Knop role="checkbox" aria-checked={af} disabled={vanzelf} className="vink"><span><b>{p.naam}</b>{p.uitleg && <small>{p.uitleg}</small>}</span></Knop>
            </form>
          </li>
        )
      })}
    </ul>
  )
}

/** Wat je in deze fase niet mag vergeten; de andere fasen staan er ingeklapt onder. */
export function NietVergeten({ k, partners }: { k: Klant; partners: string[] }) {
  const nu = deelVan(k.fase)
  if (!nu) return null
  const boven = bovenBudget(k)
  const open = (p: Breinpunt[]) => p.filter((x) => !isAf(k, x)).length
  return (
    <Deel titel="Niet vergeten" rechts={<Venster key={`${k.budget}${k.partner}`} knop="Budget en partner" className="link" titel="Budget en partner" actie={zetBrein.bind(null, k.id)}><BreinVelden k={k} partners={partners} /></Venster>}>
      <div className="nietvergeten">
      {boven > 0 && <p role="note" className="waarschuwing"><b>{euro(boven)} boven het budget.</b> De klant heeft {euro(k.budget / 100)}, met btw.</p>}
      <h3>{nu.naam}</h3>
      <Punten k={k} punten={nu.punten} />
      {k.partner && (
        <>
          <h3>{k.partner} werkt mee</h3>
          <Punten k={k} punten={PARTNERPUNTEN} />
          <Link href="/dashboard/samenwerkingen" className="link">Alle afspraken</Link>
        </>
      )}
      {BREIN.filter((d) => d !== nu).map((d) => (
        <details key={d.id} className="uitklap">
          <summary>{d.naam}{open(d.punten) ? `, ${open(d.punten)} open` : ", klaar"}</summary>
          <Punten k={k} punten={d.punten} />
        </details>
      ))}
      </div>
    </Deel>
  )
}
