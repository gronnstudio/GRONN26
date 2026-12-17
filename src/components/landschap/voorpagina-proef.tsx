"use client"

import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react"
import Link from "next/link"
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

/** Na de opening (Nick, 17 dec 2026, naar Clearpath): een schakelaar van "tegen de
 *  natuur" naar "met de natuur". Hij gaat aan als je verder scrolt of als je erop klikt;
 *  dan draaien de kleuren om (ook voor Wat verandert er, via data-om op de voorpagina). */
export function Schakelaar() {
  const ref = useRef<HTMLElement>(null)
  const [aan, setAan] = useState(false)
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
      <div className="sk-plak ls-raster">
        <div className="sk-knop-rij">
          <span className="sk-zijde" data-nu={!aan || undefined}><T t={{ nl: "Tegen de natuur", en: "Against nature" }} /></span>
          <button type="button" role="switch" aria-checked={aan} className="sk-knop" onClick={() => setAan((a) => !a)}>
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

/** Eén dunne lijn met lussen die zich over de hele voorpagina tekent terwijl je scrolt
 *  (Nick, 17 dec 2026, naar Clearpath; koos "door de hele voorpagina"). De lijn wordt
 *  op de echte hoogte van de pagina uitgerekend, zodat de lussen rond blijven. */
export function PadLijn({ children }: { children: ReactNode }) {
  const vak = useRef<HTMLDivElement>(null)
  const [pad, setPad] = useState<{ b: number; h: number; d: string } | null>(null)
  useEffect(() => {
    const el = vak.current
    if (!el) return
    const maak = () => {
      const b = el.clientWidth, h = el.offsetHeight
      // een slingerende lijn naar beneden, met om de zoveel schermhoogtes een lus
      const n = Math.max(240, Math.round(h / 12))
      const lussen = Math.max(3, Math.round(h / 950))
      const pt: [number, number][] = []
      for (let i = 0; i <= n; i++) {
        const t = i / n
        const a = 2 * Math.PI * lussen * t + 0.8
        const r = Math.min(b * 0.11, 150) * (0.75 + 0.35 * Math.sin(5 * t))
        const x = b * (0.5 + 0.36 * Math.sin(2 * Math.PI * 1.15 * t + 0.4)) + r * Math.sin(a)
        const y = h * t + r * 1.3 * Math.cos(a)
        pt.push([x, y])
      }
      const f = (v: number) => v.toFixed(0)
      let d = `M${f(pt[0][0])} ${f(pt[0][1])}`
      for (let i = 1; i < pt.length - 1; i++) {
        const [p0, p1, p2, p3] = [pt[i - 1], pt[i], pt[i + 1], pt[Math.min(i + 2, pt.length - 1)]]
        d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`
      }
      setPad({ b, h, d })
    }
    let frame = 0
    const zet = () => {
      frame = 0
      const r = el.getBoundingClientRect()
      const p = Math.min(1, Math.max(0, (innerHeight * 0.6 - r.top) / r.height))
      el.style.setProperty("--pl", p.toFixed(4))
    }
    const vraag = () => { if (!frame) frame = requestAnimationFrame(zet) }
    maak(); zet()
    const ro = new ResizeObserver(maak)
    ro.observe(el)
    addEventListener("scroll", vraag, { passive: true })
    return () => { ro.disconnect(); cancelAnimationFrame(frame); removeEventListener("scroll", vraag) }
  }, [])
  return (
    <div ref={vak} className="padlijn">
      {children}
      {pad ? (
        <svg className="padlijn-svg" viewBox={`0 0 ${pad.b} ${pad.h}`} width={pad.b} height={pad.h} aria-hidden fill="none">
          <path d={pad.d} pathLength={1} />
        </svg>
      ) : null}
    </div>
  )
}
