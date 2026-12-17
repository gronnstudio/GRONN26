"use client"

import { useEffect, useRef, useState, type CSSProperties, type RefObject } from "react"
import Link from "next/link"
import Image from "next/image"
import { T } from "@/components/taal"
import { Pijl } from "@/components/pijl"
import { WERK } from "@/components/werk/projecten"
import type { L } from "@/lib/i18n"
import { Beeld } from "./beeld"
import { CirkelLink } from "./cirkel-link"
import type { Beeld as BeeldData } from "./beelden"
import "./voorpagina-proef.css"

// Sectie 3 en 4 opnieuw, gedurfder (Nick, 16 dec 2026: "te saai en zoals we het al
// eigenlijk hadden"). Twee varianten per sectie, met zijn favorieten uit
// framer-referenties: Firma (horizontaal door grote beelden), Understory (een grote
// regel met losse foto's), Spector (grijs en zwart) en Quadro (grote bewegende
// woorden). Tijdelijk te wisselen met ?s3=a|b en ?s4=a|b; na zijn keuze gaat de
// andere variant weg.

/** Zet --p (0..1) op het element terwijl het voorbijscrollt. Bij `plak` loopt p over
 *  de extra hoogte van een sectie met een sticky binnenkant; bij `door` over de hele
 *  doortocht door het scherm. Met `baan` wordt de sectie zo hoog als de baan breed is. */
export function useVoortgang(ref: RefObject<HTMLElement | null>, soort: "plak" | "door", baan?: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current
    if (!el) return
    let frame = 0
    let afstand = 0
    const maat = () => {
      const b = baan?.current
      if (!b) return
      afstand = Math.max(0, b.scrollWidth - (b.parentElement?.clientWidth ?? innerWidth))
      el.style.setProperty("--afstand", `${afstand}px`)
      el.style.height = `calc(100svh + ${afstand}px)`
    }
    const zet = () => {
      frame = 0
      const r = el.getBoundingClientRect()
      const weg = soort === "plak" ? (baan ? afstand : r.height - innerHeight) : r.height + innerHeight
      const p = weg > 0 ? (soort === "plak" ? -r.top / weg : (innerHeight - r.top) / weg) : 0
      el.style.setProperty("--p", Math.min(1, Math.max(0, p)).toFixed(4))
    }
    const vraag = () => { if (!frame) frame = requestAnimationFrame(zet) }
    const opnieuw = () => { maat(); vraag() }
    maat()
    zet()
    addEventListener("scroll", vraag, { passive: true })
    addEventListener("resize", opnieuw)
    return () => {
      cancelAnimationFrame(frame)
      removeEventListener("scroll", vraag)
      removeEventListener("resize", opnieuw)
    }
  }, [ref, soort, baan])
}

const KOP: [L, L] = [{ nl: "Van eerste idee", en: "From first idea" }, { nl: "naar buiten.", en: "to outside." }]
const projecten = () => [...WERK].reverse().slice(0, 5)

/* ── Sectie 3 · Werk als carousel (Nick koos optie D, 17 dec 2026) ─────────────
   Eén project groot, het volgende piept aan de rand. Bladeren met de knoppen of
   vegen; gewone horizontale scroll met snap, de pagina zelf schuift nooit zijwaarts.
   Een dunne lijn onderaan toont waar je bent, zonder nummers. */
