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

/** Eén lijn als ÉÉN formule (een trochoïde met wisselende vaart), dus nergens een naad of knik:
 *  x = midden + zwaai + b·cos t, y = ∫vaart − b·sin t. Elke omloop krijgt een eigen maat en vaart
 *  (uit `zaad`): een ruime of kleine lus, of alleen een golf zonder lus, zodat geen twee bochten
 *  hetzelfde zijn (Nick, 18 dec 2026: "steeds dezelfde krullen, dat ziet generiek uit"). De overgang
 *  tussen twee omlopen valt op de wijde zwaai, nooit op de lus zelf: zo ontstaat er geen punt. */
function trochoide(midden: number, breed: number, b0: number, h: number, zaad: number, fase: number, mee: number): Punt[] {
  const rnd = (i: number, k: number) => { const v = Math.sin(i * 12.9898 + k * 4.1414 + zaad * 78.233) * 43758.5453; return v - Math.floor(v) }
  const omloop = (i: number) => {
    const lus = i % 3 === 1 ? rnd(i, 1) < 0.35 : rnd(i, 1) < 0.8 // af en toe een golf zonder lus
    return { b: b0 * (0.55 + 0.9 * rnd(i, 2)), c: lus ? 0.12 + 0.3 * rnd(i, 3) : 2.3 + 0.8 * rnd(i, 3) }
  }
  const glad = (u: number) => { // per omloop een eigen waarde; de overgang naar de volgende valt op de wijde zwaai
    const i = Math.floor(u), f = u - i, a = omloop(i), z = omloop(i + 1)
    const w = f < 0.75 ? 0 : (f - 0.75) / 0.25, m = w * w * (3 - 2 * w)
    return { b: (a.b + (z.b - a.b) * m) * mee, c: a.c + (z.c - a.c) * m }
  }
  const zwaai = (t: number) => breed * 0.2 * Math.sin(t * 0.17 + 0.8 + zaad)
  const STAP = 0.03, uit: Punt[] = []
  let t = Math.PI + fase, y = -b0 * 2.5
  while (y - b0 * 2 < h + 80) {
    const { b, c } = glad((t - Math.PI) / (2 * Math.PI))
    uit.push([midden + zwaai(t) + b * Math.cos(t), y - b * Math.sin(t)])
    y += b * (c + 0.5 * (1 - Math.cos(t))) * STAP; t += STAP
  }
  return uit
}

/** De lange lijn zoals Clearpath: twee APART getekende paden (Nick, 17 dec 2026), elk vloeiend,
 *  met een iets andere lusmaat en fase, zodat ze uit elkaar lopen en weer samenkomen. `zaad` maakt
 *  elke sectie anders. */
export function langeLijn(x0: number, breed: number, h: number, n: number, zaad = 0): [Punt[], Punt[]] {
  const b = Math.max(26, Math.min(100, breed * 0.36)), midden = x0 + breed / 2
  void n
  return [trochoide(midden, breed, b, h, zaad, 0, 1), trochoide(midden + 5, breed, b, h, zaad, 0.06, 1.05)]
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
// andere secties maar wel lijnen", zoals Clearpath). Dezelfde formule als de oranje lijn (Nick vond
// losse handgezette punten slordig), groot en heel licht: twee los getekende lijnen, één ruime lus.
const SPEL_D = langeLijn(380, 520, 800, 1, 5.1).map(vloeiend)

export function LijnSpel({ spiegel = false }: { spiegel?: boolean }) {
  return (
    <svg className="lijn-spel" viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice" aria-hidden fill="none" data-spiegel={spiegel || undefined}>
      {SPEL_D.map((d) => <path key={d} d={d} />)}
    </svg>
  )
}
