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
    const svg = svgRef.current
    // één of twee paden: het tweede loopt er op een paar pixels naast, zoals bij Clearpath
    const paden = svg ? [...svg.querySelectorAll("path")] : []
    if (!svg || !paden.length) return
    const STAP = 6
    let lengtes: number[] = [], ys = new Float32Array(0), frame = 0
    const stil = () => matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("stil")
    const zet = () => {
      frame = 0
      if (!lengtes.length) return
      const y = stil() ? Infinity : doelRef.current(svg)
      // ys loopt op (hoogste punt tot nu toe): het eerste monster voorbij het doel
      let lo = 0, hi = ys.length
      while (lo < hi) { const m = (lo + hi) >> 1; if (ys[m] > y) hi = m; else lo = m + 1 }
      const deel = Math.min(1, (lo * STAP) / lengtes[0])
      paden.forEach((pad, i) => { pad.style.strokeDashoffset = String(lengtes[i] * (1 - deel)) })
    }
    const maak = () => {
      const p = bouwRef.current(svg)
      if (!p) return
      const r = svg.getBoundingClientRect()
      svg.setAttribute("viewBox", `0 0 ${r.width.toFixed(1)} ${r.height.toFixed(1)}`)
      paden.forEach((pad, i) => pad.setAttribute("d", vloeiend(i ? p.map(([x, y]) => [x - 9 * i, y + 5 * i] as Punt) : p)))
      lengtes = paden.map((pad) => pad.getTotalLength())
      const eerste = paden[0], n = Math.ceil(lengtes[0] / STAP) + 1
      ys = new Float32Array(n)
      let hoogste = -Infinity
      for (let i = 0; i < n; i++) { hoogste = Math.max(hoogste, eerste.getPointAtLength(Math.min(lengtes[0], i * STAP)).y); ys[i] = hoogste }
      paden.forEach((pad, i) => { pad.style.strokeDasharray = `${lengtes[i]} ${lengtes[i] + 20}` })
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

/** Waar de lijn van de ene sectie naar de volgende overgaat (in schermcoördinaten): vanaf 1024
 *  in de lege kolom tussen tekst en cijfer van de werkwijze, daaronder in de rechtermarge. */
export function overgangX(): number {
  const k = document.querySelector(".wz-kader")?.getBoundingClientRect()
  const vw = document.documentElement.clientWidth
  if (!k) return vw * 0.6
  return vw >= 1024 ? k.left + k.width * 0.6 : k.right + (vw - k.right) / 2 + 4
}

/** Een losse krul (zoals Clearpath): de lijn draait één keer rond (cx, cy) en gaat dan verder. */
export function krul(cx: number, cy: number, r: number, links = false): Punt[] {
  // acht punten op een iets ovale cirkel, zodat de lus rond blijft en niet hoekig wordt
  const d = links ? -1 : 1
  return Array.from({ length: 9 }, (_, i) => {
    const a = (i / 8) * Math.PI * 2 * 1.05
    return [cx + Math.cos(a) * r * 1.08 * d, cy + Math.sin(a) * r * 0.92] as Punt
  })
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
    const sr = s.getBoundingClientRect(), w = sr.width
    const h = kader(kop, s), laatste = kader(knoppen[knoppen.length - 1], s)
    // komt bovenin binnen waar de werkwijze hem loslaat, buigt om de kop heen naar de knoppen
    const x0 = overgangX() - sr.left
    const x = Math.min(w - 12, Math.max(h.r + 64, laatste.r + 72))
    return [[x0, -40], [(x0 + x) / 2 + 20, h.t * 0.5], [x, h.t + 10], [x - 6, h.b], [(x + laatste.r) / 2 + 10, laatste.cy + 28], [laatste.r + 16, laatste.cy]]
  }, (s) => (innerHeight - s.getBoundingClientRect().top) * 1.6)
  return <svg ref={svg} className="live-lijn" aria-hidden fill="none"><path /><path /></svg>
}

// Stilstaand lijnenspel achter de secties (Nick, 17 dec 2026: "subtiel lijnen spel statisch op
// andere secties maar wel lijnen", zoals Clearpath): twee heel lichte grijze lijnen met grote lussen.
const SPEL: Punt[] = [[-60, 520], [120, 610], [300, 330], [470, 110], [620, 170], [640, 420], [520, 640], [470, 520], [620, 330], [880, 300], [1020, 430], [960, 560], [860, 500], [960, 410], [1150, 460], [1270, 300]]
const SPEL_D = [vloeiend(SPEL), vloeiend(SPEL.map(([x, y]) => [x + 16, y + 24] as Punt))]

export function LijnSpel({ spiegel = false }: { spiegel?: boolean }) {
  return (
    <svg className="lijn-spel" viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice" aria-hidden fill="none" data-spiegel={spiegel || undefined}>
      {SPEL_D.map((d) => <path key={d} d={d} />)}
    </svg>
  )
}
