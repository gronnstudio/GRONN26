"use client"

import { useEffect, useRef, type RefObject } from "react"
import "./live-lijn.css"

// De oranje lijn na de schakelaar, zoals Clearpath hem tekent (gemeten 17 dec 2026): losse
// svg's in de pagina zelf, niet vast in beeld. De vorm wordt één keer berekend (en opnieuw
// bij een andere maat), nooit per frame; de scroll bepaalt alleen hoe ver hij getekend is.
// Hij verdwijnt achter "Wat verandert er" en doet niets bij de werkwijze (Nick, 17 dec 2026).

export type Punt = [number, number]

/** Vloeiende bogen door de punten (Catmull-Rom als kubische Béziers). */
export function vloeiend(p: Punt[]): string {
  let d = `M${p[0][0].toFixed(1)} ${p[0][1].toFixed(1)}`
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i - 1] ?? p[i], b = p[i], c = p[i + 1], e = p[i + 2] ?? c
    const f = (n: number) => n.toFixed(1)
    d += ` C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)} ${f(c[1] - (e[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}`
  }
  return d
}

/** Tekent het pad in `svg` tot de hoogte die `doel` teruggeeft (in svg-coördinaten). */
export function useLiveLijn(svgRef: RefObject<SVGSVGElement | null>, bouw: (svg: SVGSVGElement) => Punt[] | null, doel: (svg: SVGSVGElement) => number) {
  const bouwRef = useRef(bouw), doelRef = useRef(doel)
  useEffect(() => { bouwRef.current = bouw; doelRef.current = doel })
  useEffect(() => {
    const svg = svgRef.current, pad = svg?.querySelector("path")
    if (!svg || !pad) return
    const STAP = 6
    let lengte = 0, ys = new Float32Array(0), frame = 0
    const stil = () => matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("stil")
    const zet = () => {
      frame = 0
      if (!lengte) return
      if (stil()) { pad.style.strokeDashoffset = "0"; return }
      const y = doelRef.current(svg)
      // ys loopt op (hoogste punt tot nu toe): het eerste monster voorbij het doel
      let lo = 0, hi = ys.length
      while (lo < hi) { const m = (lo + hi) >> 1; if (ys[m] > y) hi = m; else lo = m + 1 }
      pad.style.strokeDashoffset = String(lengte - Math.min(lengte, lo * STAP))
    }
    const maak = () => {
      const p = bouwRef.current(svg)
      if (!p) return
      const r = svg.getBoundingClientRect()
      svg.setAttribute("viewBox", `0 0 ${r.width.toFixed(1)} ${r.height.toFixed(1)}`)
      pad.setAttribute("d", vloeiend(p))
      lengte = pad.getTotalLength()
      const n = Math.ceil(lengte / STAP) + 1
      ys = new Float32Array(n)
      let hoogste = -Infinity
      for (let i = 0; i < n; i++) { hoogste = Math.max(hoogste, pad.getPointAtLength(Math.min(lengte, i * STAP)).y); ys[i] = hoogste }
      pad.style.strokeDasharray = `${lengte} ${lengte + 20}`
      zet()
    }
    const vraag = () => { if (!frame) frame = requestAnimationFrame(zet) }
    let wacht = 0
    const opnieuw = () => { cancelAnimationFrame(wacht); wacht = requestAnimationFrame(maak) }
    const ro = new ResizeObserver(opnieuw)
    ro.observe(svg); ro.observe(document.body)
    document.fonts?.ready.then(opnieuw)
    addEventListener("scroll", vraag, { passive: true })
    return () => { cancelAnimationFrame(frame); cancelAnimationFrame(wacht); ro.disconnect(); removeEventListener("scroll", vraag) }
  }, [svgRef])
}

const kader = (el: Element, svg: SVGSVGElement) => {
  const r = el.getBoundingClientRect(), s = svg.getBoundingClientRect()
  return { l: r.left - s.left, r: r.right - s.left, t: r.top - s.top, b: r.bottom - s.top, cy: r.top - s.top + r.height / 2 }
}

/** Het laatste stuk, alleen op de voorpagina: van de rand naar de knoppen Kennismaken en WhatsApp. */
export function VoetLijn() {
  const svg = useRef<SVGSVGElement>(null)
  useLiveLijn(svg, (s) => {
    const sectie = s.parentElement
    const kop = sectie?.querySelector("h2"), knoppen = sectie?.querySelectorAll(".ls-knop")
    if (!kop || !knoppen?.length) return null
    const w = s.getBoundingClientRect().width
    const h = kader(kop, s), laatste = kader(knoppen[knoppen.length - 1], s)
    const x = Math.min(w - 14, Math.max(h.r + 64, laatste.r + 72))
    return [[w + 40, -10], [x + 30, h.t], [x, h.b], [(x + laatste.r) / 2 + 10, laatste.cy + 28], [laatste.r + 16, laatste.cy]]
  }, (s) => (innerHeight - s.getBoundingClientRect().top) * 1.6)
  return <svg ref={svg} className="live-lijn" aria-hidden fill="none"><path /></svg>
}
