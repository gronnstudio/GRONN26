"use client"

import { useRef, type CSSProperties } from "react"
import { T } from "@/components/taal"
import type { L } from "@/lib/i18n"
import { useVoortgang } from "./voorpagina-proef"
import "./vergelijk-schuif.css"

// Sectie 3 (Nick, 16 dec 2026, Kora): de lichte sectie schuift over het beeld, de kop
// splitst opzij, de kaart "zonder" komt omhoog en "met GRØNN" schuift erachter vandaan.
// Alles op de scroll (--p 0..1 over de plakhoogte).

// Botanisch watermerk achter de kaarten (Nick, 17 dec 2026, koos B): een handgetekende
// vijveroever (riet, lisdodde, iris, waterlelieblad), als masker zodat hij de inktkleur volgt
function Watermerk() {
  return <div className="vs-watermerk" aria-hidden />
}

function Kruis() {
  return <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="m6 6 8 8M14 6l-8 8" /></svg>
}
function Vink() {
  return <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="m5 10.5 3.2 3L15 6.5" /></svg>
}

export function VergelijkSchuif({ regels }: { regels: [L, L][] }) {
  const ref = useRef<HTMLElement>(null)
  useVoortgang(ref, "plak")
  const kop1 = { nl: "Wat verandert er", en: "What changes" }
  const kop2 = { nl: "als je met mij werkt.", en: "when you work with me." }
  const woorden = (t: L, start: number) =>
    t.nl.split(" ").map((w, i) => <span key={i} style={{ "--w": start + i } as CSSProperties}>{w} </span>)
  return (
    <section ref={ref} className="vs" aria-labelledby="vs-kop">
      <div className="vs-plak">
        <Watermerk />
        <h2 id="vs-kop" className="vs-kop" style={{ "--nw": kop1.nl.split(" ").length + kop2.nl.split(" ").length } as CSSProperties}>
          <span className="vs-r1" lang="nl" aria-hidden>{woorden(kop1, 0)}</span>
          <span className="vs-r2" lang="nl" aria-hidden>{woorden(kop2, kop1.nl.split(" ").length)}</span>
          <span className="sr-only"><T t={kop1} /> <T t={kop2} /></span>
        </h2>
        <div className="vs-kaarten">
          <div className="vs-kaart vs-met">
            <p className="vs-klein">Met GRØNN</p>
            <p className="vs-titel"><T t={{ nl: "Eén plan, één vaste prijs.", en: "One plan, one fixed price." }} /></p>
            <ul>{regels.map(([, met]) => <li key={met.nl}><Vink /><T t={met} /></li>)}</ul>
          </div>
          <div className="vs-kaart vs-zonder">
            <p className="vs-klein"><T t={{ nl: "Zonder plan", en: "Without a plan" }} /></p>
            <p className="vs-titel"><T t={{ nl: "Losse klussen, losse prijzen.", en: "Separate jobs, separate prices." }} /></p>
            <ul>{regels.map(([zonder]) => <li key={zonder.nl}><Kruis /><T t={zonder} /></li>)}</ul>
          </div>
        </div>
      </div>
    </section>
  )
}
