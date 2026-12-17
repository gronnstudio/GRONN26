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
/** De inhoud van het vijfde beeld, als laatste stap in de seizoenen (Nick, 17 dec 2026). */
export function VijfdeBeeld() {
  return (
    <div className="hv-inhoud">
      <h2 className="hv-kop"><T t={{ nl: "Een tuin die met je meegroeit.", en: "A garden that grows with you." }} /></h2>
      <div className="hv-rechts">
        <p className="hv-tekst ink-uit"><T t={{ nl: "Ik ontwerp, leg aan en onderhoud vijvers en natuurlijke tuinen in Stein en omgeving. Samen zetten we de stappen naar een buitenruimte die blijft werken, met een vaste prijs vooraf.", en: "I design, build and maintain ponds and natural gardens in and around Stein. Together we take the steps towards an outdoor space that keeps working, with a fixed price up front." }} /></p>
        <Link href="/start-een-project" className="ls-knop ls-knop-actie"><T t={{ nl: "Start een project", en: "Start a project" }} /> <Pijl richting="ne" /></Link>
      </div>
    </div>
  )
}

/** Na de opening (Nick, 17 dec 2026, naar Clearpath): een schakelaar van "tegen de
 *  natuur" naar "met de natuur". Hij gaat aan als je verder scrolt of als je erop klikt;
 *  dan draaien de kleuren om (ook voor Wat verandert er, via data-om op de voorpagina). */
export function Schakelaar() {
  const ref = useRef<HTMLElement>(null)
  const knop = useRef<HTMLButtonElement>(null)
  const lijnen = useRef<SVGSVGElement>(null)
  const [aan, setAan] = useState(false)
  // Twee oranje lijnen die zich vanaf het vijfde beeld met de scroll tekenen en daarna
  // in hun eindpunt terugtrekken; dat eindpunt is een bol die precies in de schakelaar valt (Clearpath).
  useEffect(() => {
    const el = ref.current, svg = lijnen.current, k = knop.current
    if (!el || !svg || !k) return
    const sz = document.querySelector<HTMLElement>(".sz")
    let frame = 0
    const maak = () => {
      const b = innerWidth, h = innerHeight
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
export function WerkwijzeLijn({ stappen }: { stappen: [L, L][] }) {
  const sectie = useRef<HTMLElement>(null)
  const boven = useRef<HTMLDivElement>(null)
  const ref = useRef<HTMLOListElement>(null)
  const podium = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current, sec = sectie.current, kop = boven.current, pod = podium.current
    if (!el || !sec || !kop) return
    // Desktop met beweging (Nick, 17 dec 2026): de sectie staat vast in beeld, de kop
    // dooft weg en de tijdlijn schuift naar het midden; daarna vijf scrollpunten,
    // de lijn loopt op de scroll van punt naar punt.
    const vastMq = matchMedia("(min-width: 1024px) and (prefers-reduced-motion: no-preference)")
    let frame = 0
    const zet = () => {
      frame = 0
      const vast = vastMq.matches && !document.documentElement.classList.contains("stil")
      sec.classList.toggle("wl-vast", vast)
      const r = el.getBoundingClientRect()
      let p: number
      if (vast) {
        const s = sec.getBoundingClientRect()
        const q = Math.min(1, Math.max(0, -s.top / (s.height - innerHeight)))
        const k = Math.min(1, q / 0.15)
        sec.style.setProperty("--k", k.toFixed(4))
        sec.style.setProperty("--schuif", `${(-(kop.offsetHeight + parseFloat(getComputedStyle(kop).marginBottom)) / 2 * k).toFixed(1)}px`)
        p = (q - 0.2) / 0.7
      } else {
        sec.style.removeProperty("--k"); sec.style.removeProperty("--schuif")
        const breed = innerWidth >= 1024
        p = breed ? (innerHeight * 0.75 - r.top) / (innerHeight * 0.45) : (innerHeight * 0.6 - r.top) / r.height
      }
      p = Math.min(1, Math.max(0, p))
      el.style.setProperty("--p", p.toFixed(4))
      const breed = innerWidth >= 1024
      let actief = 0
      Array.from(el.children).forEach((li, i) => {
        const t = breed ? (li as HTMLElement).offsetLeft / r.width : (li as HTMLElement).offsetTop / r.height
        const aan = p >= t
        ;(li as HTMLElement).toggleAttribute("data-aan", aan)
        if (aan) actief = i
      })
      // Variant B (Nick, 17 dec 2026): de actieve stap groot, de volgende grijs eronder
      // met de korte uitleg ernaast; bij elke stap schuift het rijtje één omhoog.
      if (pod && vast) {
        const woorden = pod.querySelectorAll<HTMLElement>(".wl-woord")
        const uitleg = pod.querySelectorAll<HTMLElement>(".wl-uitleg")
        const a = woorden[actief]
        pod.style.setProperty("--y", `${-a.offsetTop}px`)
        woorden.forEach((w, i) => { w.toggleAttribute("data-nu", i === actief); w.toggleAttribute("data-zicht", i === actief || i === actief + 1) })
        uitleg.forEach((u, i) => u.toggleAttribute("data-nu", i === actief))
      }
    }
    const vraag = () => { if (!frame) frame = requestAnimationFrame(zet) }
    zet()
    addEventListener("scroll", vraag, { passive: true })
    addEventListener("resize", vraag)
    return () => { cancelAnimationFrame(frame); removeEventListener("scroll", vraag); removeEventListener("resize", vraag) }
  }, [])
  return (
    <section ref={sectie} className="wl ls-raster ls-sectie" aria-labelledby="wl-kop">
      <div className="wl-plak">
        <div ref={boven} className="wl-boven">
          <p className="ls-label"><T t={{ nl: "Zo werk ik", en: "How I work" }} /></p>
          <h2 id="wl-kop" className="wl-kop"><T t={{ nl: "Van eerste foto tot een tuin die blijft werken.", en: "From first photo to a garden that keeps working." }} /></h2>
        </div>
        <ol ref={ref} className="wl-lijst">
          {stappen.map(([kop, zin]) => (
            <li key={kop.nl} className="wl-stap">
              <span className="wl-punt" aria-hidden />
              <h3 className="ls-h3"><T t={kop} /></h3>
              <p className="ls-body"><T t={zin} /></p>
            </li>
          ))}
        </ol>
        {/* alleen zichtbaar als de sectie vast staat; de lijst hierboven blijft de inhoud */}
        <div ref={podium} className="wl-podium ink-uit" aria-hidden>
          <div className="wl-woorden">
            {stappen.map(([kop]) => <p key={kop.nl} className="wl-woord"><T t={kop} />.</p>)}
          </div>
          {stappen.map(([kop, zin]) => <p key={kop.nl} className="wl-uitleg ls-body"><T t={zin} /></p>)}
        </div>
      </div>
    </section>
  )
}
