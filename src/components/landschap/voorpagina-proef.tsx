"use client"

import { useEffect, useRef, useState, type CSSProperties, type RefObject } from "react"
import Link from "next/link"
import Image from "next/image"
import { T } from "@/components/taal"
import { useTaal } from "@/components/taal-klant"
import { Pijl } from "@/components/pijl"
import { WERK } from "@/components/werk/projecten"
import type { L } from "@/lib/i18n"
import { Beeld } from "./beeld"
import { CirkelLink } from "./cirkel-link"
import type { Beeld as BeeldData } from "./beelden"
import { useLiveLijn, overgangX, krul, LijnSpel, type Punt } from "./live-lijn"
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
 *  dan wordt het licht (ook voor Wat verandert er, via data-om op de voorpagina). */
export function Schakelaar() {
  const ref = useRef<HTMLElement>(null)
  const knop = useRef<HTMLButtonElement>(null)
  const lijnen = useRef<SVGSVGElement>(null)
  const [aan, setAan] = useState(false)
  const taal = useTaal()
  const vraag = { nl: "Wat als een tuin geen gevecht tegen de natuur hoefde te zijn?", en: "What if a garden didn't have to be a fight against nature?" }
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
      // Op het aansluitpunt ligt het volgende stuurpunt in het verlengde van het vorige, zodat
      // de boog daar niet knikt (Nick, 17 dec 2026: "waarom is die curve weer hoekig?").
      const d = (o: number) => {
        const c1x = b * 0.22 - o, c1y = h * 0.5, px = b * 0.42, py = h * 0.86 + o
        const c2x = px + (px - c1x) * 0.6, c2y = py + (py - c1y) * 0.6
        return `M${b * 0.98 + o} ${-h * 0.08} C${b * 0.5 + o} ${h * 0.02 + o} ${c1x} ${c1y} ${px} ${py} C${c2x} ${c2y} ${b * 0.7 + o} ${h * 0.62} ${ex} ${ey}`
      }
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
      // de lijn trekt zich terug in de eerste 35 % van een scherm, terwijl alleen het beeld uitzoomt
      const t = Math.min(1, Math.max(0, -r.top / (innerHeight * 0.35)))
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
      // Over het stilstaande beeld van Samen (Nick, 17 dec 2026): eerst zoomt alleen het beeld uit,
      // tot het hele scherm bedekt is, terwijl de lijn zich in de bol terugtrekt.
      const af = -r.top / innerHeight, tussen = (a: number, b: number) => Math.min(1, Math.max(0, (af - a) / (b - a)))
      const vol = tussen(0.12, 0.45), vw = document.documentElement.clientWidth, h = innerHeight
      const rand = vw < 768 ? 16 : Math.min(40, Math.max(24, vw * 0.026))
      const k = Math.max((vw - 2 * rand) / vw, (h - 2 * rand) / h)
      el.style.setProperty("--sk-in", tussen(0, 0.18).toFixed(3))
      el.style.setProperty("--sk-vol", vol.toFixed(3))
      el.style.setProperty("--sk-s", (k + (1 - k) * vol).toFixed(4))
      // pas als de lijn weg is (Nick, 17 dec 2026): de bol is dan de bol van de schakelaar,
      // daarna de baan en de woorden ernaast, dan de kop, die woord voor woord inkleurt
      el.style.setProperty("--sk-bal", af >= 0.35 ? "1" : "0")
      el.style.setProperty("--sk-knop", tussen(0.35, 0.5).toFixed(3))
      el.style.setProperty("--sk-kop", tussen(0.45, 0.6).toFixed(3))
      el.style.setProperty("--sk-f", tussen(0.55, 1).toFixed(3))
      const voorbij = af > 1.1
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
        {/* zolang de schakelaar uit staat loopt het beeld van Samen hier door; aan = licht (Nick, 17 dec 2026) */}
        <div className="sk-beeld" aria-hidden>
          <div className="sk-beeld-kader">
            <Image src="/seizoenen/pad.jpg" alt="" fill sizes="100vw" />
            {/* de tweede laag zoals Clearpath: grote dunne cirkels over het vervaagde beeld */}
            <svg className="sk-ringen" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" fill="none">
              <circle cx="14" cy="86" r="52" /><circle cx="96" cy="70" r="44" />
            </svg>
          </div>
        </div>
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
            <h2 id="sk-kop" className="sk-kop" style={{ "--n": vraag[taal].split(" ").length } as CSSProperties}>
              <span className="sr-only">{vraag[taal]}</span>
              <span aria-hidden>{vraag[taal].split(" ").map((w, i) => <span key={i} className="sk-w" style={{ "--i": i } as CSSProperties}>{w} </span>)}</span>
            </h2>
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
  // Twee live lijnen komen onder de rand van Wat verandert er vandaan en lopen langs elk onderwerp
  // (Nick, 17 dec 2026: geen streep en geen cirkel). Zijn punt staat bij het actieve onderwerp.
  const lijn = useRef<SVGSVGElement>(null)
  const midden = useRef<number[]>([])
  useLiveLijn(lijn, (s) => {
    const ul = lijst.current
    if (!ul) return null
    const sr = s.getBoundingClientRect(), lr = ul.getBoundingClientRect()
    const rijen = [...ul.querySelectorAll<HTMLElement>(".dr-rij")]
    if (!rijen.length) return null
    const basis = lr.right - sr.left - 28
    midden.current = []
    const rechts: number[] = []
    for (const rij of rijen) {
      const rr = rij.getBoundingClientRect(), naam = rij.querySelector(".dr-naam"), bereik = document.createRange()
      if (naam) bereik.selectNodeContents(naam)
      midden.current.push(rr.top - sr.top + rr.height / 2)
      rechts.push((naam ? bereik.getBoundingClientRect().right : rr.left) - sr.left + 32)
    }
    // organisch, met losse krullen in de lege ruimte rechts van de woorden (Nick, 17 dec 2026:
    // "je mag best krullen erin maken, maar het moet organisch uitzien zoals bij Clearpath")
    const m = midden.current, n = m.length
    const r = sr.width < 768 ? 26 : 54
    const plek = (a: number, b: number) => Math.min(basis - r - 6, Math.max(rechts[a], rechts[b]) + r + 14)
    const uit = overgangX() - sr.left
    const pt: Punt[] = [
      [basis - 30, -40],
      [plek(0, 0) + r * 0.6, m[0] - (m[1] - m[0]) * 0.55],
      ...krul(plek(0, 1), (m[0] + m[1]) / 2, r),
      [Math.max(rechts[Math.min(2, n - 1)] + 18, basis - r * 3), m[Math.min(2, n - 1)] - 10],
      ...krul(plek(n - 2, n - 1), (m[n - 2] + m[n - 1]) / 2 + 10, r * 0.85, true),
      [Math.max(rechts[n - 1] + 30, (basis + uit) / 2), m[n - 1] + (m[1] - m[0]) * 0.8],
      [uit, sr.height + 40],
    ]
    return pt
  }, () => {
    const el = ref.current, m = midden.current
    if (!el || !m.length) return -1
    const r = el.getBoundingClientRect()
    if (r.top > 0) return m[0] - r.top
    const q = Math.min(1, -r.top / Math.max(1, r.height - innerHeight))
    const stap = m.length > 1 ? (m[m.length - 1] - m[0]) / (m.length - 1) : 100
    // als de sectie loslaat tekent de staart snel door naar onderen, de werkwijze in
    return m[0] + q * m.length * stap + Math.max(0, innerHeight - r.bottom) * 3
  })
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
        <LijnSpel />
        <svg ref={lijn} className="live-lijn" aria-hidden fill="none"><path /><path /></svg>
        <h2 id="dr-kop" className="ls-label dr-label"><T t={{ nl: "Wat ik doe", en: "What I do" }} /></h2>
        <ul ref={lijst} className="dr-lijst">
          {routes.map((r, i) => (
            <li key={r.naam.nl} className="dr-rij" data-nu={i === actief || undefined}>
              <Link href={r.href} className="dr-kop" transitionTypes={["schuif"]}>
                <span className="dr-naam"><T t={r.kort} /></span>
              </Link>
            </li>
          ))}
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
  // de lijn tekent door (Nick, 17 dec 2026): bovenin binnen waar Wat ik doe hem loslaat, met krullen
  // in de lege kolom tussen tekst en cijfer (telefoon: langs de rand, krul onder het cijfer)
  const lijn = useRef<SVGSVGElement>(null)
  useLiveLijn(lijn, (s) => {
    const sr = s.getBoundingClientRect(), w = sr.width, h = sr.height
    const x = overgangX() - sr.left
    if (w >= 1024) {
      return [[x, -40], [x + 46, h * 0.2], ...krul(x - 16, h * 0.4, 66, true), [x + 44, h * 0.62], ...krul(x + 10, h * 0.78, 52), [x - 20, h * 0.9], [x, h + 40]]
    }
    return [[x, -40], [x - 4, h * 0.4], [x - 40, h * 0.52], ...krul(w * 0.45, h * 0.66, 34, true), [x - 30, h * 0.8], [x, h + 40]]
  }, (s) => {
    const sec = sectie.current
    if (!sec) return -1
    const r = sec.getBoundingClientRect(), h = s.getBoundingClientRect().height
    if (r.top > 0) return innerHeight * 0.6 - r.top
    const q = Math.min(1, -r.top / Math.max(1, r.height - innerHeight))
    return innerHeight * 0.6 + q * (h * 0.4 + 40) + Math.max(0, innerHeight - r.bottom) * 3
  })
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
        <LijnSpel spiegel />
        <svg ref={lijn} className="live-lijn" aria-hidden fill="none"><path /><path /></svg>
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