export function WerkUitgelicht() {
  // Werk (Nick koos C, 17 dec 2026): het nieuwste project groot, twee klein ernaast,
  // daaronder Al het werk. Geen knoppen, geen schuiven.
  const [groot, ...klein] = projecten().slice(0, 3)
  const kaart = (p: typeof groot, g: boolean) => (
    <li key={p.href} className={g ? "wu-kaart wu-groot" : "wu-kaart"}>
      <Link href={p.href} className="wu-link" transitionTypes={["schuif"]}>
        <div className="wu-beeld">
          <Beeld beeld={{ ...p.foto, soort: "project", brandpunt: p.brandpunt }} sizes={g ? "(min-width: 1024px) 840px, 100vw" : "(min-width: 1024px) 400px, 100vw"} className="wu-foto" decoratief />
        </div>
        <span className="wu-tekst"><span className="wu-titel"><T t={p.titel} /></span> <span className="wu-plaats">· {p.plaats}</span></span>
      </Link>
    </li>
  )
  return (
    <section className="wu ls-raster ls-sectie" aria-labelledby="wu-kop">
      <p className="ls-label"><T t={{ nl: "Werk", en: "Work" }} /></p>
      <h2 id="wu-kop" className="wu-kop"><T t={KOP[0]} /> <T t={KOP[1]} /></h2>
      <ul className="wu-raster">
        {groot ? kaart(groot, true) : null}
        {klein.map((p) => kaart(p, false))}
      </ul>
      <Link href="/werk" className="ca-link wu-alles" transitionTypes={["schuif"]}><T t={{ nl: "Al het werk", en: "All work" }} /> <Pijl richting="e" /></Link>
    </section>
  )
}

export type Route = { href: string; naam: L; kort: L; zin: L; tags: L[]; beeld: BeeldData }

/** Het vijfde beeld na de seizoenen (Nick, 17 dec 2026, naar Clearpath): een zacht beeld
 *  met een grote kop links en een korte tekst met knop rechts. Hier beginnen de lijnen. */
/** Na de opening (Nick, 17 dec 2026, naar Clearpath): een schakelaar van "tegen de
 *  natuur" naar "met de natuur". Hij gaat aan als je verder scrolt of als je erop klikt;
 *  dan draaien de kleuren om (ook voor Wat verandert er, via data-om op de voorpagina). */
