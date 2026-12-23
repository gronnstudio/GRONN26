"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"
import { useTaal } from "@/components/taal-klant"
import type { L } from "@/lib/i18n"
import { maakReis, type Overgang, type Scene } from "./reis-gl"
import { meng, zetKlank, type Mix } from "./klank"
import "./geluid.css"
import "./reis.css"

// De hele voorpagina als één 3D-reis (Nick, 22 dec 2026: "Je zou een 3D animatie website maken
// niet alleen een hero" en "begin helemaal opnieuw"): van tekening naar tuin, langs het water,
// eronder, over het pad, naar de ontwerptafel en de avond. Acht beelden met een dieptekaart op
// één WebGL-canvas (reis-gl.ts); scrollen stuurt de camera, het water stroomt altijd door.
// Zonder WebGL of bij minder beweging: dezelfde hoofdstukken onder elkaar met een stil beeld.
// AI-beelden, geen eigen werk, dus er mag tekst over.

const SCENES: Scene[] = [
  { midden: 0.6, doel: [0.6, 0.55], vlucht: 0.06 }, // tekening
  { midden: 0.6, doel: [0.6, 0.55], vlucht: 0.06 }, // wit model
  { midden: 0.6, doel: [0.62, 0.5], vlucht: 0.42 }, // tuin
  { midden: 0.58, doel: [0.6, 0.62], vlucht: 0.4 }, // laag over het water
  { midden: 0.63, doel: [0.5, 0.52], vlucht: 0.34 }, // onder water
  { midden: 0.57, doel: [0.57, 0.42], vlucht: 0.42 }, // tuinpad
  { midden: 0.49, doel: [0.5, 0.66], vlucht: 0.42 }, // ontwerptafel
  { midden: 0.6, doel: [0.62, 0.5], vlucht: 0.22 }, // avond
]
const OVERGANGEN: Overgang[] = ["vijver", "vijver", "zacht", "stijgt", "zakt", "zacht", "zacht"]
// scrollweg in schermen: de overgang van scène i naar i + 1 loopt van [i][0] tot [i][1]
const WEG: [number, number][] = [[0.25, 1.05], [1.15, 1.95], [2.7, 3.8], [4.5, 5.2], [6.1, 6.8], [7.5, 8.6], [9.4, 10.5]]
const EINDE = 11.3
/** waar elk hoofdstuk in beeld staat: begin en eind, met een korte overvloei */
const HOOFDSTUKKEN: [number, number][] = [[-1, 0.4], [1.95, 2.95], [3.6, 4.55], [5.25, 6.1], [6.85, 7.75], [8.45, 9.65], [10.55, 11.5]]
/** de rondjes rechts: naam en de plek waar het hoofdstuk stilstaat (naar olivar.cat, Nick koos dit op 22 dec 2026) */
const RONDJES: { naam: L; plek: number }[] = [
  { naam: { nl: "Begin", en: "Start" }, plek: 0 },
  { naam: { nl: "De tuin", en: "The garden" }, plek: 2.4 },
  { naam: { nl: "Vijvers & water", en: "Ponds & water" }, plek: 4.1 },
  { naam: { nl: "Werk mét de natuur", en: "Work with nature" }, plek: 5.7 },
  { naam: { nl: "Tuinen & renovatie", en: "Gardens & renovation" }, plek: 7.3 },
  { naam: { nl: "Ontwerp & advies", en: "Design & advice" }, plek: 9.05 },
  { naam: { nl: "Kennismaken", en: "Get in touch" }, plek: 11.2 },
]
/** vanzelf afspelen: schermen per seconde, de hele reis duurt zo bijna een minuut */
const AFSPELEN = 0.2
/** wat je hoort per scène, als de bezoeker het geluid aanzet (klank.ts) */
const KLANK: Mix[] = [[0.35, 0.05, 0, 0], [0.35, 0.05, 0, 0], [0.5, 0.35, 0, 0], [0.35, 0.85, 0, 0], [0, 0, 0.9, 0], [0.6, 0.3, 0, 0], [0.6, 0.2, 0, 0], [0, 0.35, 0, 0.7]]
/** het beeld per hoofdstuk als er geen camera is */
const STIL = [2, 2, 3, 4, 5, 6, 7]

