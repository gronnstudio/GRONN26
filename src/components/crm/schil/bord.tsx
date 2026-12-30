"use client"

import Link from "next/link"
import { startTransition, useOptimistic } from "react"
import { aanvraagNaarKlant } from "@/app/dashboard/acties"
import { zetFase, zetOnderhoud } from "@/app/dashboard/klanten/acties"
import { KOLOMMEN, type Kolom, type Pijpkaart } from "@/lib/crm/pijplijn"
import { meld } from "../melding"
import { useSlepen } from "./slepen"
import { Doe } from "./venster"

export type Bordkaart = Pijpkaart & { wanneer: string; laat: boolean }
export type Nieuweling = { id: string; naam: string; wat: string; wanneer: string; moodboard?: string }

/** Hele euro's: hier gaat het om de grote lijn. */
const euro = (n: number) => `€\u00a0${Math.round(n).toLocaleString("nl-NL")}`
const NA = ["Betalen", "Nazorg"] as string[]
/** Waar een kaart heen kan. Onderhoud pas na de oplevering; Betalen en Nazorg zijn samen "Opgeleverd". */
const doelen = (k: Bordkaart) => [
  ...KOLOMMEN.flatMap((c) => ("fase" in c && !NA.includes(c.naam) && c.naam !== k.kolom ? [c.naam as string] : [])),
  ...(NA.includes(k.kolom) ? ["Onderhoud"] : k.kolom === "Onderhoud" ? [] : ["Opgeleverd"]),
  "Gaat niet door",
]

/**
 * De pijplijn: drie rijen onder elkaar, dus nooit zijwaarts zoeken. De hele kaart is sleepbaar, met de
 * muis en met je vinger (Nick, 30 dec 2026: "ipv dit maak ze sleepbaar"). Onderin verschijnt tijdens het
 * slepen een balk met de andere plekken. Zonder slepen: de fasen op de projectpagina.
 */
export function Bord({ kaarten, nieuw }: { kaarten: Bordkaart[]; nieuw: Nieuweling[] }) {
  const [lijst, schuif] = useOptimistic(kaarten, (l, [id, naar]: [string, string]) =>
    naar === "Gaat niet door" ? l.filter((k) => k.id !== id) : l.map((k) => (k.id === id ? { ...k, kolom: (naar === "Opgeleverd" ? "Nazorg" : naar) as Kolom } : k)),
  )
  const zet = (k: Bordkaart, naar: string) =>
    startTransition(async () => {
      schuif([k.id, naar])
      if (naar === "Onderhoud") await zetOnderhoud(k.id)
      else await zetFase(k.id, naar === "Gaat niet door" ? "Verloren" : naar === "Opgeleverd" ? naar : fase(naar))
      meld(naar === "Gaat niet door" ? `${k.naam} gaat niet door` : `${k.naam} staat op ${naar.toLowerCase()}`)
    })

  const laatLos = (k: Bordkaart, plek: string) => {
    const naar = NA.includes(plek) ? "Opgeleverd" : plek
    if (!plek || plek === k.kolom) return
    if (doelen(k).includes(naar)) zet(k, naar)
    else meld(plek === "Onderhoud" ? "Onderhoud kan na de oplevering" : "Deze kaart schuift vanzelf door")
  }

  const { wortel, boven, sleept, greep } = useSlepen(laatLos)

  return (
    <div ref={wortel} data-sleept={sleept ? "" : undefined}>
      {[...new Set(KOLOMMEN.map((c) => c.deel))].map((deel) => (
        <div key={deel} className="pijp">
          <h2>{deel}</h2>
          <div className="bord">
            {KOLOMMEN.filter((c) => c.deel === deel).map(({ naam, kleur }) => {
              const hier = lijst.filter((k) => k.kolom === naam)
              const bedrag = Math.round(hier.reduce((t, k) => t + k.bedrag, 0))
              const n = naam === "Nieuw" ? nieuw.length : hier.length
              return (
                <section
                  key={naam}
                  aria-label={naam}
                  style={{ "--kleur": kleur } as React.CSSProperties}
                  data-op={(boven === naam && sleept?.kolom !== naam) || undefined}
                  data-doel={naam === "Nieuw" ? undefined : naam}
                >
                  <h3>{naam}</h3>
                  <span className="dim klein">{n || "Niemand"}{bedrag > 0 && `, ${euro(bedrag)}${naam === "Betalen" ? " open" : ""}`}</span>
                  {naam === "Nieuw" && nieuw.map((a) => (
                    <div key={a.id} className="kaart">
                      <Link href="/dashboard/aanvragen"><b>{a.naam}</b><span className="dim">{a.wat}</span><span>{a.wanneer}</span></Link>
                      {a.moodboard && <a href={a.moodboard} target="_blank" rel="noreferrer" className="knop">Bekijk moodboard<span className="weg-uit-beeld"> van {a.naam}</span></a>}
                      <Doe actie={aanvraagNaarKlant.bind(null, a.id)}>Maak klant<span className="weg-uit-beeld"> van {a.naam}</span></Doe>
                    </div>
                  ))}
                  {hier.map((k) => (
                    <div key={k.id} className="kaart sleep" data-weg={sleept?.id === k.id || undefined} {...greep(k)}>
                      <Link href={k.href} draggable={false}>
                        <b>{k.naam}</b>
                        {k.wat && <span className="dim">{k.wat}</span>}
                        {k.bedrag > 0 && <span>{euro(k.bedrag)}{naam === "Betalen" && " open"}</span>}
                        {(k.stap || k.wanneer) && <span className={k.laat ? "rood" : undefined}>{[k.stap, k.wanneer].filter(Boolean).join(", ")}</span>}
                        {k.vergeten && <span className="vergeten"><i aria-hidden>!</i>Geen volgende stap</span>}
                      </Link>
                      {k.moodboard && <a href={k.moodboard} target="_blank" rel="noreferrer" className="knop">Bekijk moodboard<span className="weg-uit-beeld"> van {k.naam}</span></a>}
                    </div>
                  ))}
                </section>
              )
            })}
          </div>
        </div>
      ))}
      {sleept && (
        <div className="sleepbalk" aria-hidden>
          {doelen(sleept).map((d) => <span key={d} style={{ "--kleur": kleurVan(d) } as React.CSSProperties} data-doel={d} data-op={boven === d || undefined}>{d}</span>)}
        </div>
      )}
    </div>
  )
}

const kleurVan = (doel: string) => KOLOMMEN.find((c) => c.naam === (doel === "Opgeleverd" ? "Nazorg" : doel))?.kleur ?? "var(--rand)"
const fase = (kolom: string) => {
  const c = KOLOMMEN.find((x) => x.naam === kolom)
  return c && "fase" in c ? c.fase : ""
}
