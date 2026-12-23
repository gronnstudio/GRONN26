"use client"

import { useRouter } from "next/navigation"
import { useState, useTransition } from "react"
import type { Bevinding, Foto } from "@/lib/crm/klant"
import { INTAKE_ANTWOORD, type IntakeAntwoord } from "./intake"

// Wat Claude op de foto's zag, als voorstel (intake.md §5). Bevestigen met een
// voorgesteld antwoord zet dat antwoord in de intake, via dezelfde weg als
// zelf invullen; afwijzen bewaart alleen de status. Niets wordt vanzelf een antwoord.

const MAX = 12

export function Bevindingen({
  klant,
  tuin,
  fotos,
  bevindingen,
  vragen,
  zet,
}: {
  klant: string
  tuin: string
  fotos: Foto[]
  bevindingen: Bevinding[]
  vragen: Record<string, string>
  zet: (id: string, status: Bevinding["status"]) => Promise<void>
}) {
  const router = useRouter()
  const [bezig, setBezig] = useState(false)
  const [melding, setMelding] = useState("")
  const [, start] = useTransition()
  const nieuw = fotos.filter((f) => f.moment === "Opname" && !f.bekeken)
  const voorstellen = bevindingen.filter((b) => b.status === "voorstel")
  const bevestigd = bevindingen.filter((b) => b.status === "bevestigd")

  async function analyseer() {
    setBezig(true)
    setMelding("")
    try {
      const r = await fetch("/api/crm/analyse", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ klant, tuin, fotos: nieuw.slice(0, MAX).map((f) => f.id) }) })
      const d = (await r.json().catch(() => ({}))) as { fout?: string; aantal?: number }
      setMelding(d.fout ?? `${d.aantal ?? 0} voorstel${d.aantal === 1 ? "" : "len"} erbij.`)
      if (r.ok) router.refresh()
    } catch {
      setMelding("Analyse lukte niet, probeer het opnieuw.")
    }
    setBezig(false)
  }

  const kies = (b: Bevinding, status: Bevinding["status"]) =>
    start(async () => {
      if (status === "bevestigd" && b.vraag && b.antwoord)
        window.dispatchEvent(new CustomEvent<IntakeAntwoord>(INTAKE_ANTWOORD, { detail: { tuin, vraag: b.vraag, antwoord: b.antwoord } }))
      await zet(b.id, status)
      router.refresh()
    })

  return (
    <section aria-labelledby="bevindingen-kop">
      <h2 id="bevindingen-kop">Wat er op de foto&apos;s te zien is</h2>
      <p className="dim klein">Claude kijkt mee en doet voorstellen. Pas als je klopt kiest, wordt het een antwoord. Maten van een foto zijn een schatting.</p>
      <button type="button" onClick={analyseer} disabled={bezig || !nieuw.length} className="knop" style={{ marginTop: 12 }}>
        {bezig ? "Claude kijkt" : nieuw.length ? `Laat Claude kijken naar ${Math.min(nieuw.length, MAX)} foto${nieuw.length === 1 ? "" : "'s"}` : "Alle foto's zijn bekeken"}
      </button>
      {melding && <p role="status" style={{ marginTop: 10 }}>{melding}</p>}
      <ul className="lijst">
        {voorstellen.map((b) => {
          const bron = b.bron.filter((f) => fotos.some((x) => x.id === f)).slice(0, 4)
          return (
            <li key={b.id} style={{ padding: "14px 0" }}>
              <p>{b.tekst}</p>
              <p className="dim klein">{b.zone}, {b.zeker}</p>
              {b.vraag && b.antwoord && <p>{vragen[b.vraag] ?? b.vraag}: <b>{b.antwoord}</b></p>}
              {b.meting && <p className="rood">Nog meten: {b.meting}</p>}
              {bron.length > 0 && (
                <div className="bron">
                  {/* eslint-disable-next-line @next/next/no-img-element -- privé foto achter de inlog */}
                  {bron.map((f) => <img key={f} src={`/api/crm/foto?id=${f}`} alt="" loading="lazy" />)}
                </div>
              )}
              <div className="rij" style={{ marginTop: 10 }}>
                <button type="button" onClick={() => kies(b, "bevestigd")} className="knop vol">Klopt</button>
                <button type="button" onClick={() => kies(b, "afgewezen")} className="knop">Klopt niet</button>
              </div>
            </li>
          )
        })}
      </ul>
      {bevestigd.length > 0 && (
        <details className="uitklap">
          <summary>{bevestigd.length} bevestigd</summary>
          <ul className="lijst">{bevestigd.map((b) => <li key={b.id} style={{ padding: "9px 0" }}>{b.zone}: {b.tekst}{b.meting && <span className="dim"> Nog meten: {b.meting}</span>}</li>)}</ul>
        </details>
      )}
    </section>
  )
}
