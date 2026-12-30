import type { Metadata } from "next"
import { headers } from "next/headers"
import Link from "next/link"
import { Chips, Deel, Kop, hoofd } from "@/components/crm/schil/delen"
import { AgendaBestand } from "@/components/crm/schil/agenda-bestand"
import { Weken } from "@/components/crm/schil/weken"
import { Doe, Kopieer, Venster } from "@/components/crm/schil/venster"
import { isOpen, leesKlanten } from "@/lib/beheer/klanten"
import { leesStand } from "@/lib/beheer/stand"
import type { Plan } from "@/lib/beheer/stand"
import { klusdagen, metTijd, onderhoudsbeurten } from "@/lib/crm/agenda"
import { agendaSleutel } from "@/lib/crm/agenda-sleutel"
import { plusDagen, vandaagNL } from "@/lib/crm/overzicht"
import { leesLinks, telefoonAgenda } from "@/lib/crm/telefoon-agenda"
import { voorspelling, weerLabel, type DagWeer } from "@/lib/crm/weer"
import { nieuwPlan, planWeg, telefoonLinks, zetPlan } from "../acties"

// De agenda: wat je zelf inplant, de werkdagen uit elke calculatie, het onderhoud in maart en
// oktober, en wie je wilde opvolgen. Links de maand, rechts wat er aankomt. Tik op een dag om te plannen.
export const metadata: Metadata = { title: "Agenda" }
export const dynamic = "force-dynamic"

type Punt = { id: string; datum: string; wat: string; kort: string; soort: "Eigen" | "Telefoon" | "Klus" | "Onderhoud" | "Opvolgen"; van?: string; tot?: string; href?: string; kleur?: string }
const isDag = (d?: string) => !!d && /^\d{4}-\d{2}-\d{2}$/.test(d)

