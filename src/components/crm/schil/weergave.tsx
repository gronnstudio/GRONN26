"use client"

import { useEffect, useState } from "react"
import { isAvond } from "@/components/weergave"
import { SPRONGEN } from "@/lib/crm/navigatie"

// Licht en donker lopen in het dashboard op de klok: donker van 19:00 tot 07:00 (Nick, 28 dec 2026:
// "laat dash op klok omspringen van licht naar donker"). Met de schakelaar linksonder wissel je zelf;
// dat geldt tot de klok weer omslaat. Los van de keuze op de site, die een eigen sleutel heeft.
// Het voorverf-script in src/app/layout.tsx leest dezelfde sleutel vóór de eerste verf.
const KEY = "gronn-dash-kleur"
const lees = (sleutel = KEY): { donker?: boolean; tot?: number; kleur?: string } => {
  try {
    return JSON.parse(localStorage.getItem(sleutel) || "{}")
  } catch {
    return {}
  }
}
const isDonker = () => {
  const s = lees()
  return (s.tot ?? 0) > Date.now() ? !!s.donker : isAvond()
}
/** De eerstvolgende 07:00 of 19:00. */
const omslag = () => {
  const d = new Date()
  const u = d.getHours()
  d.setHours(u < 7 ? 7 : u < 19 ? 19 : 31, 0, 0, 0)
  return d.getTime()
}

/** Een voorkeur voor een jaar in een koekje, zodat de server hem al weet bij het tekenen. */
export const onthoud = (naam: string, waarde: string) => {
  document.cookie = `${naam}=${encodeURIComponent(waarde)}; path=/dashboard; max-age=${waarde ? 31_536_000 : 0}; samesite=lax`
}

export function KleurSchakelaar() {
  const [donker, setDonker] = useState(false)

  useEffect(() => {
    const zet = () => {
      const d = isDonker()
      document.documentElement.classList.toggle("donker", d)
      setDonker(d)
    }
    const t = setTimeout(zet, 0)
    // Staat het dashboard open om 07:00 of 19:00, dan wisselt het mee; een telefoon die wakker wordt ook.
    const klok = setInterval(zet, 30_000)
    document.addEventListener("visibilitychange", zet)
    return () => {
      clearTimeout(t)
      clearInterval(klok)
      document.removeEventListener("visibilitychange", zet)
      // Terug naar de site zonder herladen: daar geldt de keuze van de site weer.
      const { kleur } = lees("gronn-weergave")
      document.documentElement.classList.toggle("donker", kleur === "donker" || (kleur === "auto" && isAvond()))
    }
  }, [])

  const wissel = () => {
    const d = !donker
    document.documentElement.classList.toggle("donker", d)
    setDonker(d)
    try {
      localStorage.setItem(KEY, JSON.stringify({ donker: d, tot: omslag() }))
    } catch {}
  }

  return (
    <button type="button" role="switch" aria-checked={donker} aria-label="Donker" title={donker ? "Naar licht" : "Naar donker"} className="kleur" onClick={wissel}>
      <svg viewBox="0 0 24 24" aria-hidden><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z" /></svg>
      <span>Donker</span>
      <span className="baan" aria-hidden />
    </button>
  )
}

export function Sneltoetsen({ doos }: { doos: React.RefObject<HTMLDialogElement | null> }) {
  return (
    <dialog ref={doos} aria-label="Sneltoetsen" className="klein-venster" onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}>
      <div>
        <h2>Sneltoetsen</h2>
        <ul>
          {[["Zoeken en iets nieuws", "Ctrl of ⌘", "K"], ...SPRONGEN.map((s) => [s.naam, "G", s.toets]), ["Deze lijst", "?"]].map(([naam, ...t]) => (
            <li key={naam}><span>{naam}</span><span>{t.map((x) => <kbd key={x}>{x}</kbd>)}</span></li>
          ))}
        </ul>
        <p><button type="button" onClick={() => doos.current?.close()}>Sluiten</button></p>
      </div>
    </dialog>
  )
}
