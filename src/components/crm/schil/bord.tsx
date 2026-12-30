"use client"

import Link from "next/link"
import { startTransition, useOptimistic, useState } from "react"
import { aanvraagNaarKlant } from "@/app/dashboard/acties"
import { zetFase, zetOnderhoud } from "@/app/dashboard/klanten/acties"
import { KOLOMMEN, type Kolom, type Pijpkaart } from "@/lib/crm/pijplijn"
import { meld } from "../melding"
import { Doe } from "./venster"

export type Bordkaart = Pijpkaart & { wanneer: string; laat: boolean }
export type Nieuweling = { id: string; naam: string; wat: string; wanneer: string }

/** Hele euro's: hier gaat het om de grote lijn. */
const euro = (n: number) => `€\u00a0${Math.round(n).toLocaleString("nl-NL")}`
const NA = ["Betalen", "Nazorg"] as string[]
/** Waar een kaart heen kan. Onderhoud pas na de oplevering; Betalen en Nazorg zijn samen "Opgeleverd". */
const doelen = (k: Bordkaart) => [
  ...KOLOMMEN.flatMap((c) => ("fase" in c && !NA.includes(c.naam) && c.naam !== k.kolom ? [c.naam as string] : [])),
  ...(NA.includes(k.kolom) ? ["Onderhoud"] : k.kolom === "Onderhoud" ? [] : ["Opgeleverd"]),
  "Gaat niet door",
]

/** De pijplijn: drie rijen onder elkaar, dus nooit zijwaarts zoeken. Slepen kan, kiezen op de kaart ook. */
export function Bord({ kaarten, nieuw }: { kaarten: Bordkaart[]; nieuw: Nieuweling[] }) {
  const [lijst, schuif] = useOptimistic(kaarten, (l, [id, naar]: [string, string]) =>
    naar === "Gaat niet door" ? l.filter((k) => k.id !== id) : l.map((k) => (k.id === id ? { ...k, kolom: (naar === "Opgeleverd" ? "Nazorg" : naar) as Kolom } : k)),
  )
  const [boven, setBoven] = useState("")

  const zet = (k: Bordkaart, naar: string) =>
    startTransition(async () => {
      schuif([k.id, naar])
      if (naar === "Onderhoud") await zetOnderhoud(k.id)
      else await zetFase(k.id, naar === "Gaat niet door" ? "Verloren" : naar === "Opgeleverd" ? naar : fase(naar))
      meld(naar === "Gaat niet door" ? `${k.naam} gaat niet door` : `${k.naam} staat op ${naar.toLowerCase()}`)
    })

  return [...new Set(KOLOMMEN.map((c) => c.deel))].map((deel) => (
    <div key={deel} className="pijp">
      <h2>{deel}</h2>
      <div className="bord">
        {KOLOMMEN.filter((c) => c.deel === deel).map(({ naam }) => {
          const hier = lijst.filter((k) => k.kolom === naam)
          const bedrag = Math.round(hier.reduce((t, k) => t + k.bedrag, 0))
          const n = naam === "Nieuw" ? nieuw.length : hier.length
          return (
            <section
              key={naam}
              aria-label={naam}
              data-op={boven === naam || undefined}
              onDragOver={(e) => {
                if (naam === "Nieuw") return
                e.preventDefault()
                setBoven(naam)
              }}
              onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setBoven("")}
              onDrop={(e) => {
                e.preventDefault()
                setBoven("")
                const k = lijst.find((x) => x.id === e.dataTransfer.getData("text/plain"))
                const naar = NA.includes(naam) ? "Opgeleverd" : naam
                if (!k || k.kolom === naam) return
                if (doelen(k).includes(naar)) zet(k, naar)
                else meld(naam === "Onderhoud" ? "Onderhoud kan na de oplevering" : "Deze kaart schuift vanzelf door na betaling")
              }}
            >
              <h3>{naam}</h3>
              <span className="dim klein">{n || "Niemand"}{bedrag > 0 && `, ${euro(bedrag)}${naam === "Betalen" ? " open" : ""}`}</span>
              {naam === "Nieuw" && nieuw.map((a) => (
                <div key={a.id} className="kaart">
                  <Link href="/dashboard/aanvragen"><b>{a.naam}</b><span className="dim">{a.wat}</span><span>{a.wanneer}</span></Link>
                  <Doe actie={aanvraagNaarKlant.bind(null, a.id)}>Maak klant<span className="weg-uit-beeld"> van {a.naam}</span></Doe>
                </div>
              ))}
              {hier.map((k) => (
                <div key={k.id} className="kaart" draggable onDragStart={(e) => e.dataTransfer.setData("text/plain", k.id)}>
                  <Link href={k.href} draggable={false}>
                    <b>{k.naam}</b>
                    {k.wat && <span className="dim">{k.wat}</span>}
                    {k.bedrag > 0 && <span>{euro(k.bedrag)}{naam === "Betalen" && " open"}</span>}
                    {(k.stap || k.wanneer) && <span className={k.laat ? "rood" : undefined}>{[k.stap, k.wanneer].filter(Boolean).join(", ")}</span>}
                  </Link>
                  <select aria-label={`Verplaats ${k.naam}`} value="" onChange={(e) => zet(k, e.target.value)}>
                    <option value="" disabled>Verplaats</option>
                    {doelen(k).map((d) => <option key={d}>{d}</option>)}
                  </select>
                </div>
              ))}
            </section>
          )
        })}
      </div>
    </div>
  ))
}

const fase = (kolom: string) => {
  const c = KOLOMMEN.find((x) => x.naam === kolom)
  return c && "fase" in c ? c.fase : ""
}