export default async function Agenda({ searchParams }: { searchParams: Promise<{ nieuw?: string; maand?: string; weergave?: string }> }) {
  const [{ nieuw, maand: m, weergave }, stand, klanten, weer, h] = await Promise.all([searchParams, leesStand(), leesKlanten(), voorspelling(), headers()])
  const nu = vandaagNL()
  const tot = plusDagen(nu, 60)
  const maand = /^\d{4}-(0[1-9]|1[0-2])$/.test(m ?? "") ? m! : isDag(nieuw) ? nieuw!.slice(0, 7) : nu.slice(0, 7)
  const klus = klusdagen(klanten)
  const [links, telefoon] = await Promise.all([leesLinks(), telefoonAgenda(`${maand}-01` < nu ? `${maand}-01` : nu, `${maand}-31` > tot ? `${maand}-31` : tot)])
  const vast = (van: string, t: string): Punt[] => [
    ...stand.planning.map((p) => ({ ...p, kort: p.van ? `${p.van} ${p.wat}` : p.wat, soort: "Eigen" as const })),
    ...telefoon.punten.map((p) => ({ ...p, kort: p.van ? `${p.van} ${p.wat}` : p.wat, soort: "Telefoon" as const, kleur: "var(--inkt)" })),
    ...klus.map((p) => ({ ...p, kort: p.wie, soort: "Klus" as const })),
    ...onderhoudsbeurten(klanten, van, t).map((p) => ({ ...p, kort: `${p.wie}, onderhoud`, soort: "Onderhoud" as const })),
  ].filter((p) => p.datum >= van && p.datum <= t)
  const straks = ([
    ...vast(nu, tot),
    ...klanten.filter((k) => k.opvolgen && k.opvolgen <= tot && isOpen(k.fase)).map((k) => ({ id: k.id, datum: k.opvolgen < nu ? nu : k.opvolgen, wat: `${k.naam}: ${k.volgende || "opvolgen"}`, kort: k.naam, soort: "Opvolgen" as const, href: `/dashboard/klanten/${k.id}` })),
  ] as Punt[]).sort((a, b) => a.datum.localeCompare(b.datum) || (a.van ?? "").localeCompare(b.van ?? "") || a.soort.localeCompare(b.soort))
  const dagen = [...new Set(straks.map((p) => p.datum))]
  const sleutel = agendaSleutel()
  const feed = sleutel ? `https://${h.get("host")}/api/agenda/${sleutel}.ics` : ""
  const webcal = feed.replace(/^https:/, "webcal:")
  const weken = weergave === "weken"

  return (
    <main className="nc">
      <Kop titel="Agenda">
        <Venster key={nieuw ?? "dicht"} knop="Inplannen" className="knop vol" titel="Inplannen" actie={nieuwPlan} begin={!!nieuw}>
          <Velden datum={isDag(nieuw) ? nieuw! : nu} />
        </Venster>
      </Kop>
      <div style={{ marginTop: 14 }}>
        <Chips label="Agenda bekijken per" keuzes={["Maand", "Weken"]} nu={weken ? "Weken" : "Maand"} href={(k) => (k === "Weken" ? "/dashboard/planning?weergave=weken" : "/dashboard/planning")} />
      </div>
      {weken ? (
        <Weken klus={klus} nu={nu} />
      ) : (
        <div className="twee dicht">
          <Maand maand={maand} nu={nu} punten={vast(`${maand}-01`, `${maand}-31`)} weer={weer} />
          <aside>
            <Deel titel="Wat er aankomt">
              {!dagen.length && <p className="leeg">De komende twee maanden staat er niets. Tik op een dag om iets te plannen.</p>}
              {dagen.map((d) => (
                <div key={d} style={{ marginTop: 14 }}>
                  <h3 className="klein">{d === nu ? "Vandaag" : hoofd(new Date(`${d}T12:00Z`).toLocaleDateString("nl-NL", { weekday: "long", day: "numeric", month: "long" }))}{weer[d] && straks.some((p) => p.datum === d && p.soort === "Klus") && <Weer w={weer[d]} />}</h3>
                  <ul className="lijst">
                    {straks.filter((p) => p.datum === d).map((p) => (
                      <li key={`${p.soort}-${p.id}`} className="kort">
                        {p.href ? <Link href={p.href}>{metTijd(p)}</Link> : p.soort === "Eigen" ? <Wijzig p={p} knop={metTijd(p)} className="link" /> : <span>{metTijd(p)}</span>}
                        {p.soort === "Eigen" ? <Doe actie={planWeg.bind(null, p.id)} klaar="Weggehaald" className="link klein kortknop">Weg<span className="weg-uit-beeld">: {p.wat}</span></Doe> : <span className="dim klein">{p.soort}</span>}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </Deel>
            <Deel titel="Ook op je telefoon">
              <p className="dim" style={{ marginTop: 6 }}>Deze agenda op je telefoon: één keer toevoegen, daarna loopt hij vanzelf mee.</p>
              {feed && (
                <div className="rij" style={{ marginTop: 12 }}>
                  <a href={webcal} className="knop">Apple Agenda</a>
                  <a href={`https://calendar.google.com/calendar/r?cid=${encodeURIComponent(webcal)}`} target="_blank" rel="noreferrer" className="knop">Google Agenda</a>
                </div>
              )}
              <p className="dim" style={{ marginTop: 18 }}>{links.length ? "De afspraken van je telefoon staan hier ook. Nieuwe zie je na een paar minuten tot een uur." : "Andersom kan ook: de afspraken van je telefoon hier."}</p>
              {telefoon.mis && <p role="alert" className="rood fout">Je telefoonagenda is nu niet te lezen. Afspraken van je telefoon kunnen hier ontbreken.</p>}
              <div className="rij" style={{ marginTop: 12 }}>
                <Venster knop={links.length ? "Telefoonagenda wijzigen" : "Mijn iPhone-agenda hier tonen"} titel="Je iPhone-agenda hier tonen" actie={telefoonLinks}>
                  <ol className="heel stappen">
                    <li>Open de app Agenda op je iPhone en tik onderaan op Agenda&apos;s.</li>
                    <li>Tik op de i achter je agenda en zet Openbare agenda aan.</li>
                    <li>Tik op Deel link, kies Kopieer en plak hem hieronder.</li>
                  </ol>
                  <label className="heel">Link van je agenda<textarea name="links" rows={3} maxLength={3000} defaultValue={links.join("\n")} placeholder="webcal://" autoCapitalize="none" spellCheck={false} /><span className="dim">Meer agenda&apos;s? Zet elke link op een eigen regel. Wie de link heeft, kan je afspraken lezen, dus deel hem met niemand.</span></label>
                </Venster>
              </div>
              <details className="uitklap">
                <summary>Lukt het niet?</summary>
                <p className="dim">Kopieer de link en plak hem in Google Agenda bij Andere agenda&apos;s, Via URL. Bijwerken duurt soms een paar uur. Deel de link met niemand.</p>
                <div className="rij">
                  {feed && <Kopieer pad={feed} />}
                  <AgendaBestand items={[...klus, ...stand.planning].map((p) => ({ id: p.id, titel: p.wat, van: p.datum, tot: p.datum, ...("van" in p ? { tijd: p.van, eind: p.tot } : {}) }))} />
                </div>
              </details>
            </Deel>
          </aside>
        </div>
      )}
    </main>
  )
}

function Velden({ wat, datum, van, tot }: Partial<Plan>) {
  return (
    <>
      <label className="heel">Wat en waar<input name="wat" required maxLength={160} defaultValue={wat} placeholder="Bijvoorbeeld minigraver ophalen in Stein" /></label>
      <label className="heel">Dag<input type="date" name="datum" required defaultValue={datum} /></label>
      <label>Van<input type="time" name="van" defaultValue={van} /></label>
      <label>Tot<input type="time" name="tot" defaultValue={tot} /></label>
      <p className="heel dim klein" style={{ marginTop: 8 }}>Zonder tijd geldt het de hele dag.</p>
    </>
  )
}

const Wijzig = ({ p, knop, className }: { p: Plan; knop: string; className: string }) => (
  <Venster knop={knop} className={className} titel="Afspraak wijzigen" actie={zetPlan.bind(null, p.id)}><Velden {...p} /></Venster>
)

function Weer({ w }: { w: DagWeer }) {
  const l = weerLabel(w)
  return <span className={l.let ? "rood" : "dim"}>, {l.tekst.toLowerCase()}</span>
}

function Maand({ maand, nu, punten, weer }: { maand: string; nu: string; punten: Punt[]; weer: Record<string, DagWeer> }) {
  const eerste = new Date(`${maand}-01T12:00:00Z`)
  const voor = (eerste.getUTCDay() + 6) % 7
  const aantal = new Date(Date.UTC(eerste.getUTCFullYear(), eerste.getUTCMonth() + 1, 0)).getUTCDate()
  const schuif = (n: number) => {
    const d = new Date(eerste)
    d.setUTCMonth(d.getUTCMonth() + n)
    return `/dashboard/planning?maand=${d.toISOString().slice(0, 7)}`
  }
  const weekdag = (d: string) => new Date(`${d}T12:00Z`).toLocaleDateString("nl-NL", { weekday: "long", day: "numeric", month: "long" })
  return (
    <section aria-labelledby="maand-kop">
      <div className="kop">
        <h2 id="maand-kop">{hoofd(eerste.toLocaleDateString("nl-NL", { month: "long", year: "numeric", timeZone: "UTC" }))}</h2>
        <div className="rij">
          <Link href={schuif(-1)} scroll={false} className="knop">Vorige</Link>
          <Link href={schuif(1)} scroll={false} className="knop">Volgende</Link>
        </div>
      </div>
      <div className="maand">
        {["ma", "di", "wo", "do", "vr", "za", "zo"].map((d) => <span key={d} className="dim klein weekdag">{d}</span>)}
        {Array.from({ length: aantal }, (_, i) => {
          const d = `${maand}-${String(i + 1).padStart(2, "0")}`
          const hier = punten.filter((p) => p.datum === d)
          return (
            <div key={d} className="dagvak" data-nu={d === nu || undefined} style={i === 0 ? { gridColumnStart: voor + 1 } : undefined}>
              <Link href={`/dashboard/planning?maand=${maand}&nieuw=${d}`} scroll={false} className="dagknop" aria-label={`Plannen op ${weekdag(d)}${hier.length ? `, er staan al ${hier.length} dingen` : ""}`}>
                {i + 1}
                {weer[d] && hier.some((p) => p.soort === "Klus") && <small className={weerLabel(weer[d]).let ? "rood" : "dim"}>{weerLabel(weer[d]).tekst}</small>}
              </Link>
              {hier.map((p) => {
                const stijl = { "--kleur": p.kleur ?? "var(--rand)" } as React.CSSProperties
                return p.href ? <Link key={p.id} href={p.href} title={p.wat} className="punt" style={stijl}>{p.kort}</Link> : p.soort === "Eigen" ? <Wijzig key={p.id} p={p} knop={p.kort} className="punt" /> : <span key={p.id} title={metTijd(p)} className="punt" style={stijl}>{p.kort}</span>
              })}
            </div>
          )
        })}
      </div>
    </section>
  )
}
