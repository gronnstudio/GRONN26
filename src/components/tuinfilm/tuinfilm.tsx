"use client"

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react"
import Image from "next/image"
import Link from "next/link"
import { Pijl } from "@/components/pijl"
import { T } from "@/components/taal"
import { geluidAan, geluidUit, meng, pauze, zetKlank, type Mix } from "@/components/landschap/klank"
import { TraagScrollen } from "@/components/landschap/traag-scrollen"
import { maakVlucht } from "@/components/scroll-reis/vlucht"
import { Diashow, type Dia } from "@/components/werk/diashow"
import { WERK } from "@/components/werk/projecten"
import { BUSINESS } from "@/lib/business"
import { FOTOS, type Foto } from "@/lib/data/vijverrenovatie"
import type { L } from "@/lib/i18n"
import LIJSTEN from "./lijsten.json"
import MOMENTEN from "./momenten.json"
import "./tuinfilm.css"

// Eén doorlopende film van één tuin, vast achter de hele pagina: een potlood tekent het plan, je
// loopt over de kale grond, lijnen worden wit en dan tuin, en je wandelt er rond tot het avond is.
// Het scrollen stuurt de camera. De film is gemaakt van 21 vaste beelden; `bij` in momenten.json
// zegt op welke seconde elk beeld valt. De tuin is een AI-beeld; Nicks eigen foto's staan er los
// in lijsten in de tuin, zonder tekst eroverheen. lijsten.json zegt per filmbeeld waar zo'n lijst
// staat, zodat hij op zijn plek blijft als de camera loopt (scripts/tuinfilm/volg.py).

const FILM = { map: "/tuinfilm/", aantal: MOMENTEN.aantal, stap: MOMENTEN.stap }
/** de seconde waarop vast beeld n (1 t/m 21) in de film staat */
const S = (n: number) => { const i = Math.min(20, Math.max(0, n - 1)), a = Math.floor(i); return MOMENTEN.bij[a] + ((MOMENTEN.bij[a + 1] ?? 0) - MOMENTEN.bij[a]) * (i - a) }
const TAFEL = 17
const LAMPEN = 19
/** hoeveel schermhoogte een seconde film krijgt */
const WEG = 17

/** welk deel van het beeld op een smal scherm in het midden staat: [vast beeld, 0 links tot 1 rechts] */
const FOCUS: [number, number][] = [[1, 0.52], [2, 0.5], [3, 0.3], [4, 0.45], [5, 0.55], [8, 0.52], [10, 0.62], [12, 0.5], [13, 0.27], [14, 0.5], [16, 0.42], [17, 0.4], [18, 0.34], [21, 0.5]]
/** geluid bij de film: [vast beeld, mix] */
const KLANK: [number, Mix][] = [
  [1, [0, 0, 0, 0, 1]], [2, [0, 0, 0, 0, 1]], [3, [0.4, 0, 0, 0]], [7, [0.35, 0, 0, 0]], [8, [0.4, 0.3, 0, 0]], [11, [0.35, 0.35, 0, 0]], [13, [0.2, 0.9, 0, 0]],
  [13.3, [0.1, 0.8, 0, 0]], [13.5, [0, 0, 0.9, 0]], [15.4, [0, 0, 0.9, 0]], [15.6, [0.2, 0.6, 0, 0]], [17, [0.45, 0.2, 0, 0]], [19, [0.4, 0.15, 0, 0]], [20, [0, 0.2, 0, 0.8]], [21, [0, 0.35, 0, 0.8]],
]
const tussen = <W,>(rij: [number, W][], t: number, mix: (a: W, b: W, m: number) => W) => {
  const i = rij.findIndex((r) => S(r[0]) > t)
  if (i === 0) return rij[0][1]
  if (i < 0) return rij[rij.length - 1][1]
  const a = S(rij[i - 1][0]), b = S(rij[i][0])
  return mix(rij[i - 1][1], rij[i][1], (t - a) / (b - a))
}

const beeld = (n: number) => `${FILM.map}${String(Math.min(FILM.aantal - 1, Math.round(S(n) / FILM.stap))).padStart(3, "0")}.webp`
const MENU: [string, L][] = [["/werk", { nl: "Werk", en: "Work" }], ["/prijzen", { nl: "Prijzen", en: "Prices" }], ["/kennismaken", { nl: "Kennismaken", en: "Get in touch" }]]