export function Schakelaar() {
  const ref = useRef<HTMLElement>(null)
  const knop = useRef<HTMLButtonElement>(null)
  const lijnen = useRef<SVGSVGElement>(null)
  const verder = useRef<SVGSVGElement>(null)
  const [aan, setAan] = useState(false)
  // De lijn gaat verder (Nick, 17 dec 2026: "lijn moet verder gaan"): als de schakelaar aan
  // is komt hij uit de bol, loopt door de kantlijn langs Wat verandert er en het werk, en
  // eindigt in de bovenste oranje lijn van Wat ik doe. Hij tekent zich met de scroll; de
  // punt volgt een vaste hoogte op het scherm. Alle punten komen live uit de pagina.
  useEffect(() => {
    const el = ref.current, svg = verder.current, k = knop.current
    if (!el || !svg || !k) return
    const paden = Array.from(svg.querySelectorAll("path"))
    let frame = 0
    const zet = () => {
      frame = 0
      const b = document.documentElement.clientWidth, h = innerHeight
      const r = el.getBoundingClientRect()
      const q = -r.top / Math.max(1, r.height - h)
      const wu = document.querySelector(".wu")?.getBoundingClientRect()
      const doel = document.querySelector(".dr-oranje-boven")?.getBoundingClientRect()
      if (q < 0.4 || !wu || !doel) { svg.toggleAttribute("data-weg", true); return }
      const kr = k.getBoundingClientRect()
      const kx = kr.left + kr.width / 2, ky = kr.top + kr.height / 2
      // tot waar de lijn getekend is: groeit uit de bol zolang de schakelaar vast staat, daarna op 3/4 van het scherm
      const punt = q < 1 ? ky + ((q - 0.4) / 0.6) * (h * 0.88 - ky) : h * 0.88
      svg.setAttribute("viewBox", `0 0 ${b} ${h}`)
      // De lijn loopt door de lege ruimte (Nick, 17 dec 2026: "niet organisch", "ben
      // creatiever", en geen gekrabbel over tekst): een lus naast de schakelaar, zacht
      // golvend langs de rand, een grote zwaai met lus in de lucht boven het werk, langs
      // de andere rand omlaag, en een krul die eindigt bij "Wat ik doe". Nooit door een
      // kaart of kop; alle punten komen live uit de pagina.
      type P = [number, number]
      const vak = (sel: string) => document.querySelector(sel)?.getBoundingClientRect()
      const wuKop = vak(".wu-kop"), label = vak(".dr-label") ?? doel
      const rand = Math.max(12, (b - Math.min(1280, b - 48)) / 4)
      const golf = (x: number, y0: number, y1: number, fase: number): P[] => {
        const n = Math.max(1, Math.round((y1 - y0) / (h * 0.45)))
        return Array.from({ length: n }, (_, i) => [x + Math.sin(i * 1.9 + fase) * rand * 0.45, y0 + ((i + 1) / (n + 1)) * (y1 - y0)] as P)
      }
      const lus = (cx: number, cy: number, r: number, van: number, mee: boolean): P[] =>
        Array.from({ length: 10 }, (_, i) => { const t = van + (mee ? 1 : -1) * (i / 8) * Math.PI * 2; return [cx + Math.cos(t) * r, cy + Math.sin(t) * r * 0.85] as P })
      const rechts = b - rand, links = rand
      const r1 = Math.min(90, b * 0.07)
      const gat1 = wu.top + Math.min(160, Math.max(60, ((wuKop?.top ?? wu.top + 200) - wu.top) * 0.45))
      const gat2 = label.top - 36
      let route: P[] = [[kx, ky], [kx + 30, ky + 34]] // onder het label door, boven de kop
      // rechts naast de schakelaar, boven de kop: van onder binnen, één keer rond, en verder
      // in dezelfde richting (geen knik)
      if (b >= 768) route = route.concat(lus(b - rand - r1 * 1.6, ky + 40 - r1 * 0.85, r1, Math.PI / 2, false).slice(0, 9)) // op de telefoon is er geen ruimte naast het label
      route.push([rechts, ky + h * 0.42])
      route = route.concat(golf(rechts, ky + h * 0.42, gat1 - h * 0.12, 0))
      // de grote zwaai in de lucht boven het werk, met één lus in het midden
      route.push([b * 0.72, gat1])
      route = route.concat(lus(b * 0.5, gat1 - r1 * 0.6, r1 * 0.8, Math.PI * 0.5, false))
      route.push([b * 0.26, gat1 + 6], [links, gat1 + h * 0.12])
      route = route.concat(golf(links, gat1 + h * 0.12, gat2 - h * 0.1, 1))
      // en dan door naar de werkwijze: hij verlaat het scherm links precies waar de lijn
      // van de werkwijze binnenkomt, zodat het één lijn blijft (Nick: "stopt ergens en komt
      // uit de middle of nowhere weer uit")
      // De rode draad (Nick, 17 dec 2026: "een oranje lijn door het verhaal, storytelling"):
      // door de werkwijze, waar hij de voortgangsstreep wordt, en dan naar de knop
      // Kennismaken in de voet. Daar eindigt het verhaal.
      const balk = vak(".wz-balk"), knop = vak(".ls-voet .ls-knop-actie")
      if (balk && knop) {
        route.push([links + rand * 0.3, gat2 - 10])
        route = route.concat(golf(links, gat2, balk.top - h * 0.3, 2))
        // raakt het begin van de voortgangsstreep en buigt eronderdoor verder omlaag
        route.push([links + rand * 0.2, balk.top - 40], [balk.left - 10, balk.top + 1], [balk.left + 24, balk.top + 26])
        // terug naar de kantlijn en zo van links de knop in, nooit door de kop van de voet
        const ky2 = knop.top + knop.height / 2
        route.push([balk.left + b * 0.12, balk.top + h * 0.22], [links, balk.top + h * 0.5])
        route = route.concat(golf(links, balk.top + h * 0.5, ky2 - 60, 3))
        route.push([links, ky2 - 18], [links + 16, ky2], [knop.left - 6, ky2])
      } else route.push([links + rand * 0.2, gat2 - 20], [label.left, label.top + label.height / 2])
      paden.forEach((pad, i) => {
        const pts: P[] = route.map(([x, y], j) => (i && j > 0 && j < route.length - 1 ? [x + 7 * Math.sin(j * 1.3), y + 9 * Math.cos(j * 0.9)] : [x, y]))
        let d = `M${pts[0][0]} ${pts[0][1]}`
        for (let j = 0; j < pts.length - 1; j++) {
          const p0 = pts[Math.max(0, j - 1)], p1 = pts[j], p2 = pts[j + 1], p3 = pts[Math.min(pts.length - 1, j + 2)]
          d += ` C${p1[0] + (p2[0] - p0[0]) / 6} ${p1[1] + (p2[1] - p0[1]) / 6} ${p2[0] - (p3[0] - p1[0]) / 6} ${p2[1] - (p3[1] - p1[1]) / 6} ${p2[0]} ${p2[1]}`
        }
        pad.setAttribute("d", d)
        // getekend tot het laatste stuk dat boven de punt ligt: een lus is pas klaar als je er voorbij bent
        const L = pad.getTotalLength(), N = 240
        let tot = 0
        for (let n = N; n >= 0; n--) { if (pad.getPointAtLength((L * n) / N).y <= punt) { tot = (L * n) / N; break } }
        pad.style.strokeDasharray = `${L} ${L}`
        pad.style.strokeDashoffset = `${L - tot}`
      })
      svg.toggleAttribute("data-weg", false)
    }
    const vraag = () => { if (!frame) frame = requestAnimationFrame(zet) }
    zet()
    addEventListener("scroll", vraag, { passive: true })
    addEventListener("resize", vraag)
    return () => { cancelAnimationFrame(frame); removeEventListener("scroll", vraag); removeEventListener("resize", vraag) }
  }, [])
  // Twee oranje lijnen die zich vanaf het vijfde beeld met de scroll tekenen en daarna
  // in hun eindpunt terugtrekken; dat eindpunt is een bol die precies in de schakelaar valt (Clearpath).
  useEffect(() => {
    const el = ref.current, svg = lijnen.current, k = knop.current
    if (!el || !svg || !k) return
    const sz = document.querySelector<HTMLElement>(".sz")
    let frame = 0
    const maak = () => {
      // clientWidth, niet innerWidth: met een schuifbalk (Windows) schaalde het viewBox en
      // stond de bol van de lijn naast de bol van de schakelaar (Nick, 17 dec 2026)
      const b = document.documentElement.clientWidth, h = innerHeight
      // het eindpunt volgt de bol van de schakelaar waar die nu op het scherm staat
      const kr = k.getBoundingClientRect()
      const ex = kr.left + 20, ey = kr.top + kr.height / 2
      svg.setAttribute("viewBox", `0 0 ${b} ${h}`)
      const d = (o: number) => `M${b * 0.98 + o} ${-h * 0.08} C${b * 0.5 + o} ${h * 0.02 + o} ${b * 0.22 - o} ${h * 0.5} ${b * 0.42} ${h * 0.86 + o} C${b * 0.56} ${h * 1.06} ${b * 0.7 + o} ${h * 0.62} ${ex} ${ey}`
      const paden = svg.querySelectorAll("path")
      paden[0]?.setAttribute("d", d(0)); paden[1]?.setAttribute("d", d(12))
      const c = svg.querySelector("circle")
      c?.setAttribute("cx", String(ex)); c?.setAttribute("cy", String(ey))
    }
    const zet = () => {
      frame = 0
      const r = el.getBoundingClientRect()
      // De lijn tekent zich mee met de scroll (Nick, 17 dec 2026: "bij clearpath tekent de
      // lijn"): 0 bij het begin van het vijfde beeld, 1 als de schakelaar bovenaan vast staat.
      let teken = 1
      if (sz) {
        const zr = sz.getBoundingClientRect()
        const begin = (zr.height - innerHeight) * 0.8 // daar begint de vijfde stap
        const af = -zr.top - begin
        teken = Math.min(1, Math.max(0, af / Math.max(1, r.top - zr.top - begin)))
      }
      // daarna trekt de staart in de bol terug, tot de schakelaar aangaat (40 % van zijn scroll)
      const q = -r.top / Math.max(1, r.height - innerHeight)
      const t = Math.min(1, Math.max(0, q / 0.4))
      svg.style.setProperty("--t", t.toFixed(4))
      svg.style.setProperty("--teken", teken.toFixed(4))
      svg.toggleAttribute("data-weg", teken <= 0 || t >= 0.999)
      maak()
    }
    const vraag = () => { if (!frame) frame = requestAnimationFrame(zet) }
    maak(); zet()
    addEventListener("scroll", vraag, { passive: true })
    addEventListener("resize", maak)
    return () => { cancelAnimationFrame(frame); removeEventListener("scroll", vraag); removeEventListener("resize", maak) }
  }, [])
  useEffect(() => {
    const el = ref.current
    if (!el) return
    let vorige = false, frame = 0
    const zet = () => {
      frame = 0
      const r = el.getBoundingClientRect()
      const q = -r.top / Math.max(1, r.height - innerHeight)
      const voorbij = q > 0.4
      // alleen bij het passeren van het punt: een klik daartussen blijft staan
      if (voorbij !== vorige) { vorige = voorbij; setAan(voorbij) }
    }
    const vraag = () => { if (!frame) frame = requestAnimationFrame(zet) }
    zet()
    addEventListener("scroll", vraag, { passive: true })
    return () => { cancelAnimationFrame(frame); removeEventListener("scroll", vraag) }
  }, [])
  useEffect(() => {
    ref.current?.closest(".ls-thuis")?.toggleAttribute("data-om", aan)
  }, [aan])
  return (
    <section ref={ref} className="sk" aria-labelledby="sk-kop" data-aan={aan || undefined}>
      <svg ref={lijnen} className="sk-lijnen" aria-hidden fill="none">
        <path pathLength={1} /><path pathLength={1} /><circle r="16" />
      </svg>
      <svg ref={verder} className="sk-verder" aria-hidden fill="none" data-weg>
        <path /><path />
      </svg>
      <div className="sk-plak ls-raster">
        <div className="sk-knop-rij">
          <span className="sk-zijde" data-nu={!aan || undefined}><T t={{ nl: "Tegen de natuur", en: "Against nature" }} /></span>
          <button ref={knop} type="button" role="switch" aria-checked={aan} className="sk-knop" onClick={() => setAan((a) => !a)}>
            <span className="sr-only"><T t={{ nl: "Met de natuur", en: "With nature" }} /></span>
            <span className="sk-bol" aria-hidden />
          </button>
          <span className="sk-zijde" data-nu={aan || undefined}><T t={{ nl: "Met de natuur", en: "With nature" }} /></span>
        </div>
        <div className="sk-zinnen">
          <div className="sk-zin" aria-hidden={aan}>
            <h2 id="sk-kop" className="sk-kop"><T t={{ nl: "Wat als een tuin geen gevecht tegen de natuur hoefde te zijn?", en: "What if a garden didn't have to be a fight against nature?" }} /></h2>
          </div>
          <div className="sk-zin" aria-hidden={!aan}>
            <p className="sk-kop"><T t={{ nl: "Werk mét de natuur, niet ertegenin.", en: "Work with nature, not against it." }} /></p>
            <p className="ls-body sk-onder ink-uit"><T t={{ nl: "Beplanting die past bij grond en zon, en een vijver die zichzelf in balans houdt.", en: "Planting that suits soil and sun, and a pond that keeps itself in balance." }} /></p>
          </div>
        </div>
      </div>
    </section>
  )
}

