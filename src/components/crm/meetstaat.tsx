"use client"

import { useEffect, useState } from "react"
import { toonDecimaal } from "@/lib/crm/geld"
import { meetstaat } from "@/lib/crm/meetstaat"
import type { Zone } from "@/lib/crm/vragenlijst"
import { INTAKE_ZONES, type IntakeZones } from "./intake"

// De meetstaat naast de intake: rekent mee zodra een maat verandert, ook
// voordat de pagina ververst. "Zet in calculatie" maakt er regels van.
export function Meetstaat({ tuin, zones: begin, naarCalculatie }: { tuin: string; zones: Zone[]; naarCalculatie: string }) {
  const [zones, setZones] = useState(begin)
  useEffect(() => {
    const zet = (e: Event) => {
      const d = (e as CustomEvent<IntakeZones>).detail
      if (d?.tuin === tuin) setZones(d.zones)
    }
    window.addEventListener(INTAKE_ZONES, zet)
    return () => window.removeEventListener(INTAKE_ZONES, zet)
  }, [tuin])

  const staat = meetstaat(zones)
  if (!staat.length) return null
  return (
    <section aria-labelledby="meetstaat-kop">
      <h2 id="meetstaat-kop">Wat je nodig hebt</h2>
      <p className="dim klein">Uitgerekend uit de maten van de zones.</p>
      {staat.map((z) => (
        <div key={z.zone} style={{ marginTop: 14 }}>
          <h3>{z.zone}</h3>
          {z.mist && <p className="dim">{z.mist}</p>}
          <ul className="lijst">
            {z.regels.map((r) => (
              <li key={r.wat} style={{ padding: "8px 0" }}>
                <span className="kort" style={{ minHeight: 0, padding: 0 }}><span>{r.wat}</span><b>{r.hoeveelheid ? `${toonDecimaal(r.hoeveelheid, 3)} ${r.eenheid}` : "Onbekend"}</b></span>
                <span className="dim klein">{r.formule}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
      {/* Altijd: ook een lege meetstaat haalt oude meetregels uit de calculatie. Een gewone link: wacht de opname nog op bewaren, dan waarschuwt de browser eerst. */}
      <a href={naarCalculatie} className="knop" style={{ marginTop: 14 }}>Zet in een calculatie</a>
    </section>
  )
}
