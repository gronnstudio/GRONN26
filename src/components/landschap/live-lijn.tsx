"use client"

import { useEffect, useRef, type RefObject } from "react"
import "./live-lijn.css"

// De oranje lijn na de schakelaar, zoals Clearpath hem bouwt (broncode gemeten 17 dec 2026):
// - de lijn hoort bij één sectie: de svg ligt in die sectie, schuift gewoon mee met de pagina en
//   de sectie knipt alles buiten zichzelf weg. Geen lijn die van sectie naar sectie doorloopt;
// - twee apart getekende paden die los naast elkaar lopen (geen verschoven kopie);
// - hij tekent gelijkmatig langs de LENGTE met de scroll, dus ook een lus tekent zich rustig rond.
// De vorm wordt één keer berekend (en opnieuw bij een andere maat), nooit per frame.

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

/** Eén ruime lus: een gerekte cycloïde. De lijn komt recht van boven binnen op x, slaat één lus
 *  naar `kant` (1 = rechts, −1 = links, 2b breed) en loopt recht naar beneden verder. Eén formule,
 *  dus geen knik. Begint op (x, cy − lusHoogte(b)), eindigt op (x, cy + lusHoogte(b)). */
export function lus(x: number, cy: number, b: number, kant: 1 | -1): Punt[] {
  const a = b * 0.22, uit: Punt[] = []
  for (let i = 0; i <= 24; i++) {
    const t = -Math.PI + (i / 24) * Math.PI * 2
    uit.push([x + kant * b * (1 + Math.cos(t)), cy + a * t - b * Math.sin(t)])
  }
  return uit
}
export const lusHoogte = (b: number) => b * 0.22 * Math.PI

/** Een lange lijn met `n` ruime lussen door de strook [x0, x0 + breed], van boven tot onder de
 *  sectie (hoogte h). `j` verschuift de tweede lijn een paar pixels, zodat ze los naast elkaar lopen. */
export function langeLijn(x0: number, breed: number, h: number, n: number, j = 0): Punt[] {
  const midden = x0 + breed / 2, b = Math.max(30, Math.min(120, breed * 0.4)) + j * 0.6, lh = lusHoogte(b)
  const pt: Punt[] = [[midden + j, -60]]
  for (let i = 0; i < n; i++) {
    const kant = i % 2 ? 1 : -1, cy = h * ((i + 0.5) / n) + j
    const x = midden + j * 0.5 - kant * b // de lus ligt rond het midden van de strook
    // recht boven de ingang en recht onder de uitgang: zo loopt de lus zonder knik in de lijn over
    pt.push([x, cy - lh - Math.min(220, h / n / 4)], ...lus(x, cy, b, kant), [x, cy + lh + Math.min(220, h / n / 4)])
  }
  pt.push([midden + j, h + 60])
  return pt
}

/** Tekent de paden in `svg` (één puntenreeks per pad) tot het deel (0–1 van de lengte) dat `deel` teruggeeft. */
export function useLiveLijn(svgRef: RefObject<SVGSVGElement | null>, bouw: (svg: SVGSVGElement) => Punt[][] | null, deel: (svg: SVGSVGElement) => number) {
  const bouwRef = useRef(bouw), deelRef = useRef(deel)
  useEffect(() => { bouwRef.current = bouw; deelRef.current = deel })
  useEffect(() => {
    const svg = svgRef.current
    const paden = svg ? [...svg.querySelectorAll("path")] : []
    if (!svg || !paden.length) return
    let lengtes: number[] = [], frame = 0
    const stil = () => matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("stil")
    const zet = () => {
      frame = 0
      if (!lengtes.length) return
      const f = stil() ? 1 : Math.min(1, Math.max(0, deelRef.current(svg)))
      paden.forEach((pad, i) => { pad.style.strokeDashoffset = String(lengtes[i] * (1 - f)) })
    }
    const maak = () => {
      const p = bouwRef.current(svg)
      if (!p) return
      const r = svg.getBoundingClientRect()
      svg.setAttribute("viewBox", `0 0 ${r.width.toFixed(1)} ${r.height.toFixed(1)}`)
      paden.forEach((pad, i) => pad.setAttribute("d", vloeiend(p[i] ?? p[0])))
      lengtes = paden.map((pad) => pad.getTotalLength())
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
