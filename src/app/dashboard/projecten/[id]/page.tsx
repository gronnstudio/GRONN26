import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { STAPPEN } from "@/lib/crm/klant"
import { Agenda, Deel, Feiten, Kop, Tabel, hoofd, kort } from "@/components/crm/schil/delen"
import { Stukkenlijst } from "@/components/crm/schil/stukken"
import { Doe, Knop, Venster } from "@/components/crm/schil/venster"
import { leesInkoop } from "@/lib/beheer/inkoop"
import { hoortBij, leesKlanten } from "@/lib/beheer/klanten"
import { leesStand } from "@/lib/beheer/stand"
import { leesUren } from "@/lib/beheer/uren"
import { plusDagen, vandaagNL, winstVan } from "@/lib/crm/overzicht"
import { agendaBij, mistKlic } from "@/lib/crm/werkdag"
import { euro } from "@/lib/format"
import { nieuwPlan } from "../../acties"
import { zetFase } from "../../klanten/acties"
import { nieuweRegel } from "../../uren/acties"
import { taakErbij, taakKlaar, taakWeg } from "../../werk-acties"

export const metadata: Metadata = { title: "Project" }
export const dynamic = "force-dynamic"

export default async function Project({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, klanten, stand, alleUren, alleInkoop] = await Promise.all([params, leesKlanten(), leesStand(), leesUren(), leesInkoop()])
  const k = klanten.find((x) => x.id === id)
  if (!k) notFound()
  const nu = vandaagNL()
  const oud = (tab: string) => `/dashboard/klanten/${k.id}?tab=${tab}`
  const fase = STAPPEN.indexOf(k.fase)
  const uren = alleUren.filter((r) => hoortBij(k, r.klant))
  const inkoop = alleInkoop.filter((i) => i.klantId === k.id)
  const gewerkt = uren.reduce((t, r) => t + r.uren, 0)
  const na = winstVan(k, alleInkoop, alleUren)
  const gerekend = na.gerekend
  const taken = k.projecten.flatMap((p) => p.taken.map((t) => ({ ...t, project: p.id })))
  const fotos = k.tuinen.flatMap((t) => t.fotos).sort((a, b) => b.datum.localeCompare(a.datum))
  const nl = (n: number) => n.toLocaleString("nl-NL", { maximumFractionDigits: 2 })

  return (
    <main className="nc">
      <Kop titel={k.wat || `Project van ${k.naam}`} sub={<><Link href={`/dashboard/klanten/${k.id}`} className="link">{k.naam}</Link>{k.plaats && ` in ${k.plaats}`}</>}>
        <Venster knop="Uren erbij" className="knop vol" titel={`Uren bij ${k.naam}`} actie={nieuweRegel}>
          <input type="hidden" name="klant" value={k.naam} />
          <input type="hidden" name="soort" value="Klus bij klant" />
          <label>Uren<input name="uren" required inputMode="decimal" pattern="[0-9]+([.,][0-9]+)?" title="Een getal, bijvoorbeeld 7,5" /></label>
          <label>Dag<input name="datum" type="date" required defaultValue={nu} /></label>
          <label className="heel">Wat heb je gedaan?<input name="wat" required maxLength={300} /></label>
        </Venster>
        <Venster knop="Dag plannen" titel="In de agenda" actie={nieuwPlan}>
          <label className="heel">Wat<input name="wat" required maxLength={160} defaultValue={`${k.naam}: werkdag`} /></label>
          <label className="heel">Dag<input name="datum" type="date" required defaultValue={plusDagen(nu, 1)} /></label>
          <label>Van<input type="time" name="van" /></label>
          <label>Tot<input type="time" name="tot" /></label>
        </Venster>
      </Kop>

      <form aria-label="Fase">
        <ol className="faselijn">
          {STAPPEN.map((f, i) => (
            <li key={f}><Knop formAction={zetFase.bind(null, k.id, f)} className={i < fase ? "was" : ""} aria-current={i === fase ? "step" : undefined} title={i === fase ? undefined : `Zet op ${f}`}>{f}</Knop></li>
          ))}
        </ol>
      </form>
      {k.fase === "Verloren" && <p className="rood" style={{ marginTop: 16 }}>Deze klus gaat niet door{k.verlorenReden && `: ${k.verlorenReden.toLowerCase()}`}. Klik op een fase om hem weer op te pakken.</p>}
      {mistKlic(k) && (
        <div className="rij" style={{ marginTop: 18 }}>
          <span>Ga je met een machine graven? Doe dan eerst een KLIC-melding.</span>
          <form action={taakErbij.bind(null, k.id)}><input type="hidden" name="naam" value="KLIC-melding doen" /><Knop className="link">Zet in de lijst</Knop></form>
        </div>
      )}

      <div className="twee dicht">
        <div>
          <Deel titel="Wat moet er gebeuren" rechts={<Venster knop="Stap erbij" className="link" titel="Stap erbij" actie={taakErbij.bind(null, k.id)}><label className="heel">Wat moet er gebeuren?<input name="naam" required maxLength={80} /></label></Venster>}>
            <ul className="lijst">
              {taken.map((t) => (
                <li key={t.id} className="stap">
                  <form action={taakKlaar.bind(null, k.id, t.project, t.id, !t.klaar)} style={{ flex: 1, display: "flex" }}><Knop role="checkbox" aria-checked={t.klaar} className="vink">{t.naam}</Knop></form>
                  {t.klaar && <Doe actie={taakWeg.bind(null, k.id, t.project, t.id)} className="link klein">Weg</Doe>}
                </li>
              ))}
              {!taken.length && <li className="leeg">Nog geen stappen.</li>}
            </ul>
          </Deel>
          <Deel titel="Agenda" rechts={<Link href="/dashboard/planning" className="link">Hele agenda</Link>}>
            <Agenda regels={agendaBij(k, stand, nu)} nu={nu} leeg="Nog niets gepland." />
          </Deel>
          <Deel titel="Uren en inkoop" rechts={<Link href={oud("uren")} className="link">Inkoop erbij</Link>}>
            <Tabel
              kop={["Wat", "Dag", "Uren", "Zonder btw"]}
              rechts={[2, 3]}
              leeg="Nog geen uren of inkoop."
              rijen={[
                ...uren.map((r) => ({ id: r.id, datum: r.datum, cellen: [r.wat || r.soort, <span key="d" className="dag">{hoofd(kort(r.datum, nu))}</span>, `${nl(r.uren)} uur`, null] })),
                ...inkoop.map((i) => ({ id: i.id, datum: i.datum, cellen: [<span key="i">{i.omschrijving || i.leverancier}{i.omschrijving && <small>{i.leverancier}</small>}</span>, <span key="d" className="dag">{hoofd(kort(i.datum, nu))}</span>, null, euro(i.bedrag / 100)] })),
              ].sort((a, b) => b.datum.localeCompare(a.datum))}
            />
          </Deel>
          <Deel titel="Foto's" rechts={<Link href={k.tuinen[0] ? `/dashboard/klanten/${k.id}/tuin/${k.tuinen[0].id}` : oud("tuinen")} className="link">Foto erbij</Link>}>
            {fotos.length ? (
              <div className="fotos">
                {fotos.slice(0, 12).map((f) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={f.id} src={`/api/crm/foto?id=${f.id}`} alt={f.bijschrift || `${f.moment}, ${kort(f.datum, nu)}`} loading="lazy" />
                ))}
              </div>
            ) : (
              <p className="leeg">Nog geen foto&apos;s.</p>
            )}
          </Deel>
        </div>
        <aside>
          <Deel titel="Wat je overhoudt">
            {na.omzet > 0 ? (
              <>
                <Feiten
                  lijst={[
                    ["Afgesproken, zonder btw", euro(na.omzet / 100)],
                    ["Inkoop, zonder btw", <span key="i">{euro(na.inkoop / 100)}{gerekend && gerekend.inkoop > 0 && <><br /><span className="dim klein">gerekend {euro(gerekend.inkoop / 100)}</span></>}</span>],
                    [na.verwacht && gerekend ? "Blijft over, verwacht" : "Blijft over", <b key="o" className={na.over < 0 ? "rood" : undefined}>{euro(na.over / 100)}</b>],
                    ["Uren", <span key="u">{nl(gewerkt)}{gerekend && <><br /><span className="dim klein">gerekend {nl(gerekend.uren)}</span></>}</span>],
                    [na.verwacht ? "Per uur, verwacht" : "Per gewerkt uur", na.perUur !== undefined && <b key="p" className={na.perUur < 0 ? "rood" : undefined}>{euro(na.perUur / 100)}</b>],
                    ["Per uur, gerekend", gerekend && euro(gerekend.perUur / 100)],
                  ]}
                />
                <p className="dim klein" style={{ marginTop: 10 }}>Gerekend met 21% btw over het bedrag van de offerte of de facturen.</p>
              </>
            ) : (
              <p className="leeg">Zodra de offerte akkoord is, zie je hier wat je overhoudt.</p>
            )}
          </Deel>
          <Deel titel="Offertes en facturen" rechts={<Link href={oud("stukken")} className="link">Beheren</Link>}>
            <Stukkenlijst k={k} nu={nu} />
          </Deel>
          <Deel titel="Rekenen en opmeten">
            <ul className="lijst">
              <li><Link href={oud("tuinen")} className="kort"><span>Opname</span><span className="dim">{k.tuinen.length ? `${k.tuinen.length} ${k.tuinen.length === 1 ? "tuin" : "tuinen"}` : "Nog niet"}</span></Link></li>
              <li><Link href={oud("calculaties")} className="kort"><span>Calculaties</span><span className="dim">{k.calculaties.length || "Nog geen"}</span></Link></li>
            </ul>
          </Deel>
        </aside>
      </div>
    </main>
  )
}
