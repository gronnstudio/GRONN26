"use client"

import Link from "next/link"
import { startTransition, useOptimistic, useState } from "react"
import { zetFase } from "@/app/dashboard/klanten/acties"
import { euro } from "@/lib/format"
import { meld } from "../melding"

export type Kaart = { id: string; naam: string; wat: string; waarde: number; fase: string }

/** Het bord: per fase een kolom. Slepen zet de klus in die fase; op de telefoon doe je dat in het project. */
export function Bord({ fasen, kaarten }: { fasen: string[]; kaarten: Kaart[] }) {
  const [lijst, schuif] = useOptimistic(kaarten, (l, [id, fase]: [string, string]) => l.map((k) => (k.id === id ? { ...k, fase } : k)))
  const [boven, setBoven] = useState("")
  return (
    <div className="bord">
      {fasen.map((f) => {
        const hier = lijst.filter((k) => k.fase === f)
        const som = Math.round(hier.reduce((t, k) => t + k.waarde, 0))
        return (
          <section
            key={f}
            aria-label={f}
            data-op={boven === f || undefined}
            onDragOver={(e) => {
              e.preventDefault()
              setBoven(f)
            }}
            onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setBoven("")}
            onDrop={(e) => {
              e.preventDefault()
              setBoven("")
              const k = lijst.find((x) => x.id === e.dataTransfer.getData("text/plain"))
              if (!k || k.fase === f) return
              startTransition(async () => {
                schuif([k.id, f])
                await zetFase(k.id, f)
                meld(`${k.naam} staat op ${f.toLowerCase()}`)
              })
            }}
          >
            <h2>{f}</h2>
            <span className="dim klein">{hier.length}{som > 0 && `, ${euro(som)}`}</span>
            {hier.map((k) => (
              <Link key={k.id} href={`/dashboard/nieuw/projecten/${k.id}`} className="kaart" draggable onDragStart={(e) => e.dataTransfer.setData("text/plain", k.id)}>
                <b>{k.naam}</b>
                <span className="dim">{k.wat}</span>
                {k.waarde > 0 && <span>{euro(k.waarde)}</span>}
              </Link>
            ))}
          </section>
        )
      })}
    </div>
  )
}