/** 4 · Wat ik doe (Nick koos 5A, 17 dec 2026): de sectie staat stil, per onderwerp één
 *  scrollstop; twee oranje lijnen schuiven om het actieve onderwerp en zijn foto staat
 *  groot ernaast. */
export function DienstenRegels({ routes }: { routes: Route[] }) {
  const ref = useRef<HTMLElement>(null)
  const lijst = useRef<HTMLUListElement>(null)
  const [actief, setActief] = useState(0)
  useEffect(() => {
    const el = ref.current, ul = lijst.current
    if (!el || !ul) return
    let frame = 0
    const zet = () => {
      frame = 0
      const r = el.getBoundingClientRect()
      const q = Math.min(0.999, Math.max(0, -r.top / Math.max(1, r.height - innerHeight)))
      const i = Math.floor(q * routes.length)
      setActief(i)
      const rij = ul.children[i] as HTMLElement | undefined
      if (rij) {
        ul.style.setProperty("--ly", `${rij.offsetTop}px`)
        ul.style.setProperty("--lh", `${rij.offsetHeight}px`)
      }
    }
    const vraag = () => { if (!frame) frame = requestAnimationFrame(zet) }
    zet()
    addEventListener("scroll", vraag, { passive: true })
    addEventListener("resize", vraag)
    return () => { cancelAnimationFrame(frame); removeEventListener("scroll", vraag); removeEventListener("resize", vraag) }
  }, [routes.length])
  return (
    <section ref={ref} className="dr" aria-labelledby="dr-kop" style={{ "--n": routes.length } as CSSProperties}>
      {routes.map((r) => <span key={r.naam.nl} className="dr-stop" aria-hidden />)}
      <div className="dr-plak ls-raster">
        <h2 id="dr-kop" className="ls-label dr-label"><T t={{ nl: "Wat ik doe", en: "What I do" }} /></h2>
        <ul ref={lijst} className="dr-lijst">
          {routes.map((r, i) => (
            <li key={r.naam.nl} className="dr-rij" data-nu={i === actief || undefined}>
              <Link href={r.href} className="dr-kop" transitionTypes={["schuif"]}>
                <span className="dr-naam"><T t={r.kort} /></span>
              </Link>
            </li>
          ))}
          <li className="dr-oranje dr-oranje-boven" aria-hidden />
          <li className="dr-oranje dr-oranje-onder" aria-hidden />
        </ul>
        <div className="dr-foto">
          {routes.map((r, i) => (
            <div key={r.naam.nl} className="dr-foto-beeld" data-nu={i === actief || undefined} aria-hidden>
              <Beeld beeld={r.beeld} sizes="(min-width: 1024px) 560px, 90vw" decoratief />
            </div>
          ))}
          <p className="ls-body dr-zin ink-uit"><T t={routes[actief].zin} /> <Link href={routes[actief].href} className="dr-pijl" transitionTypes={["schuif"]}><span className="sr-only"><T t={routes[actief].naam} /></span><Pijl richting="e" /></Link></p>
        </div>
      </div>
    </section>
  )
}