const tussen = (x: number, a: number, b: number) => Math.min(1, Math.max(0, (x - a) / (b - a)))
const zacht = (x: number) => x * x * (3 - 2 * x)

export function Reis({ hoofdstukken }: { hoofdstukken: ReactNode[] }) {
  const ref = useRef<HTMLDivElement>(null)
  const doekRef = useRef<HTMLCanvasElement>(null)
  const speelRef = useRef<HTMLButtonElement>(null)
  const stuur = useRef<{ speel: () => void; stop: () => void; naar: (plek: number) => void } | null>(null)
  const [speelt, setSpeelt] = useState(false)
  const en = useTaal() === "en"

  useEffect(() => {
    const el = ref.current, doek = doekRef.current
    if (!el || !doek) return
    const html = document.documentElement
    const minder = matchMedia("(prefers-reduced-motion: reduce)")
    const delen = [...el.querySelectorAll<HTMLElement>(".rs-deel")]
    const rondjes = [...el.querySelectorAll<HTMLElement>(".rs-rondje")]
    let stop: (() => void) | undefined

    const start = () => {
      const telefoon = innerWidth < 768 && innerHeight > innerWidth
      // een nieuw canvas per start: een losgelaten WebGL-context komt niet terug
      const vers = doek.cloneNode() as HTMLCanvasElement
      el.querySelector("canvas")!.replaceWith(vers)
      const reis = maakReis(vers, SCENES, OVERGANGEN, telefoon)
      if (!reis) return
      el.dataset.aan = ""
      el.style.setProperty("--schermen", String(EINDE + 1))

      let weg = false, frame = 0, plek = -1, vorige = 0, scherpte = 1, traag = 0, zichtbaar = true
      const maat = () => {
        // hooguit 1,7 miljoen pixels; op een trager toestel stapt de scherpte vanzelf terug
        const b = vers.clientWidth, h = vers.clientHeight
        const d = Math.min(devicePixelRatio || 1, 2, Math.sqrt(1.7e6 / Math.max(1, b * h))) * scherpte
        reis.maat(Math.round(b * d), Math.round(h * d))
      }
      // het vel met werk en diensten en de voet schuiven aan het eind over de avondtuin heen;
      // hun hoogte telt niet mee als scrollweg
      const vel = document.querySelector<HTMLElement>(".nr")
      const overheen = [vel, document.querySelector<HTMLElement>(".ls-voet")].filter((x) => x !== null)
      let voetHoog = 0
      const meetVoet = () => {
        voetHoog = overheen.reduce((h, x) => h + x.getBoundingClientRect().height, 0)
        el.style.setProperty("--voet", `${voetHoog}px`)
      }
      const scherm = () => Math.max(1, (el.clientHeight - voetHoog) / (EINDE + 1))
      const doelPlek = () => -el.getBoundingClientRect().top / scherm()
      // een rit scrolt de pagina zelf: de hele reis afspelen, of naar een hoofdstuk vliegen
      let rit: { van: number; naar: number; duur: number; tijd: number; vlak: boolean; top: number } | undefined
      const klaarMetRit = () => { rit = undefined; setSpeelt(false) }
      const begin = (naar: number, duur: number, vlak: boolean) => {
        rit = { van: Math.min(EINDE + 1, Math.max(0, doelPlek())), naar, duur, tijd: 0, vlak, top: scrollY }
        setSpeelt(vlak)
        wek()
      }
      const rijd = (dt: number) => {
        if (!rit) return
        // scrolt er iets anders (schuifbalk, terug naar boven), dan is de bezoeker de baas
        if (Math.abs(scrollY - rit.top) > 4) return klaarMetRit()
        rit.tijd += dt
        const t = Math.min(1, rit.tijd / rit.duur)
        const p = rit.van + (rit.naar - rit.van) * (rit.vlak ? t : zacht(t))
        scrollTo({ top: scrollY + el.getBoundingClientRect().top + p * scherm(), behavior: "instant" })
        rit.top = scrollY
        if (t >= 1) klaarMetRit()
      }
      const zelf = (e: Event) => {
        if (!rit || (e.target as Element | null)?.closest?.(".rs-speel, .geluid")) return
        if (e instanceof KeyboardEvent && !/^(Arrow|Page|Home|End|Tab|Escape| )/.test(e.key)) return
        klaarMetRit()
      }
      const zet = (nu: number) => {
        frame = 0
        if (weg || !zichtbaar) return
        const duur = nu - vorige
        const dt = Math.min(100, duur)
        vorige = nu
        rijd(dt)
        // ligt het vel over het hele scherm, dan hoeft er niets getekend te worden
        const v = vel?.getBoundingClientRect()
        if (v && v.top <= 0 && v.bottom >= innerHeight) { traag = 0; frame = requestAnimationFrame(zet); return }
        const doel = Math.min(EINDE + 1, Math.max(0, doelPlek()))
        // de camera loopt zacht achter de scroll aan, zo zijn schokjes van de vinger weg
        plek = plek < 0 || Math.abs(doel - plek) > 3 ? doel : plek + (doel - plek) * (1 - Math.exp(-dt / 220))

        // heel trage beelden (boven 60 ms) tellen zwaarder en mogen ook lager uitkomen
        if (duur > 26 && duur < 1500) traag += duur > 60 ? 6 : 1
        else traag = Math.max(0, traag - 1)
        if (traag > 24 && scherpte > (duur > 60 ? 0.35 : 0.6)) { scherpte *= 0.8; traag = 0; maat() }

        let i = 0
        while (i < WEG.length && plek >= WEG[i][1]) i++
        while (i > 0 && !reis.klaar(i)) i--
        const m = i < WEG.length ? zacht(tussen(plek, WEG[i][0], WEG[i][1])) : 0
        // de camera van een scène loopt van het begin van zijn opkomst tot het eind van zijn vertrek
        const vaart = (s: number) => tussen(plek, s ? WEG[s - 1][0] : 0, s < WEG.length ? WEG[s][1] : EINDE + 1)
        const tijd = (nu / 1000) % 600
        reis.teken(i, m, vaart(i), vaart(Math.min(i + 1, SCENES.length - 1)), tijd, [Math.sin(tijd * 0.35) * 0.007, Math.cos(tijd * 0.27) * 0.004])

        zetKlank(meng(KLANK[i], KLANK[Math.min(i + 1, KLANK.length - 1)], m))

        let waas = tussen(plek, EINDE, EINDE + 0.2)
        delen.forEach((d, n) => {
          const [van, tot] = HOOFDSTUKKEN[n]
          const o = Math.min(tussen(plek, van, van + 0.22), 1 - tussen(plek, tot - 0.22, tot))
          d.style.opacity = o.toFixed(3)
          d.style.translate = `0 ${((plek < (van + tot) / 2 ? 1 : -1) * (1 - o) * 24).toFixed(1)}px`
          d.toggleAttribute("data-weg", o < 0.5)
          if (n) waas = Math.max(waas, o)
        })
        el.style.setProperty("--licht", tussen(plek, 0.1, 0.4).toFixed(3))
        el.style.setProperty("--waas", waas.toFixed(3))
        const hier = HOOFDSTUKKEN.findLastIndex(([van], n) => !n || plek >= van)
        rondjes.forEach((r, n) => { if (n === hier) r.setAttribute("aria-current", "true"); else r.removeAttribute("aria-current") })
        speelRef.current?.toggleAttribute("data-klein", plek > 0.1)
        el.toggleAttribute("data-voet", plek > EINDE + 0.15)
        html.classList.toggle("dock-later", plek < 0.3)
        frame = requestAnimationFrame(zet)
      }
      const wek = () => { if (!frame && !weg) { vorige = performance.now(); frame = requestAnimationFrame(zet) } }

      const kijk = new IntersectionObserver(([e]) => {
        zichtbaar = e.isIntersecting
        if (zichtbaar) wek()
        else html.classList.remove("dock-later")
      })
      const naarFocus = (e: FocusEvent) => {
        const n = delen.findIndex((d) => d.contains(e.target as Node))
        if (n < 0 || !delen[n].hasAttribute("data-weg")) return
        klaarMetRit()
        const y = n ? HOOFDSTUKKEN[n][0] + 0.4 : 0
        scrollTo({ top: scrollY + el.getBoundingClientRect().top + y * scherm(), behavior: "instant" })
      }
      const opVerlies = (e: Event) => { e.preventDefault(); stop?.(); stop = undefined }

      const ZELF = ["wheel", "touchstart", "keydown"] as const
      for (const s of ZELF) addEventListener(s, zelf, { passive: true })
      stuur.current = {
        speel: () => {
          if (doelPlek() > EINDE - 0.4) scrollTo({ top: 0, behavior: "instant" })
          begin(EINDE, ((EINDE - Math.max(0, doelPlek())) / AFSPELEN) * 1000, true)
        },
        stop: klaarMetRit,
        naar: (p) => begin(p, 900 + Math.min(2400, Math.abs(p - doelPlek()) * 350), false),
      }

      maat()
      const maatKijker = new ResizeObserver(maat)
      maatKijker.observe(vers)
      meetVoet()
      const voetKijker = new ResizeObserver(meetVoet)
      overheen.forEach((x) => voetKijker.observe(x))
      vers.addEventListener("webglcontextlost", opVerlies)
      el.addEventListener("focusin", naarFocus)
      void (async () => {
        // het beeld waar je bent eerst, daarna de rest een voor een
        let eerst = 0
        while (eerst < WEG.length && doelPlek() >= WEG[eerst][1]) eerst++
        await reis.laad(eerst).catch(() => {})
        if (weg) return
        el.dataset.klaar = ""
        kijk.observe(el)
        for (let i = 0; i < SCENES.length && !weg; i++) if (i !== eerst) await reis.laad(i).catch(() => {})
      })()

      stop = () => {
        weg = true
        cancelAnimationFrame(frame)
        klaarMetRit()
        stuur.current = null
        for (const s of ZELF) removeEventListener(s, zelf)
        kijk.disconnect()
        maatKijker.disconnect()
        voetKijker.disconnect()
        zetKlank()
        vers.removeEventListener("webglcontextlost", opVerlies)
        el.removeEventListener("focusin", naarFocus)
        html.classList.remove("dock-later")
        reis.stop()
        delete el.dataset.aan
        delete el.dataset.klaar
        for (const d of delen) { d.style.opacity = ""; d.style.translate = ""; d.removeAttribute("data-weg") }
      }
    }
    const wissel = () => {
      const stil = html.classList.contains("stil") || minder.matches
      if (stil && stop) { stop(); stop = undefined }
      else if (!stil && !stop) start()
    }
    wissel()
    const kijkHtml = new MutationObserver(wissel) // Weergave → minder beweging
    kijkHtml.observe(html, { attributes: true, attributeFilter: ["class"] })
    minder.addEventListener("change", wissel)
    return () => {
      kijkHtml.disconnect()
      minder.removeEventListener("change", wissel)
      stop?.()
      stop = undefined
    }
  }, [])

  return (
    <div ref={ref} className="rs">
      <div className="rs-plak">
        <canvas ref={doekRef} className="rs-doek" aria-hidden />
        <div className="rs-waas" aria-hidden />
        <button ref={speelRef} type="button" className="geluid rs-speel" onClick={() => (speelt ? stuur.current?.stop() : stuur.current?.speel())}>
          <svg viewBox="0 0 16 16" width="14" height="14" fill="currentColor" aria-hidden><path d={speelt ? "M3 2h3.5v12H3zM9.5 2H13v12H9.5z" : "M3.5 1.5v13l10.5-6.5z"} /></svg>
          <span className="geluid-naam">{speelt ? (en ? "Pause" : "Pauze") : en ? "Play the journey" : "Speel de reis af"}</span>
        </button>
        <nav className="rs-rondjes" aria-label={en ? "Chapters" : "Hoofdstukken"}>
          {RONDJES.map((r, i) => (
            <button key={r.plek} type="button" className="rs-rondje" onClick={() => stuur.current?.naar(r.plek)}>
              {/* eslint-disable-next-line @next/next/no-img-element -- 36px, al op maat */}
              <img src={`/reis/k${i}.webp`} alt="" width={36} height={36} loading="lazy" decoding="async" />
              <span>{en ? r.naam.en : r.naam.nl}</span>
            </button>
          ))}
        </nav>
        {hoofdstukken.map((h, i) => (
          <section key={i} className="rs-deel">
            <picture className="rs-stil">
              <source media="(max-width: 767px) and (orientation: portrait)" srcSet={`/reis/t${STIL[i]}.webp`} />
              <img src={`/reis/b${STIL[i]}.webp`} alt="" loading="lazy" decoding="async" />
            </picture>
            <div className="rs-tekst ink-uit">{h}</div>
          </section>
        ))}
      </div>
    </div>
  )
}
