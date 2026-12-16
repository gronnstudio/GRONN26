"use client"

import { useEffect, useRef, type CSSProperties, type RefObject } from "react"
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
      afstand = Math.max(0, b.scrollWidth - innerWidth)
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

/** Leest ?s3= en ?s4= en zet ze op <html>; CSS toont de gekozen variant (standaard a). */
export function ProefKeuze() {
  useEffect(() => {
    const q = new URLSearchParams(location.search)
    for (const k of ["s3", "s4"]) {
      const v = q.get(k)
      if (v === "a" || v === "b") document.documentElement.dataset[k] = v
    }
  }, [])
  return null
}

const KOP: [L, L] = [{ nl: "Van eerste idee", en: "From first idea" }, { nl: "naar buiten.", en: "to outside." }]
const projecten = () => [...WERK].reverse().slice(0, 5)

/* ── Sectie 3a · Firma: horizontaal door grote beelden ─────────────────────── */
export function WerkHorizontaal() {
  const ref = useRef<HTMLElement>(null)
  const baan = useRef<HTMLDivElement>(null)
  useVoortgang(ref, "plak", baan)
  const lijst = projecten()
  return (
    <section ref={ref} className="wh s3-a" aria-labelledby="wh-kop" style={{ "--n": lijst.length } as CSSProperties}>
      <div className="wh-plak">
        <div ref={baan} className="wh-baan">
          <div className="wh-intro">
            <h2 id="wh-kop" className="wh-kop"><T t={KOP[0]} /> <span className="wh-r2"><T t={KOP[1]} /></span></h2>
            <p className="ls-body wh-zin"><T t={{ nl: "Alleen eigen werk, met toestemming van de klant.", en: "Only my own work, with the client's permission." }} /></p>
          </div>
          {lijst.map((p, i) => (
            <Link key={p.href} href={p.href} className="wh-paneel" style={{ "--i": i } as CSSProperties} transitionTypes={["schuif"]}>
              <div className="wh-beeld">
                <Beeld beeld={{ ...p.foto, soort: "project", brandpunt: p.brandpunt }} sizes="(min-width: 1024px) 70vw, 86vw" className="wh-foto" decoratief />
              </div>
              <span className="wh-tekst">
                <span className="ls-label"><T t={p.type} /> · {p.plaats}</span>
                <span className="wh-titel"><T t={p.titel} /></span>
                <span className="ca-link"><T t={{ nl: "Bekijk het project", en: "View the project" }} /> <Pijl richting="e" /></span>
              </span>
            </Link>
          ))}
          <Link href="/werk" className="wh-eind" transitionTypes={["schuif"]}>
            <span><T t={{ nl: "Al het werk", en: "All work" }} /></span>
            <span className="ls-bol" aria-hidden><Pijl richting="e" /></span>
          </Link>
        </div>
        {/* een dunne lijn die meeloopt (Clearpath) */}
        <div className="wh-lijn" aria-hidden><span /></div>
      </div>
    </section>
  )
}

/* ── Sectie 3b · Understory: één grote regel met losse foto's eromheen ──────── */
const LOS: { x: string; y: string; b: string; r: number; k: number }[] = [
  { x: "4%", y: "6%", b: "24%", r: -3, k: 1.2 },
  { x: "62%", y: "2%", b: "20%", r: 2, k: 0.7 },
  { x: "34%", y: "70%", b: "22%", r: 2.5, k: 1.5 },
  { x: "78%", y: "64%", b: "18%", r: -2, k: 1 },
  { x: "6%", y: "68%", b: "16%", r: 1.5, k: 0.8 },
]