const project = (naam: string) => WERK.find((p) => p.href.endsWith(naam))!
const EIGEN: { bij: number; foto: Foto; href: string; naam: L }[] = [
  { bij: 10, foto: FOTOS.F11 as Foto, href: "/werk/vijverrenovatie", naam: { nl: "Beekloop, Elsloo", en: "Stream, Elsloo" } },
  { bij: 13, foto: FOTOS.F10 as Foto, href: "/werk/vijverrenovatie", naam: { nl: "Waterval, Elsloo", en: "Waterfall, Elsloo" } },
  { bij: 16, foto: project("terras-geulle").foto, href: "/werk/terras-geulle", naam: project("terras-geulle").naam },
  { bij: 18, foto: project("parkeerplaats-beek").foto, href: "/werk/parkeerplaats-beek", naam: project("parkeerplaats-beek").naam },
]
const DIAS: Dia[] = EIGEN.map((e) => ({ foto: e.foto, zin: e.naam }))

// Foto's: iNaturalist, CC0. Plek op de tafel in de maat van het vaste beeld (1600 x 904).
const PLANTEN: { foto: string; naam: L; x: number; y: number; r: number }[] = [
  { foto: "digitalis", naam: { nl: "Vingerhoedskruid", en: "Foxglove" }, x: 1690, y: -40, r: -3 },
  { foto: "lavandula", naam: { nl: "Lavendel", en: "Lavender" }, x: 2010, y: -50, r: 2 },
  { foto: "echinacea", naam: { nl: "Zonnehoed", en: "Coneflower" }, x: 2325, y: -30, r: -2 },
  { foto: "geranium", naam: { nl: "Ooievaarsbek", en: "Cranesbill" }, x: 1700, y: 420, r: 2 },
  { foto: "achillea", naam: { nl: "Duizendblad", en: "Yarrow" }, x: 2030, y: 400, r: -3 },
]

/** scrollweg vóór een onderdeel: zoveel als de film er sinds het vorige onderdeel nodig heeft */
const weg = (van: number, naar: number) => ({ "--weg": `${Math.round(Math.max(70, (S(naar) - S(van)) * WEG))}svh` }) as CSSProperties

function Deel({ bij, na, naam, kop, zin, link, licht, children }: { bij: number; na: number; naam: string; kop: L; zin?: L; link?: [string, L]; licht?: boolean; children?: ReactNode }) {
  return (
    <section className="tf-deel" data-bij={bij} data-waas={licht ? "licht" : "donker"} style={weg(na, bij)} aria-labelledby={`tf-${naam}`}>
      <div className="tf-tekst">
        <h2 id={`tf-${naam}`}><T t={kop} /><i aria-hidden>.</i></h2>
        {zin ? <p><T t={zin} /></p> : null}
        {link ? <Link href={link[0]} className="tf-link"><T t={link[1]} /> <Pijl richting="e" /></Link> : null}
        {children}
      </div>
    </section>
  )
}

