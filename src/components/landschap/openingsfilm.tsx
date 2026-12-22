"use client"

import { useEffect, useRef, type ReactNode } from "react"
import { T } from "@/components/taal"
import "./seizoenen.css"
import "./openingsfilm.css"

// De opening als scrollfilm (Nick, 22 dec 2026: "From drawing to garden", daarna "Ja, als
// opening van de voorpagina"): een tekening wordt een wit model en daarna een echte tuin.
// Geen video, want vooruitspoelen in een video hapert op de iPhone: losse beelden op een
// canvas, waarbij twee buren in elkaar overvloeien. Zo zijn weinig beelden genoeg.
// AI-beelden, geen eigen werk, dus er mag tekst over. Minder beweging: alleen de tuin.
// Het laatste beeld is ook het beginbeeld van de Schakelaar, die eronder doorloopt.
const BREED = { map: "d", n: 43 }
const TELEFOON = { map: "t", n: 32 }
const naam = (map: string, i: number) => `/opening/${map}${String(i + 1).padStart(2, "0")}.webp`

export function Openingsfilm({ over }: { over: ReactNode }) {
  const ref = useRef<HTMLElement>(null)
  const doek = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const el = ref.current, c = doek.current, pen = c?.getContext("2d")
    if (!el || !c || !pen) return
    const html = document.documentElement
    const minder = matchMedia("(prefers-reduced-motion: reduce)")
    const stil = () => html.classList.contains("stil") || minder.matches
    const { map, n } = innerWidth < 768 ? TELEFOON : BREED
    const beelden: (HTMLImageElement | undefined)[] = Array(n)
    let frame = 0, weg = false, laden = false

    const teken = (b: HTMLImageElement, dekking: number) => {
      const s = Math.max(c.width / b.naturalWidth, c.height / b.naturalHeight)
      const w = b.naturalWidth * s, h = b.naturalHeight * s
      pen.globalAlpha = dekking
      pen.drawImage(b, (c.width - w) * 0.54, (c.height - h) / 2, w, h)
    }
    // tijdens het laden: het dichtstbijzijnde beeld dat er al is, aan beide kanten
    const buur = (i: number, stap: 1 | -1) => {
      while (i >= 0 && i < n && !beelden[i]) i += stap
      return i >= 0 && i < n ? i : -1
    }
    const zet = () => {
      frame = 0
      const r = el.getBoundingClientRect()
      const traag = innerWidth < 768 ? 1.5 : 1
      // de Schakelaar begint 130svh voor het einde; de tuin staat daarvoor nog even stil
      const p = stil() ? 1 : Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight * 1.8 * traag)))
      el.dataset.fase = p < 0.07 ? "begin" : p < 0.96 ? "midden" : "eind"
      el.toggleAttribute("data-slot", p >= 0.96 && !stil())
      html.classList.toggle("dock-later", r.bottom > innerHeight * 0.6)
      if (r.bottom < 0) return
      const x = p * (n - 1), a = buur(Math.floor(x), -1), b = buur(Math.ceil(x), 1)
      if (a < 0 && b < 0) return
      teken(beelden[a < 0 ? b : a]!, 1)
      if (a >= 0 && b > a) teken(beelden[b]!, (x - a) / (b - a))
    }
    const vraag = () => { if (!frame) frame = requestAnimationFrame(zet) }
    const maat = () => {
      const d = Math.min(devicePixelRatio || 1, 1.5)
      c.width = Math.round(c.clientWidth * d)
      c.height = Math.round(c.clientHeight * d)
      // precies de schermbreedte zonder schuifbalk, voor --kolom en de Schakelaar
      html.style.setProperty("--vw", `${html.clientWidth}px`)
      vraag()
    }
    const laad = (i: number) => new Promise<void>((klaar) => {
      const b = new Image()
      b.onload = () => { beelden[i] = b; vraag(); klaar() }
      b.onerror = () => klaar()
      b.src = naam(map, i)
    })
    const laadAlles = async () => {
      if (laden || stil()) return
      laden = true
      await laad(0)
      // eerst grof, dan de beelden ertussen
      const rij: number[] = []
      for (const s of [8, 4, 2, 1]) for (let i = s; i < n; i += s) if (!rij.includes(i)) rij.push(i)
      if (!rij.includes(n - 1)) rij.unshift(n - 1)
      await Promise.all(Array.from({ length: 5 }, async () => { while (rij.length && !weg) await laad(rij.shift()!) }))
    }
    const wissel = () => { vraag(); void laadAlles() }

    maat()
    void laadAlles()
    const kijk = new MutationObserver(wissel) // Weergave → minder beweging
    kijk.observe(html, { attributes: true, attributeFilter: ["class"] })
    minder.addEventListener("change", wissel)
    addEventListener("scroll", vraag, { passive: true })
    addEventListener("resize", maat)
    return () => {
      weg = true
      cancelAnimationFrame(frame)
      kijk.disconnect()
      html.classList.remove("dock-later")
      minder.removeEventListener("change", wissel)
      removeEventListener("scroll", vraag)
      removeEventListener("resize", maat)
    }
  }, [])

  return (
    <div className="ls-hero sz-hero">
      <section ref={ref} className="sz of" aria-labelledby="ls-titel" data-fase="begin">
        <div className="sz-plak">
          <picture>
            <source media="(max-width: 767px)" srcSet={naam("t", 0)} />
            <img className="of-beeld" src={naam("d", 0)} alt="" fetchPriority="high" />
          </picture>
          <canvas ref={doek} className="of-beeld" aria-hidden />
          {/* alleen bij minder beweging */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="of-beeld of-tuin" src="/opening/tuin.jpg" alt="" loading="lazy" />
          <p className="sr-only"><T t={{ nl: "Een tekening van een tuin met vijver wordt een wit model en daarna een echte tuin.", en: "A drawing of a garden with a pond becomes a white model and then a real garden." }} /></p>
          <div className="of-waas" aria-hidden />
          <div className="sz-over">{over}</div>
        </div>
      </section>
    </div>
  )
}
