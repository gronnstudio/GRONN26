"use client"

import { useEffect, useRef, type ReactNode } from "react"
import { getImageProps } from "next/image"
import { useTaal } from "@/components/taal-klant"
import { TUIN, TUIN_STAAND } from "./beelden"

// HeroLandscape (brief §06, beelden 01-03 en 19): dezelfde tuin trekt zich bij
// gewone scroll terug van schermrand naar het redactionele kader, hoeken van 0
// naar 6px. Alleen clip-path en transform; de ruimte ligt vast, dus niets
// verschuift. Bij minder beweging (instelling of systeem) staat het beeld
// meteen in zijn eindstand (beeld 03). De tekst eronder beweegt niet.
export function HeroLandschap({ over, children }: { over: ReactNode; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null)
  const taal = useTaal()
  const alt = taal === "en" && TUIN.en ? TUIN.en.alt : TUIN.alt
  // Staand scherm krijgt een eigen, staande uitsnede (Nick, 11 dec 2026: "hero op
  // mobiel slechte kwaliteit"): het brede beeld was daar ruim drie keer opgerekt.
  const gemeen = { alt, fill: true, sizes: "100vw", priority: true }
  const { props: { srcSet: staand } } = getImageProps({ ...gemeen, src: TUIN_STAAND.src, quality: 75 })
  const { props: breed } = getImageProps({ ...gemeen, src: TUIN.src, quality: 75 })

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const html = document.documentElement
    const stil = () => html.classList.contains("stil") || matchMedia("(prefers-reduced-motion: reduce)").matches
    let frame = 0
    let zichtbaar = true
    const zet = () => {
      frame = 0
      const p = stil() ? 1 : Math.min(1, Math.max(0, scrollY / (innerHeight * 0.6)))
      el.style.setProperty("--p", p.toFixed(3))
    }
    const vraag = () => {
      if (zichtbaar && !frame) frame = requestAnimationFrame(zet)
    }
    // alleen rekenen zolang de opening in beeld is
    const io = new IntersectionObserver(([e]) => {
      zichtbaar = e.isIntersecting
      if (zichtbaar) vraag()
    })
    io.observe(el)
    zet()
    addEventListener("scroll", vraag, { passive: true })
    addEventListener("resize", vraag)
    return () => {
      io.disconnect()
      cancelAnimationFrame(frame)
      removeEventListener("scroll", vraag)
      removeEventListener("resize", vraag)
    }
  }, [])

  return (
    <section ref={ref} className="ls-hero" aria-labelledby="ls-titel">
      <div className="ls-hero-kader">
        <div className="ls-beeld ls-hero-beeld" data-soort="ai">
          <picture>
            <source media="(orientation: portrait)" srcSet={staand} sizes="100vw" />
            <img {...breed} alt={alt} style={{ ...breed.style, objectPosition: TUIN.brandpunt }} />
          </picture>
        </div>
        {/* Schermvullend beeld met de tekst erover (Nick, 11 dec 2026: "hero vol
            afbeelding met tekst eroverheen, minder tekst"). Mag hier: TUIN is een
            AI-beeld; over Nicks eigen werk komt nooit tekst. */}
        <div className="ls-hero-over">{over}</div>
      </div>
      {children}
    </section>
  )
}
