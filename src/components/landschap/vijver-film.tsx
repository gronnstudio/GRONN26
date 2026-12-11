"use client"

import { useEffect, useRef, useState } from "react"
import { T } from "@/components/taal"
import type { L } from "@/lib/i18n"

// Scrollfilm "een vijver die ontstaat" (Nick, 11 dec 2026: "begin een preview",
// naar builtwithdepth.com). Geen video en geen 3D: zes stilstaande beelden met
// dezelfde camera, die bij het scrollen in elkaar overvloeien terwijl de camera
// langzaam inzoomt. Zes plaatjes zijn lichter en scherper dan een film in losse
// beelden. Het zijn AI-beelden, geen eigen werk; daarom mag er tekst over.
// Geen herkomstlabel: Nick wil "AI-visualisatie" nergens zien (21 nov 2026). Bij minder beweging staat alleen het eindbeeld er.
const STAPPEN: L[] = [
  { nl: "Uitzetten", en: "Marking out" },
  { nl: "Graven", en: "Digging" },
  { nl: "Folie", en: "Liner" },
  { nl: "Stenen en waterval", en: "Stones and waterfall" },
  { nl: "Water", en: "Water" },
  { nl: "Leven", en: "Life" },
]

export function VijverFilm() {
  const ref = useRef<HTMLElement>(null)
  const [stap, setStap] = useState(0)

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
      setStap(Math.round(t))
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
            <source media="(max-width: 767px)" srcSet={`/film/vijver-${i + 1}-klein.webp`} />
            <img className="ls-film-beeld" src={`/film/vijver-${i + 1}.webp`} alt="" loading="lazy" decoding="async" style={{ opacity: i === 0 ? 1 : 0 }} />
          </picture>
        ))}
        <div className="ls-film-tekst">
          <p className="ls-film-merk"><T t={{ nl: "Zo ontstaat een vijver", en: "How a pond comes to life" }} /></p>
          <h2 id="ls-film-kop" className="ls-h1"><T t={STAPPEN[stap]} /></h2>
          <ol className="ls-film-stappen" aria-label="Stappen">
            {STAPPEN.map((s, i) => (
              <li key={i} aria-current={i === stap ? "step" : undefined}><T t={s} /></li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}
