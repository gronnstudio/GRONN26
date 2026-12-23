import type { Metadata } from "next"
import { Deel, Feiten, Kop, Tabel, hoofd, kort } from "@/components/crm/schil/delen"
import { Doe, Venster } from "@/components/crm/schil/venster"
import { leesKlanten } from "@/lib/beheer/klanten"
import { DOEL, RECONSTRUCTIE, RECONSTRUCTIE_TOT, SOORTEN, leesUren, opslagAan, weekTotaal, weekVan, type Regel } from "@/lib/beheer/uren"
import { vandaagNL } from "@/lib/crm/overzicht"
import { nieuweRegel, regelWeg } from "./acties"

// Je uren per week, en waar je staat voor het urencriterium.
export const metadata: Metadata = { title: "Uren" }
export const dynamic = "force-dynamic"

const uur = (n: number) => `${n.toLocaleString("nl-NL", { maximumFractionDigits: 2 })} uur`
const som = (l: Regel[]) => l.reduce((t, r) => t + r.uren, 0)

export default async function Uren({ searchParams }: { searchParams: Promise<{ nieuw?: string }> }) {
  const [{ nieuw }, alle, klanten] = await Promise.all([searchParams, leesUren(), leesKlanten()])
  const nu = vandaagNL()
  const jaar = nu.slice(0, 4)
  const regels = alle.filter((r) => r.datum.startsWith(jaar)).sort((a, b) => b.datum.localeCompare(a.datum))
  const basis = jaar === "2026" ? RECONSTRUCTIE.reduce((s, r) => s + weekTotaal(r), 0) : 0
  const totaal = basis + som(regels)
  const nodig = Math.max(0, DOEL - totaal)
  const wekenOver = Math.max(1, Math.ceil((Date.parse(`${jaar}-12-31T12:00Z`) - Date.parse(`${nu}T12:00Z`)) / 604_800_000))
  const deze = weekVan(nu).maandag
  const weken = [...Map.groupBy(regels, (r) => weekVan(r.datum).maandag)]
  const deel = Math.min(100, Math.round((totaal / DOEL) * 100))

  return (
    <main className="nc">
      <Kop titel={`${uur(som(regels.filter((r) => weekVan(r.datum).maandag === deze)))} deze week`} sub={nodig ? `${uur(totaal)} in ${jaar}, nog ${uur(nodig)} voor het urencriterium` : `${uur(totaal)} in ${jaar}. Je hebt het urencriterium gehaald.`}>
        {opslagAan() ? (
          <Venster key={nieuw ?? "dicht"} knop="Uren erbij" className="knop vol" titel="Uren erbij" actie={nieuweRegel} begin={nieuw === "1"}>
            <label>Uren<input name="uren" required inputMode="decimal" placeholder="Bijvoorbeeld 7,5" /></label>
            <label>Dag<input name="datum" type="date" required defaultValue={nu} /></label>
            <label className="heel">Wat heb je gedaan?<input name="wat" maxLength={300} /></label>
            <label>Klant<input name="klant" list="uren-klanten" autoComplete="off" maxLength={80} /></label>
            <datalist id="uren-klanten">{klanten.map((k) => <option key={k.id} value={k.naam} />)}</datalist>
            <label>Soort werk<select name="soort" defaultValue="Klus bij klant">{SOORTEN.map((s) => <option key={s}>{s}</option>)}</select></label>
          </Venster>
        ) : <span className="dim">Opslaan staat uit op deze omgeving.</span>}
        <a href="/dashboard/uren/export" download className="knop">Naar Excel</a>
      </Kop>
      <div className="twee dicht">
        <div>
          {!weken.length && <p className="leeg">Nog niets ingevuld dit jaar.</p>}
          {weken.map(([maandag, rs]) => (
            <Deel key={maandag} titel={maandag === deze ? "Deze week" : `Week ${weekVan(maandag).week}, vanaf ${kort(maandag, nu)}`} rechts={<b>{uur(som(rs))}</b>}>
              <ul className="lijst">
                {rs.map((r) => (
                  <li key={r.id} className="regel">
                    <span><b>{r.wat || r.soort}</b><span className="dim">{[r.klant, r.wat && r.soort].filter(Boolean).join(", ")}</span></span>
                    <span className="klein wanneer dim">{hoofd(kort(r.datum, nu))}</span>
                    <span className="rij"><b>{uur(r.uren)}</b><Doe actie={regelWeg.bind(null, r.id)} klaar="Weggehaald" className="link klein">Weg<span className="weg-uit-beeld">: {r.wat || r.soort} van {kort(r.datum, nu)}</span></Doe></span>
                  </li>
                ))}
              </ul>
            </Deel>
          ))}
          {jaar === "2026" && (
            <details className="uitklap" style={{ marginTop: 34 }}>
              <summary>Geschat van 1 juni tot en met {kort(RECONSTRUCTIE_TOT, nu)}: {uur(basis)}</summary>
              <p className="dim">Website, social en vijver zijn je eigen totalen, verdeeld over de weken. De rest is voorzichtig geschat uit je mail en facturen.</p>
              <Tabel kop={["Week", "Wat", "Uren"]} rechts={[2]} leeg="" rijen={RECONSTRUCTIE.map((r) => ({ id: String(r.week), cellen: [`Week ${r.week}`, r.wat, weekTotaal(r).toLocaleString("nl-NL")] }))} />
            </details>
          )}
        </div>
        <aside>
          <Deel titel="Urencriterium">
            <div className="meter" role="img" aria-label={`${deel} procent van ${DOEL.toLocaleString("nl-NL")} uur`}><span style={{ width: `${deel}%` }} /></div>
            <Feiten lijst={[["Gewerkt", uur(totaal)], ["Doel per jaar", uur(DOEL)], ["Nog nodig", nodig > 0 && uur(nodig)], ["Per week tot 31 december", nodig > 0 && uur(Math.ceil(nodig / wekenOver))]]} />
            <p className="dim klein" style={{ marginTop: 10 }}>Alles voor de zaak telt mee: klussen, reizen, offertes, inkoop, administratie, social, website en leren.</p>
          </Deel>
          <Deel titel="Waar je tijd heen gaat">
            <Feiten lijst={SOORTEN.map((s) => [s, som(regels.filter((r) => r.soort === s))] as const).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]).map(([s, n]) => [s, uur(n)])} />
          </Deel>
        </aside>
      </div>
    </main>
  )
}
