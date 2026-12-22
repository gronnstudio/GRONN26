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
/** Op de telefoon is de scrollweg langer (--traag in de css, Nick 18 dec 2026); de schakelaar rekent mee. */
const traag = () => (innerWidth < 768 ? 1.5 : 1)

/** De kop van Wat verandert er. De schakelaar eindigt met precies deze kop op precies dezelfde plek,
 *  zodat de overgang naar sectie 3 onzichtbaar is (Nick, 22 dec 2026). */
export const VS_KOP: [L, L] = [{ nl: "Wat verandert er", en: "What changes" }, { nl: "als je met mij werkt.", en: "when you work with me." }]
export function VsKopRegels() {
  const n1 = VS_KOP[0].nl.split(" ").length
  const woorden = (t: L, start: number) => t.nl.split(" ").map((w, i) => <span key={i} style={{ "--w": start + i } as CSSProperties}>{w} </span>)
  return (
    <>
      <span className="vs-r1" lang="nl" aria-hidden>{woorden(VS_KOP[0], 0)}</span>
      <span className="vs-r2" lang="nl" aria-hidden>{woorden(VS_KOP[1], n1)}</span>
    </>
  )
}
const VS_N = VS_KOP[0].nl.split(" ").length + VS_KOP[1].nl.split(" ").length

export function Schakelaar() {
  const ref = useRef<HTMLElement>(null)
  const knop = useRef<HTMLButtonElement>(null)
  const [aan, setAan] = useState(false)
  const taal = useTaal()
  const vraag = { nl: "Wat als een tuin geen gevecht tegen de natuur hoefde te zijn?", en: "What if a garden didn't have to be a fight against nature?" }
  useEffect(() => {
    const el = ref.current
    if (!el) return
    let vorige = false, frame = 0
    const zet = () => {
      frame = 0
      const r = el.getBoundingClientRect()
      // Over het stilstaande beeld van Samen (Nick, 17 dec 2026): eerst zoomt alleen het beeld uit,
      // tot het hele scherm bedekt is, terwijl de lijn zich in de bol terugtrekt.
      const af = -r.top / (innerHeight * traag()), tussen = (a: number, b: number) => Math.min(1, Math.max(0, (af - a) / (b - a)))
      const vol = tussen(0.12, 0.45), vw = document.documentElement.clientWidth, h = innerHeight
      const rand = vw < 768 ? 0 : Math.min(40, Math.max(24, vw * 0.026))
      const k = Math.max((vw - 2 * rand) / vw, (h - 2 * rand) / h)
      el.style.setProperty("--sk-in", tussen(0, 0.18).toFixed(3))
      el.style.setProperty("--sk-vol", vol.toFixed(3))
      el.style.setProperty("--sk-s", (k + (1 - k) * vol).toFixed(4))
      // pas als de lijn weg is (Nick, 17 dec 2026): de bol is dan de bol van de schakelaar,
      // daarna de baan en de woorden ernaast, dan de kop, die woord voor woord inkleurt
      el.style.setProperty("--sk-knop", tussen(0.35, 0.5).toFixed(3))
      el.style.setProperty("--sk-kop", tussen(0.45, 0.6).toFixed(3))
      el.style.setProperty("--sk-f", tussen(0.55, 1).toFixed(3))
      // na het aangaan: de zin verandert vloeiend in de kop van Wat verandert er (Nick, 22 dec 2026)
      el.style.setProperty("--sk-m", tussen(1.5, 2).toFixed(3))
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
      <div className="sk-plak ls-raster">
        {/* zolang de schakelaar uit staat loopt het laatste beeld van de openingsfilm hier door; aan = licht (Nick, 17 dec 2026) */}
        <div className="sk-beeld" aria-hidden>
          <div className="sk-beeld-kader">
            <Image src="/opening/onder.jpg" alt="" fill sizes="100vw" />
            {/* de tweede laag zoals Clearpath: grote dunne cirkels over het vervaagde beeld */}
            <svg className="sk-ringen" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" fill="none">
              <circle cx="14" cy="86" r="52" /><circle cx="96" cy="70" r="44" />
            </svg>
          </div>
        </div>
        {/* aan: de lichte grond met de oevertekening van Wat verandert er (Nick, 22 dec 2026) */}
        <div className="vs-watermerk sk-watermerk" aria-hidden />
        <p className="vs-kop sk-naar" aria-hidden style={{ "--nw": VS_N } as CSSProperties}><VsKopRegels /></p>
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
  // Geen oranje lijn in Wat ik doe (Nick, 21 dec 2026: "desktop tot sectie 4 lijn zoals hij is").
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
  // Hier geen oranje lijn: bij Clearpath staan op "How it works" alleen stille grijze lijnen.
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
