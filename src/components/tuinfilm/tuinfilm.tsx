"use client"

import { useEffect, useRef, type ReactNode } from "react"
import Image from "next/image"
import Link from "next/link"
import { Pijl } from "@/components/pijl"
import { T } from "@/components/taal"
import { TraagScrollen } from "@/components/landschap/traag-scrollen"
import { maakVlucht } from "@/components/scroll-reis/vlucht"
import { WERK } from "@/components/werk/projecten"
import { BUSINESS } from "@/lib/business"
import type { L } from "@/lib/i18n"
import "./tuinfilm.css"

// Eén film van één tuin, vast achter de hele pagina. De tekst scrolt er gewoon overheen; hoe ver je
// bent, bepaalt het moment in de film. Sta je stil, dan drijft het beeld heel langzaam door.
// De tuin in de film is een AI-beeld; Nicks eigen foto's staan er los in, zonder tekst eroverheen.

const FILM = { map: "/tuinfilm/", aantal: 541, stap: 1 / 12 }
/** het moment in de film (seconden) als dat onderdeel midden in beeld staat */
const MOMENT = { opening: 0, tuinen: 13, vijvers: 24.6, werk: 33, prijs: 38, contact: 44.4 }
/** de waterlijn gaat snel voorbij in de film, dus krijgt daar meer scrollweg: [deel van de weg, moment] */
const TRAAG: Partial<Record<Naam, [number, number][]>> = { vijvers: [[0.62, 22], [0.88, 23.2]], werk: [[0.14, 26.7], [0.38, 27.8]] }
type Naam = keyof typeof MOMENT

const beeld = (t: number) => `${FILM.map}${String(Math.min(FILM.aantal - 1, Math.round(t / FILM.stap))).padStart(3, "0")}.webp`
const MENU: [string, L][] = [["/werk", { nl: "Werk", en: "Work" }], ["/prijzen", { nl: "Prijzen", en: "Prices" }], ["/kennismaken", { nl: "Kennismaken", en: "Get in touch" }]]

function Deel({ naam, kop, zin, link, children }: { naam: Naam; kop: L; zin?: L; link?: [string, L]; children?: ReactNode }) {
  return (
    <section className="tf-deel" data-deel={naam} aria-labelledby={`tf-${naam}`}>
      <div className="tf-tekst">
        <h2 id={`tf-${naam}`}><T t={kop} /><i aria-hidden>.</i></h2>
        {zin ? <p><T t={zin} /></p> : null}
        {link ? <Link href={link[0]} className="tf-link"><T t={link[1]} /> <Pijl richting="e" /></Link> : null}
      </div>
      {children}
    </section>
  )
}