export function TuinFilm() {
  const ref = useRef<HTMLDivElement>(null)
  const [dia, naarDia] = useState<number | null>(null)
  const [geluid, setGeluid] = useState(false)

  useEffect(() => {
    if (!geluid) return
    const wissel = () => pauze(document.hidden)
    document.addEventListener("visibilitychange", wissel)
    return () => document.removeEventListener("visibilitychange", wissel)
  }, [geluid])
  useEffect(() => () => { geluidUit(); zetKlank() }, [])

  useEffect(() => {
    const el = ref.current!
    const vast = el.querySelector<HTMLElement>(".tf-film")!
    const stil = vast.querySelector("img")!
    const delen = [...el.querySelectorAll<HTMLElement>("[data-bij]")]
    const vastBeeld = (d: HTMLElement) => Number(d.dataset.bij)
    const planten = el.querySelector<HTMLElement>(".tf-planten")!
    const lijsten = [...el.querySelectorAll<HTMLElement>(".tf-lijst")]
    /** linkerkant en breedte van het filmbeeld op het scherm, zoals het canvas het bijsnijdt */
    const vlak = (focus: number) => {
      const w = vast.clientWidth, h = vast.clientHeight, b = Math.max(w, (h * 848) / 480)
      return { w, h, b, links: Math.min(0, Math.max(w - b, w / 2 - b * focus)) }
    }
    /** zet lijst i op zijn plek in de tuin bij filmbeeld f; `kan` is hoeveel hij te zien mag zijn */
    const plaats = (i: number, f: number, focus: number, kan: number) => {
      const { van, pad } = LIJSTEN[i], tot = van + pad.length - 1
      const zicht = Math.min(kan, 1, Math.max(0, (f - van) / 5), Math.max(0, (tot - f) / 5))
      const n = Math.min(pad.length - 1.001, Math.max(0, f - van)), a = pad[Math.floor(n)], c = pad[Math.floor(n) + 1], m = n % 1
      const [x, y, br] = a.map((v, k) => v + (c[k] - v) * m)
      const { w, h, b, links } = vlak(focus), l = lijsten[i]
      // de maat hoort bij het vaste beeld: nooit breder dan het scherm en nooit boven de rand uit
      const vast0 = pad[Math.min(pad.length - 1, Math.round(S(EIGEN[i].bij) / FILM.stap) - van)], hoog = (h - (b * 480) / 848) / 2 + (vast0[1] * b * 480) / 848
      l.style.width = `${Math.min(vast0[2] * b, w * 0.8, (hoog - h * 0.07) / (EIGEN[i].foto.height / EIGEN[i].foto.width + 0.18))}px`
      l.style.transform = `translate(${(links + x * b).toFixed(1)}px, ${((h - (b * 480) / 848) / 2 + (y * b * 480) / 848).toFixed(1)}px) translate(-50%, -100%) scale(${(br / vast0[2]).toFixed(4)})`
      l.toggleAttribute("data-staat", zicht > 0.5)
      return zicht > 0.5
    }
    const past = () => el.style.setProperty("--tafel", String(Math.max(innerWidth / 1600, innerHeight / 904)))

    // minder beweging: per onderdeel één stil beeld
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      past()
      planten.dataset.ligt = ""
      addEventListener("resize", past)
      const kijk = new IntersectionObserver((r) => r.forEach((e) => {
        if (!e.isIntersecting) return
        const d = e.target as HTMLElement
        stil.src = beeld(vastBeeld(d))
        const focus = vast.clientWidth > vast.clientHeight ? 0.5 : tussen(FOCUS, S(vastBeeld(d)), (a, b, m) => a + (b - a) * m)
        stil.style.objectPosition = `${vlak(focus).links}px 50%`
        const nr = lijsten.findIndex((l) => d.contains(l))
        lijsten.forEach((_, i) => plaats(i, S(EIGEN[i].bij) / FILM.stap, focus, i === nr ? 1 : 0))
        vast.toggleAttribute("data-dim", nr >= 0)
        vast.style.setProperty("--donker", d.dataset.waas === "donker" ? "1" : "0")
        vast.style.setProperty("--licht-waas", d.dataset.waas === "licht" ? "1" : "0")
      }), { rootMargin: "-45% 0px" })
      for (const d of delen) kijk.observe(d)
      return () => { kijk.disconnect(); removeEventListener("resize", past) }
    }

    const doek = document.createElement("canvas")
    const film = maakVlucht(doek, false, FILM)
    if (!film) return
    stil.after(doek)

    let frame = 0, t = 0, breed = 0, stop = false, krast = 0
    let punten: [number, number][] = []
    const meet = () => {
      past()
      const max = document.documentElement.scrollHeight - innerHeight
      const klem = (y: number) => Math.min(max, Math.max(0, y))
      punten = []
      for (const d of delen) {
        const r = d.getBoundingClientRect(), t = S(vastBeeld(d))
        // blijft een onderdeel staan (de tafel), dan staat de film daar ook stil
        if (d.dataset.staat !== undefined) punten.push([klem(scrollY + r.top), t], [klem(scrollY + r.bottom - innerHeight), t])
        else punten.push([klem(scrollY + r.top + r.height / 2 - innerHeight / 2), t])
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

    // rondkijken met de muis: het beeld schuift een klein stukje mee
    const kijk = [0, 0], doel = [0, 0]
    const muis = (e: PointerEvent) => { if (e.pointerType === "mouse") { doel[0] = 0.5 - e.clientX / innerWidth; doel[1] = 0.5 - e.clientY / innerHeight } }
    addEventListener("pointermove", muis, { passive: true })

    const loop = () => {
      if (stop) return
      const wil = bij(scrollY)
      t += (wil - t) * 0.12
      // stilstaan is ook echt stil: alleen scrollen beweegt de film (Nick, 23 dec 2026)
      if (Math.abs(wil - t) < 0.004) t = wil
      const focus = doek.width > doek.height ? 0.5 : tussen(FOCUS, t, (a, b, m) => a + (b - a) * m)
      film.teken(t, focus)
      // bij een eigen foto wordt de tuin eromheen donker, zodat je naar het werk kijkt
      let dim = false
      lijsten.forEach((l, i) => {
        const r = l.parentElement!.getBoundingClientRect(), h = innerHeight
        const af = Math.max(r.top - h * 0.3, h * 0.7 - r.bottom, 0) / (h * 0.4)
        if (plaats(i, t / FILM.stap, focus, 1 - af)) dim = true
      })
      vast.toggleAttribute("data-dim", dim)
      planten.toggleAttribute("data-ligt", Math.abs(t - S(TAFEL)) < 0.12)
      kijk[0] += (doel[0] - kijk[0]) * 0.05
      kijk[1] += (doel[1] - kijk[1]) * 0.05
      el.style.setProperty("--mx", kijk[0].toFixed(4))
      el.style.setProperty("--my", kijk[1].toFixed(4))
      // het potlood hoor je alleen als het tekent (een fractie boven nul, zodat het geluid al klaarstaat)
      krast += (Math.min(1, Math.abs(wil - t) * 6) - krast) * 0.15
      const k = tussen(KLANK, t, meng)
      zetKlank([k[0], k[1], k[2], k[3], (k[4] ?? 0) * Math.max(krast, 0.001)])
      // de waas komt alleen op als er tekst in beeld staat, daartussen is de film vrij
      const midden = innerHeight / 2
      const waas = { donker: 0, licht: 0 }
      for (const d of delen) {
        const soort = d.dataset.waas as "donker" | "licht" | undefined
        if (!soort) continue
        const r = d.querySelector(".tf-tekst")!.getBoundingClientRect()
        const af = r.top > midden ? r.top - midden : r.bottom < midden ? midden - r.bottom : 0
        waas[soort] = Math.max(waas[soort], Math.min(1, Math.max(0, 1.8 - (1.8 * af) / (innerHeight * 0.75))))
      }
      vast.style.setProperty("--donker", waas.donker.toFixed(3))
      vast.style.setProperty("--licht-waas", waas.licht.toFixed(3))
      frame = requestAnimationFrame(loop)
    }
    const kijker = new ResizeObserver(meet)
    kijker.observe(el)
    kijker.observe(doek)
    meet()
    t = bij(scrollY)
    void film.laad(() => { doek.dataset.klaar = "" })
    frame = requestAnimationFrame(loop)
    return () => { stop = true; cancelAnimationFrame(frame); removeEventListener("pointermove", muis); kijker.disconnect(); film.stop(); doek.remove() }
  }, [])

  const foto = (i: number, na: number) => {
    const e = EIGEN[i]
    return (
      <figure className="tf-deel tf-eigen" data-bij={e.bij} data-staat style={weg(na, e.bij)}>
        <button type="button" className="tf-lijst" onClick={() => naarDia(i)} onFocus={(v) => { if (v.currentTarget.matches(":focus-visible")) v.currentTarget.parentElement!.scrollIntoView({ block: "center" }) }}>
          <span className="tf-foto" style={{ aspectRatio: `${e.foto.width} / ${e.foto.height}` }}><Image src={e.foto.src} alt={e.foto.alt} fill sizes="(min-width: 768px) 40vw, 80vw" /></span>
        </button>
        <figcaption><Link href={e.href} className="tf-link"><T t={e.naam} /> <Pijl richting="e" /></Link></figcaption>
      </figure>
    )
  }

  return (
    <div ref={ref} className="tf">
      <TraagScrollen />
      <div className="tf-film" aria-hidden>
        {/* eslint-disable-next-line @next/next/no-img-element -- het eerste filmbeeld, al op maat */}
        <img src={beeld(1)} alt="" fetchPriority="high" />
        <div className="tf-dim" />
      </div>

      <header className="tf-kop">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <Link href="/" className="tf-logo"><img src="/brand/woordmerk-primair-antraciet.svg" alt="GRØNN Studio" /></Link>
        <nav aria-label="Menu">
          {MENU.map(([href, naam]) => <Link key={href} href={href}><T t={naam} /></Link>)}
        </nav>
      </header>
      <button type="button" className="tf-geluid" aria-pressed={geluid} onClick={() => { if (geluid) geluidUit(); else void geluidAan(); setGeluid(!geluid) }}>
        <T t={geluid ? { nl: "Geluid uit", en: "Sound off" } : { nl: "Geluid aan", en: "Sound on" }} />
      </button>

      <section className="tf-deel tf-opening" data-bij={1} data-waas="licht">
        <div className="tf-tekst">
          <h1><T t={{ nl: "Natuurlijke tuinen en vijvers", en: "Natural gardens and ponds" }} /><i aria-hidden>.</i></h1>
          <p><T t={{ nl: "Ik ontwerp, maak en onderhoud ze voor huiseigenaren in Stein en omgeving.", en: "I design, build and maintain them for homeowners in and around Stein." }} /></p>
        </div>
      </section>

      <Deel naam="plan" bij={2} na={1} licht kop={{ nl: "Eerst een plan", en: "A plan first" }} zin={{ nl: "Ik kom kijken en teken wat er kan op jouw plek.", en: "I come and look, and draw what is possible in your place." }} />
      <Deel naam="grond" bij={4.6} na={2} kop={{ nl: "Dan begint het werk", en: "Then the work begins" }} zin={{ nl: "Van kale grond naar een tuin waar je doorheen loopt.", en: "From bare ground to a garden you walk through." }} />
      <Deel naam="tuinen" bij={9} na={4.6} kop={{ nl: "Tuinen", en: "Gardens" }} zin={{ nl: "Volle borders, natuursteen en een pad dat je er rustig doorheen brengt.", en: "Full borders, natural stone and a path that leads you through at your own pace." }} link={["/werk#tuinen", { nl: "Bekijk tuinen", en: "See gardens" }]} />
      {foto(0, 9)}
      <Deel naam="vijvers" bij={12} na={10} kop={{ nl: "Vijvers", en: "Ponds" }} zin={{ nl: "Een nieuwe vijver, een renovatie of vast onderhoud, zodat het water helder blijft.", en: "A new pond, a renovation or regular maintenance, so the water stays clear." }} link={["/werk#vijvers", { nl: "Bekijk vijvers", en: "See ponds" }]} />
      {foto(1, 12)}
      {foto(2, 13)}

      <section className="tf-deel tf-tafel" data-bij={TAFEL} data-staat style={weg(16, TAFEL)} aria-labelledby="tf-planten">
        <div className="tf-blad">
          <ul className="tf-planten" tabIndex={0} aria-labelledby="tf-planten">
            {PLANTEN.map((p, i) => (
              <li key={p.foto} style={{ "--x": `${p.x}px`, "--y": `${p.y}px`, "--r": `${p.r}deg`, "--i": i } as CSSProperties}>
                <span><Image src={`/tuinfilm-planten/${p.foto}.webp`} alt="" width={480} height={360} /><b><T t={p.naam} /></b></span>
              </li>
            ))}
          </ul>
          <div className="tf-tekst">
            <h2 id="tf-planten"><T t={{ nl: "De planten erbij", en: "With the plants" }} /><i aria-hidden>.</i></h2>
          </div>
        </div>
      </section>

      <Deel naam="prijs" bij={17.8} na={TAFEL} kop={{ nl: "Een vaste prijs vooraf", en: "A fixed price upfront" }} zin={{ nl: "Onder het plan staat één prijs. Daarna weet je waar je aan toe bent.", en: "There is one price under the plan. Then you know where you stand." }} link={["/prijzen", { nl: "Bekijk de prijzen", en: "See the prices" }]} />
      {foto(3, 17.8)}

      <Deel naam="avond" bij={LAMPEN} na={18} kop={{ nl: "Ook als het donker wordt", en: "After dark too" }}>
        <button type="button" className="tf-knop" onClick={() => document.getElementById("tf-lampen")!.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })}><T t={{ nl: "Doe de lampen aan", en: "Turn on the lights" }} /></button>
      </Deel>
      <div id="tf-lampen" className="tf-punt" data-bij={20} style={weg(LAMPEN, 20)} />

      <section className="tf-deel tf-slot" data-bij={21} data-waas="donker" style={weg(20, 21)} aria-labelledby="tf-contact">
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
      <Diashow dias={DIAS} open={dia} naar={naarDia} />
    </div>
  )
}
