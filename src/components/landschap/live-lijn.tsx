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

/** Eén lijn zoals Clearpath hem tekent (hun hele pad gemeten op 18 dec 2026): platte lussen, nu
 *  links dan rechts, verbonden door één lange zwaai over de hele breedte, nergens een knik.
 *  - een reeks van één of twee lussen (een omloop van een plat, iets gekanteld ovaal dat zakt);
 *    elke lus heeft een eigen maat, platheid en kanteling uit `zaad`, dus geen twee dezelfde
 *    (Nick, 18 dec 2026: "steeds dezelfde krullen, dat ziet generiek uit");
 *  - daarna één zwaai naar de andere kant als kubische Hermite-boog: begint en eindigt precies met
 *    de richting en vaart van de lus ervoor en erna, dus geen naad en geen gewiebel;
 *  - `tweede` tekent dezelfde gang met een iets andere hand (maat, kanteling): de twee lijnen lopen
 *    uit elkaar en komen weer samen, nooit een verschoven kopie (Nick, 17 dec 2026). */
function zwierlijn(x0: number, breed: number, h: number, zaad: number, tweede: boolean): Punt[] {
  const rnd = (i: number, k: number) => { const v = Math.sin(i * 12.9898 + k * 4.1414 + zaad * 78.233) * 43758.5453; return v - Math.floor(v) }
  const b0 = Math.max(24, Math.min(120, breed * 0.18)), mee = tweede ? 1.07 : 1, dA = tweede ? 0.05 : 0, STAP = 0.03
  const rand = Math.max(0, 0.5 - (1.45 * b0) / breed - 0.02) // de lussen blijven binnen de strook
  type Lus = { b: number; k: number; a: number; p: number }
  const lus = (i: number): Lus => ({ b: b0 * (0.55 + 0.9 * rnd(i, 2)), k: 0.15 + 0.3 * rnd(i, 3), a: (rnd(i, 4) - 0.5) * 0.7, p: 0.95 + 0.35 * rnd(i, 9) })
  let kant = rnd(0, 5) < 0.5 ? 1 : -1, mid = (rnd(0, 6) - 0.5) * rand * 2, Y = -b0 * 2, r = 0
  const punt = (L: Lus, T: number, Yb: number, cx: number): Punt => {
    const bb = L.b * mee, ex = kant * bb * Math.cos(T), ey = L.p * bb * (0.575 - 0.125 * Math.cos(T)) * Math.sin(T), a = L.a + dA
    return [cx + ex * Math.cos(a) - ey * Math.sin(a), Yb + ex * Math.sin(a) + ey * Math.cos(a)]
  }
  const uit: Punt[] = []
  for (;;) {
    const n = rnd(r, 1) < 0.45 ? 2 : 1, cx = x0 + breed / 2 + breed * mid
    for (let q = 0; q < n; q++) {
      const A = lus(r * 3 + q), Z = q < n - 1 ? lus(r * 3 + q + 1) : A
      let zak = 0
      for (let T = 0; T < 2 * Math.PI - 1e-9; T += STAP) {
        const f = T / (2 * Math.PI), w = f < 0.8 ? 0 : (f - 0.8) / 0.2, m = w * w * (3 - 2 * w)
        const L = { b: A.b + (Z.b - A.b) * m, k: A.k + (Z.k - A.k) * m, a: A.a + (Z.a - A.a) * m, p: A.p + (Z.p - A.p) * m }
        uit.push(punt(L, T, Y + zak, cx)); zak += L.k * 0.5 * L.b * STAP
      }
      Y += zak
    }
    if (Y - b0 * 2 > h + 80) return uit
    // de zwaai naar de andere kant
    const P0 = punt(lus(r * 3 + n - 1), 0, Y, cx), Pv = uit[uit.length - 1]
    r++; kant = -kant
    mid = Math.max(-rand, Math.min(rand, mid + kant * (0.2 + 0.25 * rnd(r, 6))))
    const B = lus(r * 3), cx2 = x0 + breed / 2 + breed * mid, val = b0 * (3.2 + 1.6 * rnd(r, 8))
    const Yb = P0[1] + val - punt(B, 0, 0, cx2)[1], P1 = punt(B, 0, Yb, cx2), P1n = punt(B, STAP, Yb, cx2)
    const s = (2 * Math.PI * 0.9) / STAP, V0 = [(P0[0] - Pv[0]) * s, (P0[1] - Pv[1]) * s], V1 = [(P1n[0] - P1[0]) * s, (P1n[1] - P1[1]) * s]
    const N = Math.round((2 * Math.PI) / STAP)
    for (let i = 1; i < N; i++) {
      const f = i / N, h00 = 2 * f ** 3 - 3 * f ** 2 + 1, h10 = f ** 3 - 2 * f ** 2 + f, h01 = -2 * f ** 3 + 3 * f ** 2, h11 = f ** 3 - f ** 2
      uit.push([h00 * P0[0] + h10 * V0[0] + h01 * P1[0] + h11 * V1[0], h00 * P0[1] + h10 * V0[1] + h01 * P1[1] + h11 * V1[1]])
    }
    Y = Yb
  }
}

/** De lange lijn: twee apart getekende paden in de strook x0…x0+breed, `h` hoog. `zaad` maakt elke
 *  sectie anders. */
export function langeLijn(x0: number, breed: number, h: number, n: number, zaad = 0): [Punt[], Punt[]] {
  void n
  return [zwierlijn(x0, breed, h, zaad, false), zwierlijn(x0, breed, h, zaad, true)]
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