export function WerkCollage({ extra }: { extra: BeeldData[] }) {
  const ref = useRef<HTMLElement>(null)
  useVoortgang(ref, "plak")
  const lijst = projecten()
  const fotos: { beeld: BeeldData; href: string }[] = [
    ...lijst.map((p) => ({ beeld: { ...p.foto, soort: "project" as const, brandpunt: p.brandpunt }, href: p.href })),
    ...extra.map((b) => ({ beeld: b, href: "/werk/vijverrenovatie" })),
  ].slice(0, LOS.length)
  return (
    <section ref={ref} className="wc s3-b" aria-labelledby="wc-kop">
      <div className="wc-plak">
        {fotos.map((f, i) => {
          const l = LOS[i]
          return (
            <Link key={i} href={f.href} className="wc-foto" tabIndex={i < lijst.length ? undefined : -1} transitionTypes={["schuif"]}
              style={{ "--x": l.x, "--y": l.y, "--b": l.b, "--r": `${l.r}deg`, "--k": l.k } as CSSProperties}>
              <Beeld beeld={f.beeld} sizes="(min-width: 1024px) 24vw, 40vw" className="wc-beeld" decoratief />
            </Link>
          )
        })}
        <div className="wc-midden">
          <h2 id="wc-kop" className="wc-kop"><T t={KOP[0]} /> <span className="wc-r2"><T t={KOP[1]} /></span></h2>
          <CirkelLink href="/werk" voor={{ nl: "Bekijk alle", en: "See all" }} woord={{ nl: "projecten", en: "projects" }} />
        </div>
      </div>
    </section>
  )
}

/* ── Sectie 4 ─────────────────────────────────────────────────────────────── */
export type Route = { href: string; naam: L; kort: L; zin: L; tags: L[]; beeld: BeeldData }

/** 4a · Spector: grote regels in grijs die zwart worden, één klapt open */
export function DienstenRegels({ routes }: { routes: Route[] }) {
  return (
    <section className="dr s4-a ls-sectie" aria-labelledby="dr-kop">
      <div className="ls-raster dr-boven">
        <h2 id="dr-kop" className="ls-label"><T t={{ nl: "Wat ik doe", en: "What I do" }} /></h2>
      </div>
      <div className="dr-lijst">
        {routes.map((r, i) => (
          <details key={r.naam.nl} name="dr" className="dr-rij" style={{ "--i": i } as CSSProperties}>
            <summary className="dr-kop">
              <span className="dr-naam"><T t={r.kort} /></span>
              <span className="ls-dienst-plus" aria-hidden />
            </summary>
            <div className="dr-inhoud">
              <Beeld beeld={r.beeld} sizes="(min-width: 1024px) 28vw, 80vw" className="dr-beeld" decoratief />
              <div className="dr-tekst">
                <p className="ls-h3"><T t={r.naam} /></p>
                <p className="ls-body"><T t={r.zin} /></p>
                <ul className="ls-dienst-tags">{r.tags.map((t) => <li key={t.nl}><T t={t} /></li>)}</ul>
                <Link href={r.href} className="ca-link" transitionTypes={["schuif"]}><T t={{ nl: "Bekijk", en: "View" }} /> <T t={r.naam} /> <Pijl richting="e" /></Link>
              </div>
            </div>
          </details>
        ))}
      </div>
    </section>
  )
}

/** 4b · Quadro: grote woorden die met de scroll tegen elkaar in schuiven, daaronder vier kaarten */
export function DienstenWoorden({ routes }: { routes: Route[] }) {
  const ref = useRef<HTMLElement>(null)
  useVoortgang(ref, "door")
  const rij = (r: number) => (
    <p className="dw-rij" aria-hidden data-r={r}>
      {[0, 1, 2].flatMap((k) => routes.map((x) => <span key={`${k}-${x.kort.nl}`}><T t={x.kort} /><i /></span>))}
    </p>
  )
  return (
    <section ref={ref} className="dw s4-b ls-sectie ar-inv ls-blok-donker" aria-labelledby="dw-kop">
      <h2 id="dw-kop" className="sr-only"><T t={{ nl: "Wat ik doe", en: "What I do" }} /></h2>
      <div className="dw-woorden">{rij(0)}{rij(1)}</div>
      <ul className="ls-raster dw-kaarten">
        {routes.map((r, i) => (
          <li key={r.naam.nl} style={{ "--i": i } as CSSProperties}>
            <Link href={r.href} className="dw-kaart" transitionTypes={["schuif"]}>
              <Beeld beeld={r.beeld} sizes="(min-width: 1024px) 22vw, 80vw" className="dw-beeld" decoratief />
              <span className="ls-h3"><T t={r.naam} /></span>
              <span className="ls-body dw-zin"><T t={r.zin} /></span>
              <span className="ca-link"><T t={{ nl: "Bekijk", en: "View" }} /> <Pijl richting="e" /></span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
