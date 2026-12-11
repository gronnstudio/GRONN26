"use client"

import { useEffect, useRef, useState } from "react"
import { T } from "@/components/taal"
import type { L } from "@/lib/i18n"

// Scrollfilm "een vijver die ontstaat" (Nick, 11 dec 2026: "begin een preview",
// naar builtwithdepth.com). Geen video en geen 3D: zes stilstaande beelden met
// dezelfde camera, die bij het scrollen in elkaar overvloeien terwijl de camera
// langzaam inzoomt. Losse plaatjes zijn lichter en scherper dan een video. Het zijn AI-beelden, geen eigen werk; daarom mag er tekst over.
// Geen herkomstlabel: Nick wil "AI-visualisatie" nergens zien (21 nov 2026). Bij minder beweging staat alleen het eindbeeld er.
// 11 dec 2026, Nick: "maak de vijver nog 3 keer zo uitgebreid": achttien beelden,
// van uitzetten tot een jaar later. De lijst toont de zes fases; de kop de stap.
const FASES: L[] = [
  { nl: "Grondwerk", en: "Groundwork" },
  { nl: "Folie", en: "Liner" },
  { nl: "Stenen", en: "Stones" },
  { nl: "Water", en: "Water" },
  { nl: "Leven", en: "Life" },
  { nl: "Seizoenen", en: "Seasons" },
]
const STAPPEN: { t: L; fase: number }[] = [
  { t: { nl: "Uitzetten", en: "Marking out" }, fase: 0 },
  { t: { nl: "Graszoden eraf", en: "Lifting the turf" }, fase: 0 },
  { t: { nl: "Graven", en: "Digging" }, fase: 0 },
  { t: { nl: "Plateaus op diepte", en: "Shelves at depth" }, fase: 0 },
  { t: { nl: "Beschermvlies", en: "Underlay" }, fase: 1 },
  { t: { nl: "Folie", en: "Liner" }, fase: 1 },
  { t: { nl: "Grote keien", en: "Large boulders" }, fase: 2 },
  { t: { nl: "Waterval", en: "Waterfall" }, fase: 2 },
  { t: { nl: "Grind en zand", en: "Gravel and sand" }, fase: 2 },
  { t: { nl: "Vullen", en: "Filling" }, fase: 3 },
  { t: { nl: "Water", en: "Water" }, fase: 3 },
  { t: { nl: "Planten", en: "Planting" }, fase: 4 },
  { t: { nl: "Leven", en: "Life" }, fase: 4 },
  { t: { nl: "Zomer", en: "Summer" }, fase: 5 },
  { t: { nl: "Avond", en: "Evening" }, fase: 5 },
  { t: { nl: "Herfst", en: "Autumn" }, fase: 5 },
  { t: { nl: "Winter", en: "Winter" }, fase: 5 },
  { t: { nl: "Een jaar later", en: "A year later" }, fase: 5 },
]

// Achttien beelden tegelijk laden is te zwaar: een beeld krijgt pas een src
// als de film binnen twee stappen ervan is.
const VOORUIT = 2

export function VijverFilm() {
  const ref = useRef<HTMLElement>(null)
  const [stap, setStap] = useState(0)
  const [geladen, setGeladen] = useState(VOORUIT)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const html = document.documentElement
    const stil = () => html.classList.contains("stil") || matchMedia("(prefers-reduced-motion: reduce)").matches
    let frame = 0
    const zet = () => {
      frame = 0
      const r = el.getBoundingClientRect()
      const p = stil() ? 1 : Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight)))
      const t = p * (STAPPEN.length - 1)
      el.style.setProperty("--film", p.toFixed(4))
      el.querySelectorAll<HTMLElement>(".ls-film-beeld").forEach((b, i) => {
        // latere beelden liggen bovenop en lopen vol tussen de vorige stap en de hunne
        b.style.opacity = String(Math.max(0, Math.min(1, t - i + 1)))
      })
      const nu = Math.round(t)
      setStap(nu)
      setGeladen((g) => Math.max(g, Math.ceil(t) + VOORUIT))
    }
    const vraag = () => { if (!frame) frame = requestAnimationFrame(zet) }
    zet()
    addEventListener("scroll", vraag, { passive: true })
    addEventListener("resize", vraag)
    return () => {
      cancelAnimationFrame(frame)
      removeEventListener("scroll", vraag)
      removeEventListener("resize", vraag)
    }
  }, [])

  return (
    <section ref={ref} className="ls-film" aria-labelledby="ls-film-kop">
      <div className="ls-film-plak">
        {STAPPEN.map((_, i) => (
          <picture key={i}>
            {i <= geladen && <source media="(max-width: 767px)" srcSet={`/film/vijver-${i + 1}-klein.webp`} />}
            <img className="ls-film-beeld" src={i <= geladen ? `/film/vijver-${i + 1}.webp` : undefined} alt="" decoding="async" style={{ opacity: i === 0 ? 1 : 0 }} />
          </picture>
        ))}
        <div className="ls-film-tekst">
          <p className="ls-film-merk"><T t={{ nl: "Zo ontstaat een vijver", en: "How a pond comes to life" }} /></p>
          <h2 id="ls-film-kop" className="ls-h1"><T t={STAPPEN[stap].t} /></h2>
          <ol className="ls-film-stappen" aria-label="Stappen">
            {FASES.map((f, i) => (
              <li key={i} aria-current={i === STAPPEN[stap].fase ? "step" : undefined}><T t={f} /></li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}
