"use client"

import { useEffect, useRef, useState, type CSSProperties, type RefObject } from "react"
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
export function WerkCarousel() {
  const baan = useRef<HTMLUListElement>(null)
  const lijn = useRef<HTMLSpanElement>(null)
  const [rand, setRand] = useState<[boolean, boolean]>([true, false])
  const lijst = projecten()
  useEffect(() => {
    const el = baan.current
    if (!el) return
    const zet = () => {
      const max = el.scrollWidth - el.clientWidth
      const p = max > 0 ? el.scrollLeft / max : 0
      lijn.current?.style.setProperty("--p", String(Math.max(1 / (lijst.length + 1), p)))
      setRand([el.scrollLeft < 8, el.scrollLeft > max - 8])
    }
    zet()
    el.addEventListener("scroll", zet, { passive: true })
    addEventListener("resize", zet)
    return () => { el.removeEventListener("scroll", zet); removeEventListener("resize", zet) }
  }, [lijst.length])
  const blader = (r: 1 | -1) => {
    const el = baan.current
    const kaart = el?.querySelector<HTMLElement>(".wc-kaart")
    if (!el || !kaart) return
    const stap = kaart.offsetWidth + parseFloat(getComputedStyle(el).columnGap || "0")
    const stil = matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("stil")
    el.scrollBy({ left: r * stap, behavior: stil ? "auto" : "smooth" })
  }
  return (
    <section className="wc ls-sectie" aria-labelledby="wc-kop">
      <div className="ls-raster wc-boven">
        <div className="wc-intro">
          <p className="ls-label"><T t={{ nl: "Werk", en: "Work" }} /></p>
          <h2 id="wc-kop" className="wc-kop"><T t={KOP[0]} /> <span className="wc-r2"><T t={KOP[1]} /></span></h2>
        </div>
        <div className="wc-knoppen">
          <button type="button" className="wc-knop" onClick={() => blader(-1)} disabled={rand[0]}>
            <Pijl richting="w" /><span className="sr-only"><T t={{ nl: "Vorige project", en: "Previous project" }} /></span>
          </button>
          <button type="button" className="wc-knop wc-knop-vol" onClick={() => blader(1)} disabled={rand[1]}>
            <Pijl richting="e" /><span className="sr-only"><T t={{ nl: "Volgende project", en: "Next project" }} /></span>
          </button>
        </div>
      </div>
      <ul ref={baan} className="wc-baan">
        {lijst.map((p) => (
          <li key={p.href} className="wc-kaart">
            <Link href={p.href} className="wc-link" transitionTypes={["schuif"]}>
              <div className="wc-beeld">
                <Beeld beeld={{ ...p.foto, soort: "project", brandpunt: p.brandpunt }} sizes="(min-width: 1024px) 64vw, 86vw" className="wc-foto" decoratief />
              </div>
              <span className="wc-tekst">
                <span className="ls-label"><T t={p.type} /> · {p.plaats}</span>
                <span className="wc-titel"><T t={p.titel} /></span>
                <span className="ca-link"><T t={{ nl: "Bekijk het project", en: "View the project" }} /> <Pijl richting="e" /></span>
              </span>
            </Link>
          </li>
        ))}
        <li className="wc-kaart wc-eind">
          <Link href="/werk" className="wc-eind-link" transitionTypes={["schuif"]}>
            <span><T t={{ nl: "Al het werk", en: "All work" }} /></span>
            <span className="ls-bol" aria-hidden><Pijl richting="e" /></span>
          </Link>
        </li>
      </ul>
      <div className="ls-raster"><div className="wc-lijn" aria-hidden><span ref={lijn} /></div></div>
    </section>
  )
}
/* ── Sectie 4 ─────────────────────────────────────────────────────────────── */
export type Route = { href: string; naam: L; kort: L; zin: L; tags: L[]; beeld: BeeldData }

/** 4 · Regels met zin en pijl; bij aanwijzen zweeft een foto van de dienst mee
 *  (Nick koos optie A, 17 dec 2026). Op de telefoon staat de foto klein in de regel. */
export function DienstenRegels({ routes }: { routes: Route[] }) {
  const ref = useRef<HTMLElement>(null)
  const [actief, setActief] = useState(-1)
  const volg = (e: React.PointerEvent) => {
    const el = ref.current
    if (!el || e.pointerType !== "mouse") return
    const r = el.getBoundingClientRect()
    el.style.setProperty("--mx", `${e.clientX - r.left}px`)
    el.style.setProperty("--my", `${e.clientY - r.top}px`)
  }
  return (
    <section ref={ref} className="dr ls-sectie" aria-labelledby="dr-kop" onPointerMove={volg} onPointerLeave={() => setActief(-1)}>
      <div className="ls-raster dr-boven">
        <h2 id="dr-kop" className="ls-label"><T t={{ nl: "Wat ik doe", en: "What I do" }} /></h2>
      </div>
      <ul className="ls-raster dr-lijst">
        {routes.map((r, i) => (
          <li key={r.naam.nl} className="dr-rij">
            <Link href={r.href} className="dr-kop" transitionTypes={["schuif"]} onPointerEnter={() => setActief(i)} onFocus={() => setActief(i)} onBlur={() => setActief(-1)}>
              <span className="dr-naam"><T t={r.kort} /></span>
              <span className="dr-zin"><T t={r.zin} /></span>
              <Beeld beeld={r.beeld} sizes="80px" className="dr-duim" decoratief />
              <span className="dr-pijl" aria-hidden><Pijl richting="e" /></span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="dr-zwevend" aria-hidden data-aan={actief >= 0 || undefined}>
        {routes.map((r, i) => (
          <div key={r.naam.nl} className="dr-zw-beeld" data-aan={i === actief || undefined}>
            <Beeld beeld={r.beeld} sizes="280px" decoratief />
          </div>
        ))}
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
        const a = woorden[actief], b = woorden[actief + 1]
        pod.style.setProperty("--y", `${-a.offsetTop}px`)
        pod.style.setProperty("--u", `${(b ? b.offsetTop : a.offsetTop + a.offsetHeight) - a.offsetTop}px`)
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
        <div ref={podium} className="wl-podium" aria-hidden>
          <div className="wl-woorden">
            {stappen.map(([kop]) => <p key={kop.nl} className="wl-woord"><T t={kop} />.</p>)}
          </div>
          {stappen.map(([kop, zin]) => <p key={kop.nl} className="wl-uitleg ls-body"><T t={zin} /></p>)}
        </div>
      </div>
    </section>
  )
}