/* ── Sectie 6 · Werkwijze met één lijn (Clearpath) ────────────────────────────
   De lijn tekent zich mee met de scroll: zijn punt volgt het midden van het scherm.
   Elke stap licht op als de lijn hem bereikt. Geen nummers (Nick). */
/** Werkwijze zoals Clearpath (Nick koos A, 17 dec 2026; het grote cijfer is een bewuste
 *  uitzondering op "geen nummering"). De sectie staat vast; per stap één scherm: kop en
 *  uitleg links, een groot cijfer rechts dat omhoog rolt, en achter alles tekent een losse
 *  oranje lijn zich mee met de scroll. Zonder beweging: gewoon een lijst. */
export function WerkwijzeLijn({ stappen }: { stappen: [L, L][] }) {
  const sectie = useRef<HTMLElement>(null)
  const [nu, setNu] = useState(0)
  useEffect(() => {
    const sec = sectie.current
    if (!sec) return
    let frame = 0
    const zet = () => {
      frame = 0
      const r = sec.getBoundingClientRect()
      const q = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight)))
      sec.style.setProperty("--q", q.toFixed(4))
      setNu(Math.min(stappen.length - 1, Math.floor(q * stappen.length)))
    }
    const vraag = () => { if (!frame) frame = requestAnimationFrame(zet) }
    zet()
    addEventListener("scroll", vraag, { passive: true })
    addEventListener("resize", vraag)
    return () => { cancelAnimationFrame(frame); removeEventListener("scroll", vraag); removeEventListener("resize", vraag) }
  }, [stappen.length])
  return (
    <section ref={sectie} className="wl wz" aria-labelledby="wl-kop" style={{ "--n": stappen.length } as CSSProperties}>
      <div className="wz-plak">
        {/* zoals Clearpath: een stille lijn op de achtergrond (Nick, 17 dec 2026); het oranje is de rode draad */}
        <svg className="wz-lijn" viewBox="0 0 2400 700" preserveAspectRatio="none" aria-hidden fill="none">
          <path d="M-200 520 C-125 527 137 597 250 560 C363 523 426 345 480 300 C534 255 543 279 572 290 C600 301 616 352 649 366 C682 380 733 383 768 374 C803 364 842 336 859 309 C876 282 880 239 868 210 C857 181 824 148 791 134 C758 120 707 117 672 126 C637 136 598 164 581 191 C564 218 560 261 572 290 C583 319 581 344 649 366 C717 387 905 394 980 420 C1055 446 1022 497 1100 520 C1178 543 1353 597 1450 560 C1547 523 1626 345 1680 300 C1734 255 1743 279 1772 290 C1800 301 1816 352 1849 366 C1882 380 1933 383 1968 374 C2003 364 2042 336 2059 309 C2076 282 2080 239 2068 210 C2057 181 2024 148 1991 134 C1958 120 1907 117 1872 126 C1837 136 1798 164 1781 191 C1764 218 1760 261 1772 290 C1783 319 1781 344 1849 366 C1917 387 2105 394 2180 420 C2255 446 2222 497 2300 520 C2378 543 2553 597 2650 560 C2747 523 2826 345 2880 300 C2934 255 2943 279 2972 290 C3000 301 3016 352 3049 366 C3082 380 3133 383 3168 374 C3203 364 3242 336 3259 309 C3276 282 3280 239 3268 210 C3257 181 3224 148 3191 134 C3158 120 3107 117 3072 126 C3037 136 2998 164 2981 191 C2964 218 2960 261 2972 290 C2983 319 2981 344 3049 366 C3117 387 3305 394 3380 420 C3455 446 3422 497 3500 520 C3578 543 3753 597 3850 560 C3947 523 4026 345 4080 300 C4134 255 4143 279 4172 290 C4200 301 4216 352 4249 366 C4282 380 4333 383 4368 374 C4403 364 4442 336 4459 309 C4476 282 4480 239 4468 210 C4457 181 4424 148 4391 134 C4358 120 4307 117 4272 126 C4237 136 4198 164 4181 191 C4164 218 4160 261 4172 290 C4183 319 4181 344 4249 366 C4317 387 4505 394 4580 420 C4655 446 4622 497 4700 520 C4778 543 4953 597 5050 560 C5147 523 5226 345 5280 300 C5334 255 5343 279 5372 290 C5400 301 5416 352 5449 366 C5482 380 5533 383 5568 374 C5603 364 5642 336 5659 309 C5676 282 5680 239 5668 210 C5657 181 5624 148 5591 134 C5558 120 5507 117 5472 126 C5437 136 5398 164 5381 191 C5364 218 5360 261 5372 290 C5383 319 5381 344 5449 366 C5517 387 5705 394 5780 420 C5855 446 5830 510 5900 520 C5970 530 6150 487 6200 480" />
          <path d="M-200 544 C-125 551 137 623 250 584 C363 545 426 359 480 312 C534 265 543 289 572 300 C600 310 616 362 649 375 C682 389 733 393 768 383 C803 374 842 346 859 319 C876 291 880 249 868 219 C857 190 824 158 791 144 C758 130 707 126 672 136 C637 145 598 173 581 201 C564 228 560 271 572 300 C583 329 581 351 649 375 C717 399 905 416 980 444 C1055 472 1022 521 1100 544 C1178 567 1353 623 1450 584 C1547 545 1626 359 1680 312 C1734 265 1743 289 1772 300 C1800 310 1816 362 1849 375 C1882 389 1933 393 1968 383 C2003 374 2042 346 2059 319 C2076 291 2080 249 2068 219 C2057 190 2024 158 1991 144 C1958 130 1907 126 1872 136 C1837 145 1798 173 1781 201 C1764 228 1760 271 1772 300 C1783 329 1781 351 1849 375 C1917 399 2105 416 2180 444 C2255 472 2222 521 2300 544 C2378 567 2553 623 2650 584 C2747 545 2826 359 2880 312 C2934 265 2943 289 2972 300 C3000 310 3016 362 3049 375 C3082 389 3133 393 3168 383 C3203 374 3242 346 3259 319 C3276 291 3280 249 3268 219 C3257 190 3224 158 3191 144 C3158 130 3107 126 3072 136 C3037 145 2998 173 2981 201 C2964 228 2960 271 2972 300 C2983 329 2981 351 3049 375 C3117 399 3305 416 3380 444 C3455 472 3422 521 3500 544 C3578 567 3753 623 3850 584 C3947 545 4026 359 4080 312 C4134 265 4143 289 4172 300 C4200 310 4216 362 4249 375 C4282 389 4333 393 4368 383 C4403 374 4442 346 4459 319 C4476 291 4480 249 4468 219 C4457 190 4424 158 4391 144 C4358 130 4307 126 4272 136 C4237 145 4198 173 4181 201 C4164 228 4160 271 4172 300 C4183 329 4181 351 4249 375 C4317 399 4505 416 4580 444 C4655 472 4622 521 4700 544 C4778 567 4953 623 5050 584 C5147 545 5226 359 5280 312 C5334 265 5343 289 5372 300 C5400 310 5416 362 5449 375 C5482 389 5533 393 5568 383 C5603 374 5642 346 5659 319 C5676 291 5680 249 5668 219 C5657 190 5624 158 5591 144 C5558 130 5507 126 5472 136 C5437 145 5398 173 5381 201 C5364 228 5360 271 5372 300 C5383 329 5381 351 5449 375 C5517 399 5705 416 5780 444 C5855 472 5830 534 5900 544 C5970 554 6150 511 6200 504" />
        </svg>
        <div className="wz-kader">
          <p className="ls-label wz-label"><T t={{ nl: "Zo werk ik", en: "How I work" }} /></p>
          <h2 id="wl-kop" className="sr-only"><T t={{ nl: "Van eerste foto tot een tuin die blijft werken.", en: "From first photo to a garden that keeps working." }} /></h2>
          <ol className="wz-lijst">
            {stappen.map(([kop, zin], i) => (
              <li key={kop.nl} className="wz-stap" data-nu={i === nu || undefined} data-voorbij={i < nu || undefined}>
                <div className="wz-tekst">
                  <h3 className="wz-kop"><T t={kop} /></h3>
                  <p className="wz-zin ink-uit"><T t={zin} /></p>
                </div>
                <span className="wz-cijfer" aria-hidden>{String(i + 1).padStart(2, "0")}</span>
              </li>
            ))}
          </ol>
          <ul className="wz-balk" aria-hidden>
            {stappen.map(([kop], i) => <li key={kop.nl} data-aan={i <= nu || undefined} />)}
          </ul>
        </div>
      </div>
    </section>
  )
}
