"use client"

import Link from "next/link"
import { startTransition, useOptimistic } from "react"
import { haalTerug, versleep } from "@/app/dashboard/studio/acties"
import { Doe } from "@/components/crm/schil/venster"
import { meld } from "@/components/crm/melding"
import { useSlepen } from "@/components/crm/schil/slepen"
import { ARCHIEF_KLEUR, FASEN, FASE_KLEUR, type Fase } from "@/lib/beheer/fasen"

export type Studiokaart = { id: string; titel: string; fase: Fase; stap: string; datum: string; bij: string; archief: boolean; beeld: React.ReactNode }
type Dag = { datum: string; dag: string; tijd?: { tijd: string; waarom: string } }

const kleur = (k: string) => ({ "--kleur": k }) as React.CSSProperties
const isDag = (plek: string) => /^\d/.test(plek)

/**
 * Je week, alle posts per stap en het archief. Elke kaart sleep je naar een andere stap, naar een dag of
 * naar het archief (Nick, 30 dec 2026: "laat me ook hierin ook slepen"). Zonder slepen: op het blad van de post.
 */
export function Studiobord({ week, kaarten, children }: { week: Dag[]; kaarten: Studiokaart[]; children: React.ReactNode }) {
  const [lijst, schuif] = useOptimistic(kaarten, (l, [id, naar]: [string, string]) =>
    l.map((k) => (k.id !== id ? k : naar === "Archief" ? { ...k, archief: true } : isDag(naar) ? { ...k, datum: naar, archief: false } : naar === "Geen dag" ? { ...k, datum: "" } : { ...k, fase: naar as Fase, stap: naar, archief: false })),
  )
  const { wortel, boven, sleept, greep } = useSlepen<{ k: Studiokaart; uitWeek?: boolean }>(({ k }, naar) => {
    if (!naar || naar === (isDag(naar) ? k.datum : k.archief ? "Archief" : k.fase)) return
    startTransition(async () => {
      schuif([k.id, naar])
      const mis = await versleep(k.id, naar)
      const dag = week.find((d) => d.datum === naar)
      meld(mis || (naar === "Archief" ? "Ligt in het archief" : naar === "Geen dag" ? "Uit je week gehaald" : dag ? `Staat op ${dag.dag.toLowerCase()} ${Number(dag.datum.slice(8))}` : `Staat op ${naar.toLowerCase()}`))
    })
  })
  const op = (naam: string) => (boven === naam ? "" : undefined)
  const weg = (k: Studiokaart) => (sleept?.k.id === k.id ? "" : undefined)
  const doet = lijst.filter((k) => !k.archief)
  const oud = lijst.filter((k) => k.archief)
  const kaart = (k: Studiokaart) => (
    <div key={k.id} className="kaart metbeeld sleep" data-weg={weg(k)} {...greep({ k })}>
      <Link href={`/dashboard/studio/${k.id}`} draggable={false}>
        {k.beeld}
        <span><b>{k.titel}</b><span className="dim">{k.bij}</span></span>
      </Link>
      {k.archief && <Doe actie={haalTerug.bind(null, k.id)} klaar="Hij doet weer mee" className="link">Zet terug<span className="weg-uit-beeld"> {k.titel}</span></Doe>}
    </div>
  )
  // Met je vinger liggen de plekken in een balk onderin; met de muis alleen wat je niet ziet staan.
  const balk = !sleept ? [] : sleept.uitWeek
    ? [...week.filter((d) => d.datum !== sleept.k.datum).map((d) => [d.datum, `${d.dag} ${Number(d.datum.slice(8))}`, "var(--rand)"]), ["Geen dag", "Geen dag", ARCHIEF_KLEUR]]
    : [...FASEN.filter((f) => f !== sleept.k.fase || sleept.k.archief).map((f) => [f, f, FASE_KLEUR[f]]), ...(sleept.k.archief ? [] : [["Archief", "Archief", ARCHIEF_KLEUR]])]

  return (
    <div ref={wortel} data-sleept={sleept ? "" : undefined}>
      <div className="stapel">
        <section aria-labelledby="je-week">
          <h2 id="je-week">Je week</h2>
          <ol className="week">
            {week.map(({ datum, dag, tijd }) => {
              const posts = doet.filter((k) => k.datum === datum)
              return (
                <li key={datum} data-nu={dag === "Vandaag" || undefined} data-doel={datum} data-op={op(datum)}>
                  <h3>{dag} <span className="dim">{Number(datum.slice(8))}</span></h3>
                  {posts.map((k) => (
                    <Link key={k.id} href={`/dashboard/studio/${k.id}`} aria-label={`${k.titel}, ${k.stap.toLowerCase()}`} className="weekpost sleep" draggable={false} data-weg={weg(k)} {...greep({ k, uitWeek: true })}>
                      {k.beeld}
                      <span><b>{k.titel}</b><span className="stip" style={kleur(FASE_KLEUR[k.fase])}>{k.stap}</span></span>
                    </Link>
                  ))}
                  {!posts.length && <p className="vrij">{tijd ? <>{tijd.tijd}<span>{tijd.waarom}</span></> : <span>Vrij</span>}</p>}
                </li>
              )
            })}
          </ol>
          {children}
        </section>
      </div>
      {lijst.length > 0 && (
        <div className="bord zes kleurig" role="group" aria-label="Alle posts per stap" tabIndex={0}>
          {FASEN.map((f) => {
            const rij = doet.filter((k) => k.fase === f).sort((a, b) => (f === "Geplaatst" ? b.datum.localeCompare(a.datum) : (a.datum || "9").localeCompare(b.datum || "9")))
            return (
              <section key={f} style={kleur(FASE_KLEUR[f])} data-doel={f} data-op={op(f)}>
                <h2>{f} <span className="dim">{rij.length}</span></h2>
                {rij.slice(0, 12).map(kaart)}
              </section>
            )
          })}
        </div>
      )}
      {lijst.length > 0 && (
        <div className="kleurig archief">
          <section style={kleur(ARCHIEF_KLEUR)} data-doel="Archief" data-op={op("Archief")} aria-labelledby="archief">
            <h2 id="archief">Archief <span className="dim">{oud.length}</span></h2>
            {oud.length ? <div>{oud.map(kaart)}</div> : <p className="dim">Nog leeg. Ideeën die tien dagen blijven liggen komen hier, en je kunt er zelf een kaart heen slepen. Er gaat niets weg.</p>}
          </section>
        </div>
      )}
      {sleept && (
        <div className="sleepbalk" aria-hidden>
          {balk.map(([doel, naam, k]) => <span key={doel} style={kleur(k)} data-doel={doel} data-op={op(doel)}>{naam}</span>)}
        </div>
      )}
    </div>
  )
}
