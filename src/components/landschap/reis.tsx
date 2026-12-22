"use client"

import { useEffect, useRef, type ReactNode } from "react"
import { maakReis, type Overgang, type Scene } from "./reis-gl"
import { meng, zetKlank, type Mix } from "./klank"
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
/** wat je hoort per scène, als de bezoeker het geluid aanzet (klank.ts) */
const KLANK: Mix[] = [[0.35, 0.05, 0, 0], [0.35, 0.05, 0, 0], [0.5, 0.35, 0, 0], [0.35, 0.85, 0, 0], [0, 0, 0.9, 0], [0.6, 0.3, 0, 0], [0.6, 0.2, 0, 0], [0, 0.35, 0, 0.7]]
/** het beeld per hoofdstuk als er geen camera is */
const STIL = [2, 2, 3, 4, 5, 6, 7]

const tussen = (x: number, a: number, b: number) => Math.min(1, Math.max(0, (x - a) / (b - a)))
const zacht = (x: number) => x * x * (3 - 2 * x)

export function Reis({ hoofdstukken }: { hoofdstukken: ReactNode[] }) {
  const ref = useRef<HTMLDivElement>(null)
  const doekRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const el = ref.current, doek = doekRef.current
    if (!el || !doek) return
    const html = document.documentElement
    const minder = matchMedia("(prefers-reduced-motion: reduce)")
    const delen = [...el.querySelectorAll<HTMLElement>(".rs-deel")]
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
      // de voet schuift aan het eind over de avondtuin heen; zijn hoogte telt niet mee als scrollweg
      const voet = document.querySelector<HTMLElement>(".ls-voet")
      let voetHoog = 0
      const meetVoet = () => {
        voetHoog = voet?.getBoundingClientRect().height ?? 0
        el.style.setProperty("--voet", `${voetHoog}px`)
      }
      const scherm = () => Math.max(1, (el.clientHeight - voetHoog) / (EINDE + 1))
      const doelPlek = () => -el.getBoundingClientRect().top / scherm()
      const zet = (nu: number) => {
        frame = 0
        if (weg || !zichtbaar) return
        const duur = nu - vorige
        const dt = Math.min(100, duur)
        vorige = nu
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
        const y = n ? HOOFDSTUKKEN[n][0] + 0.4 : 0
        scrollTo({ top: scrollY + el.getBoundingClientRect().top + y * scherm(), behavior: "instant" })
      }
      const opVerlies = (e: Event) => { e.preventDefault(); stop?.(); stop = undefined }

      maat()
      const maatKijker = new ResizeObserver(maat)
      maatKijker.observe(vers)
      meetVoet()
      const voetKijker = new ResizeObserver(meetVoet)
      if (voet) voetKijker.observe(voet)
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
