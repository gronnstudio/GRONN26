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
// Op de tuin staat de film even stil met de tekst; het water stroomt dan door, ook zonder
// scrollen (Nick, 22 dec 2026: "de waterval beweegt alleen niet"). Daarna vliegt de camera de
// vijver in. Het laatste beeld (onder water) is ook het beginbeeld van de Schakelaar.
const BREED = { map: "d", n: 43, duik: 62 }
const TELEFOON = { map: "t", n: 32, duik: 30 }
const naam = (map: string, i: number) => `/opening/${map}${String(i + 1).padStart(2, "0")}.webp`
// delen van de scrollweg: tot hier de tekening naar de tuin, tot hier rust, dan de duik
const TUIN = 0.55
const RUST = 0.64
// het water: 30 beelden in een raster van 5 bij 6; plek in het tuinbeeld van 1920 bij 1088
const WATER = { x: 856, y: 430, b: 528, h: 332, n: 30, perRij: 5, tempo: 1000 / 20 }
// de telefoonbeelden zijn een uitsnede van het tuinbeeld, vanaf x 648 en 720 breed
const UITSNEDE = { d: { x: 0, b: 1920 }, t: { x: 648, b: 720 } }

export function Openingsfilm({ over }: { over: ReactNode }) {
  const ref = useRef<HTMLElement>(null)
  const doek = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const el = ref.current, c = doek.current, pen = c?.getContext("2d")
    if (!el || !c || !pen) return
    const html = document.documentElement
    const minder = matchMedia("(prefers-reduced-motion: reduce)")
    const stil = () => html.classList.contains("stil") || minder.matches
    const { map, n: tuin, duik } = innerWidth < 768 ? TELEFOON : BREED
    const n = tuin + duik
    const beelden: (HTMLImageElement | undefined)[] = Array(n)
    let frame = 0, weg = false, laden = false, duikGevraagd = false, water: HTMLImageElement | undefined, klok = 0

    const teken = (b: HTMLImageElement, dekking: number) => {
      const s = Math.max(c.width / b.naturalWidth, c.height / b.naturalHeight)
      const w = b.naturalWidth * s, h = b.naturalHeight * s
      pen.globalAlpha = dekking
      pen.drawImage(b, (c.width - w) * 0.54, (c.height - h) / 2, w, h)
    }
    const stroom = (dekking: number) => {
      if (!water) return
      const { x, b } = UITSNEDE[map as "d" | "t"]
      const s = Math.max(c.width / b, c.height / 1088)
      const i = Math.floor(performance.now() / WATER.tempo) % WATER.n
      const cb = water.naturalWidth / WATER.perRij, ch = water.naturalHeight / (WATER.n / WATER.perRij)
      pen.globalAlpha = dekking
      pen.drawImage(water, (i % WATER.perRij) * cb, Math.floor(i / WATER.perRij) * ch, cb, ch,
        (c.width - b * s) * 0.54 + (WATER.x - x) * s, (c.height - 1088 * s) / 2 + WATER.y * s, WATER.b * s, WATER.h * s)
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
      const p = stil() ? RUST : Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight * 1.8 * traag)))
      const o = Math.min(1, p / TUIN), d = Math.max(0, (p - RUST) / (1 - RUST))
      const eind = o >= 0.96 && d < 0.05
      el.dataset.fase = o < 0.07 ? "begin" : eind ? "eind" : "midden"
      el.toggleAttribute("data-slot", eind && !stil())
      html.classList.toggle("dock-later", r.bottom > innerHeight * 0.6)
      if (r.bottom < 0 || stil()) return
      if (p > 0.2) void laadDuik()
      const x = o * (tuin - 1) + d * duik, a = buur(Math.floor(x), -1), b = buur(Math.ceil(x), 1)
      if (a < 0 && b < 0) return
      teken(beelden[a < 0 ? b : a]!, 1)
      if (a >= 0 && b > a) teken(beelden[b]!, (x - a) / (b - a))
      // alleen rond het tuinbeeld zelf, want daar staat de camera stil
      const nat = Math.max(0, 1 - Math.abs(x - (tuin - 1)))
      if (nat > 0) {
        stroom(nat)
        clearTimeout(klok)
        klok = window.setTimeout(vraag, WATER.tempo)
      }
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
      b.src = i < tuin ? naam(map, i) : naam(`${map}v`, i - tuin)
    })
    const laadRij = (rij: number[]) => Promise.all(Array.from({ length: 5 }, async () => { while (rij.length && !weg) await laad(rij.shift()!) }))
    // eerst grof, dan de beelden ertussen
    const grofNaarFijn = (van: number, tot: number) => {
      const rij = [tot - 1]
      for (const s of [8, 4, 2, 1]) for (let i = van; i < tot; i += s) if (!rij.includes(i)) rij.push(i)
      return rij
    }
    const laadDuik = async () => {
      if (duikGevraagd) return
      duikGevraagd = true
      await laadRij(grofNaarFijn(tuin, n))
    }
    const laadAlles = async () => {
      if (laden || stil()) return
      laden = true
      await laad(0)
      await laadRij(grofNaarFijn(1, tuin))
      const w = new Image()
      w.onload = () => { water = w; vraag() }
      w.src = `/opening/water-${map}.webp`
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
      clearTimeout(klok)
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
          <p className="sr-only"><T t={{ nl: "Een tekening van een tuin met vijver wordt een wit model en daarna een echte tuin; dan ga je de vijver in.", en: "A drawing of a garden with a pond becomes a white model and then a real garden; then you go into the pond." }} /></p>
          <div className="of-waas" aria-hidden />
          <div className="sz-over">{over}</div>
        </div>
      </section>
    </div>
  )
}
