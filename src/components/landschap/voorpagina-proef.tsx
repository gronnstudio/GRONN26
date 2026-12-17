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
      const rand = Math.max(12, (b - Math.min(1280, b - 48)) / 4)
      const xR = b - rand, xL = rand
      // tot waar de lijn getekend is: groeit uit de bol zolang de schakelaar vast staat, daarna op 3/4 van het scherm
      const punt = q < 1 ? ky + ((q - 0.4) / 0.6) * (h * 0.75 - ky) : h * 0.75
      svg.setAttribute("viewBox", `0 0 ${b} ${h}`)
      paden.forEach((pad, i) => {
        const o = i * Math.min(12, rand / 2)
        const v = (x0: number, y0: number, x1: number, y1: number) => { const d = Math.max(40, (y1 - y0) / 2); return ` C${x0} ${y0 + d} ${x1} ${y1 - d} ${x1} ${y1}` }
        const kruis = wu.top + 160 // in de lucht boven het werk naar de andere kant
        let d = `M${kx} ${ky} C${kx + 90} ${ky - 70} ${xR - o} ${ky - 70} ${xR - o} ${ky + 80}`
        d += ` L${xR - o} ${wu.top - 120}`
        d += v(xR - o, wu.top - 120, xL + o, kruis)
        d += ` L${xL + o} ${doel.top - 160}`
        d += ` C${xL + o} ${doel.top - 40} ${doel.left - 40} ${doel.top + o} ${doel.left} ${doel.top + 1 + o}`
        pad.setAttribute("d", d)
        // de lengte tot de punt: zoek het punt op het pad dat op die hoogte ligt
        const L = pad.getTotalLength()
        let lo = 0, hi = L
        if (pad.getPointAtLength(L).y <= punt) lo = L
        else for (let n = 0; n < 22; n++) { const m = (lo + hi) / 2; if (pad.getPointAtLength(m).y < punt) lo = m; else hi = m }
        pad.style.strokeDasharray = `${L} ${L}`
        pad.style.strokeDashoffset = `${L - lo}`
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
        <svg className="wz-lijn" viewBox="0 0 1200 700" preserveAspectRatio="none" aria-hidden fill="none">
          <path pathLength={1} d="M-40 520 C120 360 230 120 380 150 C520 178 470 470 360 450 C250 430 330 200 560 230 C760 256 700 560 840 560 C980 560 900 300 1020 260 C1120 226 1180 330 1260 300" />
          <path pathLength={1} d="M-40 548 C130 380 250 150 392 176 C520 200 490 492 366 474 C262 458 350 226 568 254 C770 282 716 588 852 586 C990 584 914 326 1032 290 C1130 260 1190 360 1260 330" />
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