export function TuinFilm() {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current!
    const vast = el.querySelector<HTMLElement>(".tf-film")!
    const stil = vast.querySelector("img")!
    const delen = [...el.querySelectorAll<HTMLElement>("[data-deel]")]
    const moment = (d: HTMLElement) => MOMENT[d.dataset.deel as Naam]

    // minder beweging: per onderdeel één stil beeld
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      vast.style.setProperty("--waas", "1")
      const kijk = new IntersectionObserver((r) => r.forEach((e) => { if (e.isIntersecting) stil.src = beeld(moment(e.target as HTMLElement)) }), { rootMargin: "-45% 0px" })
      for (const d of delen) kijk.observe(d)
      return () => kijk.disconnect()
    }

    const doek = document.createElement("canvas")
    const film = maakVlucht(doek, false, FILM)
    if (!film) return
    stil.after(doek)

    let frame = 0, t = 0, breed = 0, stop = false
    let punten: [number, number][] = []
    const meet = () => {
      const max = document.documentElement.scrollHeight - innerHeight
      punten = []
      for (const d of delen) {
        const r = d.getBoundingClientRect()
        const y = Math.min(max, Math.max(0, scrollY + r.top + r.height / 2 - innerHeight / 2))
        const van = punten.at(-1)?.[0] ?? 0
        for (const [deel, t] of TRAAG[d.dataset.deel as Naam] ?? []) punten.push([van + (y - van) * deel, t])
        punten.push([y, moment(d)])
      }
      // op de telefoon schuift de adresbalk in en uit: alleen de breedte of een grote stap telt
      if (breed !== innerWidth || Math.abs(doek.height - doek.clientHeight * schaal()) > 200) {
        breed = innerWidth
        film.maat(Math.round(doek.clientWidth * schaal()), Math.round(doek.clientHeight * schaal()))
      }
    }
    const schaal = () => Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(1.6e6 / Math.max(1, doek.clientWidth * doek.clientHeight)))
    const bij = (y: number) => {
      const i = punten.findIndex((p) => p[0] > y)
      if (i < 0) return punten[punten.length - 1][1]
      if (i === 0) return punten[0][1]
      const [a, b] = [punten[i - 1], punten[i]]
      return a[1] + ((b[1] - a[1]) * (y - a[0])) / Math.max(1, b[0] - a[0])
    }
    const loop = (nu: number) => {
      if (stop) return
      t += (bij(scrollY) - t) * 0.12
      film.teken(t + 0.3 * (1 - Math.cos(nu / 1900)))
      // de waas komt alleen op als er tekst in beeld staat, daartussen is de film vrij
      const midden = innerHeight / 2
      let dicht = 0
      for (const d of delen) {
        const r = d.getBoundingClientRect()
        const af = r.top > midden ? r.top - midden : r.bottom < midden ? midden - r.bottom : 0
        dicht = Math.max(dicht, 1 - af / (innerHeight * 0.75))
      }
      vast.style.setProperty("--waas", Math.max(0, Math.min(1, dicht * 1.8)).toFixed(3))
      frame = requestAnimationFrame(loop)
    }
    const kijker = new ResizeObserver(meet)
    kijker.observe(el)
    kijker.observe(doek)
    meet()
    t = bij(scrollY)
    void film.laad(() => { doek.dataset.klaar = "" })
    frame = requestAnimationFrame(loop)
    return () => { stop = true; cancelAnimationFrame(frame); kijker.disconnect(); film.stop(); doek.remove() }
  }, [])

  return (
    <div ref={ref} className="tf">
      <TraagScrollen />
      <div className="tf-film" aria-hidden>
        {/* eslint-disable-next-line @next/next/no-img-element -- het eerste filmbeeld, al op maat */}
        <img src={beeld(0)} alt="" fetchPriority="high" />
      </div>

      <header className="tf-kop">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <Link href="/" className="tf-logo"><img src="/brand/woordmerk-primair.svg" alt="GRØNN Studio" /></Link>
        <nav aria-label="Menu">
          {MENU.map(([href, naam]) => <Link key={href} href={href}><T t={naam} /></Link>)}
        </nav>
      </header>

      <section className="tf-deel tf-opening" data-deel="opening">
        <div className="tf-tekst">
          <h1><T t={{ nl: "Natuurlijke tuinen en vijvers", en: "Natural gardens and ponds" }} /><i aria-hidden>.</i></h1>
          <p><T t={{ nl: "Ik ontwerp, maak en onderhoud ze voor huiseigenaren in Stein en omgeving.", en: "I design, build and maintain them for homeowners in and around Stein." }} /></p>
        </div>
      </section>

      <Deel naam="tuinen" kop={{ nl: "Tuinen", en: "Gardens" }} zin={{ nl: "Van kale grond naar een tuin waar je doorheen loopt. Met natuursteen en planten die hier thuishoren.", en: "From bare ground to a garden you walk through. With natural stone and plants that belong here." }} link={["/werk#tuinen", { nl: "Bekijk tuinen", en: "See gardens" }]} />
      <Deel naam="vijvers" kop={{ nl: "Vijvers", en: "Ponds" }} zin={{ nl: "Een nieuwe vijver, een renovatie of vast onderhoud, zodat het water helder blijft.", en: "A new pond, a renovation or regular maintenance, so the water stays clear." }} link={["/werk#vijvers", { nl: "Bekijk vijvers", en: "See ponds" }]} />

      <Deel naam="werk" kop={{ nl: "Gemaakt werk", en: "Finished work" }}>
        <ul className="tf-werk" tabIndex={0} aria-label="Projecten">
          {WERK.map((p) => (
            <li key={p.href}>
              <Link href={p.href}>
                <span className="tf-foto"><Image src={p.foto.src} alt="" fill sizes="(min-width: 768px) 30vw, 76vw" style={{ objectPosition: p.brandpunt }} /></span>
                <b><T t={p.naam} /></b>
                <small>{p.plaats}</small>
              </Link>
            </li>
          ))}
        </ul>
      </Deel>

      <Deel naam="prijs" kop={{ nl: "Een vaste prijs vooraf", en: "A fixed price upfront" }} zin={{ nl: "Ik kom kijken, maak een plan en zet er één prijs onder. Daarna weet je waar je aan toe bent.", en: "I come and look, make a plan and put one price on it. Then you know where you stand." }} link={["/prijzen", { nl: "Bekijk de prijzen", en: "See the prices" }]} />

      <section className="tf-deel tf-slot" data-deel="contact" aria-labelledby="tf-contact">
        <div className="tf-tekst">
          <h2 id="tf-contact"><T t={{ nl: "Vertel wat je buiten wilt", en: "Tell me what you want outside" }} /><i aria-hidden>.</i></h2>
          <div className="tf-knoppen">
            <Link href="/kennismaken" className="tf-knop"><T t={{ nl: "Kennismaken", en: "Get in touch" }} /></Link>
            <a href={BUSINESS.whatsapp} className="tf-link">WhatsApp <Pijl /></a>
          </div>
        </div>
        <footer className="tf-voet">
          <span>{BUSINESS.address.area}</span>
          <a href={BUSINESS.phoneHref}>{BUSINESS.phone}</a>
          <a href={BUSINESS.emailHref}>{BUSINESS.email}</a>
          <span>KVK {BUSINESS.kvk}</span>
          <Link href="/privacy">Privacy</Link>
          <Link href="/voorwaarden"><T t={{ nl: "Voorwaarden", en: "Terms" }} /></Link>
        </footer>
      </section>
    </div>
  )
}
