"use client"

import { useEffect, useState } from "react"
import { isAvond } from "@/components/weergave"
import { SPRONGEN } from "@/lib/crm/navigatie"

// Kleur en beweging zijn dezelfde keuze als in Weergave op de site: wat je hier kiest geldt daar ook.
// Het voorverf-script in src/app/layout.tsx zet ze vóór de eerste verf. Het raster is alleen van het CRM.
type Kleur = "auto" | "licht" | "donker"
const KEY = "gronn-weergave"
const KEUZES: [Kleur, string][] = [
  ["auto", "Auto, donker van 19:00 tot 07:00"],
  ["licht", "Gouden Uur, licht"],
  ["donker", "Blauwe Uur, donker"],
]
const lees = (): { kleur?: Kleur; beweging?: boolean } => {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "{}")
  } catch {
    return {}
  }
}

/** Een voorkeur voor een jaar in een koekje, zodat de server hem al weet bij het tekenen. */
export const onthoud = (naam: string, waarde: string) => {
  document.cookie = `${naam}=${encodeURIComponent(waarde)}; path=/dashboard; max-age=${waarde ? 31_536_000 : 0}; samesite=lax`
}

export function WeergaveVenster({ doos, raster, zetRaster, toetsen }: { doos: React.RefObject<HTMLDialogElement | null>; raster: boolean; zetRaster: (aan: boolean) => void; toetsen: () => void }) {
  const [kleur, setKleur] = useState<Kleur>("auto")
  const [rustig, setRustig] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => {
      const s = lees()
      setKleur(s.kleur ?? "auto")
      setRustig(!!s.beweging)
    }, 0)
    // Staat het CRM open om 07:00 of 19:00, dan wisselt Auto vanzelf mee.
    const klok = setInterval(() => (lees().kleur ?? "auto") === "auto" && document.documentElement.classList.toggle("donker", isAvond()), 60_000)
    return () => {
      clearTimeout(t)
      clearInterval(klok)
    }
  }, [])

  const bewaar = (deel: { kleur?: Kleur; beweging?: boolean }) => {
    const s = { ...lees(), ...deel }
    const c = document.documentElement.classList
    c.toggle("donker", s.kleur === "donker" || ((s.kleur ?? "auto") === "auto" && isAvond()))
    c.toggle("stil", !!s.beweging)
    try {
      localStorage.setItem(KEY, JSON.stringify(s))
    } catch {}
  }

  return (
    <dialog ref={doos} aria-label="Weergave" className="klein-venster" onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}>
      <div>
        <h2>Weergave</h2>
        <fieldset>
          <legend>Kleur</legend>
          {KEUZES.map(([k, naam]) => (
            <label key={k}>
              <input type="radio" name="crm-kleur" checked={kleur === k} onChange={() => { setKleur(k); bewaar({ kleur: k }) }} />
              {naam}
            </label>
          ))}
        </fieldset>
        <label><input type="checkbox" checked={raster} onChange={(e) => zetRaster(e.target.checked)} />Blueprint, met raster</label>
        <label><input type="checkbox" checked={rustig} onChange={(e) => { setRustig(e.target.checked); bewaar({ beweging: e.target.checked }) }} />Minder beweging</label>
        <p>
          <button type="button" onClick={() => doos.current?.close()}>Sluiten</button>
          <button type="button" onClick={() => { doos.current?.close(); toetsen() }}>Sneltoetsen</button>
        </p>
      </div>
    </dialog>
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
