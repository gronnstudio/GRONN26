"use client"

import { useEffect, useRef, type ReactNode } from "react"
import { maakReis, type Scene } from "./reis-gl"
import { meng, zetKlank, type Mix } from "./klank"
import "./reis-opening.css"

// De opening van de pagina's in 3D (Nick, 22 dec 2026: "Elke pagina een eigen
// scène"). Zelfde techniek als de voorpagina (reis-gl.ts), maar kort: de kop staat er meteen,
// scrollen vliegt de camera naar voren en daarna begint de pagina zelf. Werk en Journaal
// hebben twee scènes: vijver en tuin, herfst en winter. Zonder WebGL of bij minder beweging blijft het
// eerste beeld gewoon staan, zonder extra scrollweg. AI-beelden, dus er mag tekst over.

const SCENES = {
  vijver: { beeld: 10, midden: 0.62, doel: [0.65, 0.55], vlucht: 0.4 },
  poort: { beeld: 11, midden: 0.64, doel: [0.64, 0.2], vlucht: 0.26 },
  werkplaats: { beeld: 12, midden: 0.68, doel: [0.69, 0.14], vlucht: 0.32 },
  materiaal: { beeld: 13, midden: 0.62, doel: [0.64, 0.45], vlucht: 0.36 },
  terras: { beeld: 14, midden: 0.68, doel: [0.68, 0.45], vlucht: 0.36 },
  kas: { beeld: 15, midden: 0.62, doel: [0.625, 0.5], vlucht: 0.42 },
  uitgraven: { beeld: 16, midden: 0.62, doel: [0.62, 0.5], vlucht: 0.36 },
  beekloop: { beeld: 17, midden: 0.62, doel: [0.62, 0.4], vlucht: 0.42 },
  herfst: { beeld: 18, midden: 0.6, doel: [0.62, 0.5], vlucht: 0.2 },
  winter: { beeld: 19, midden: 0.6, doel: [0.62, 0.5], vlucht: 0.2 },
  lente: { beeld: 20, midden: 0.6, doel: [0.62, 0.5], vlucht: 0.36 },
} satisfies Record<string, Scene>
/** wat je hoort, als de bezoeker het geluid aanzet: vogels, water, onder water, avond */
const KLANK: Partial<Record<keyof typeof SCENES, Mix>> = { vijver: [0.4, 0.75, 0, 0], beekloop: [0.4, 0.75, 0, 0], herfst: [0.25, 0.35, 0, 0], winter: [0.1, 0.35, 0, 0], lente: [0.6, 0.35, 0, 0], uitgraven: [0.5, 0.15, 0, 0] }
const GEWOON: Mix = [0.5, 0.1, 0, 0]

const tussen = (x: number, a: number, b: number) => Math.min(1, Math.max(0, (x - a) / (b - a)))
const zacht = (x: number) => x * x * (3 - 2 * x)

export function ReisOpening({ scenes, children }: { scenes: (keyof typeof SCENES)[]; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null)
  const rij = scenes.join(" ")
  const eerste = SCENES[scenes[0]].beeld

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const html = document.documentElement
    const minder = matchMedia("(prefers-reduced-motion: reduce)")
    const lijst = rij.split(" ").map((n) => SCENES[n as keyof typeof SCENES])
    const klank = rij.split(" ").map((n) => KLANK[n as keyof typeof SCENES] ?? GEWOON)
    zetKlank(klank[0])
    let stop: (() => void) | undefined

    const start = () => {
      const telefoon = innerWidth < 768 && innerHeight > innerWidth
      // een nieuw canvas per start: een losgelaten WebGL-context komt niet terug
      const doek = document.createElement("canvas")
      doek.className = "ro-doek"
      doek.setAttribute("aria-hidden", "true")
      const reis = maakReis(doek, lijst, [rij === "herfst winter" ? "vijver" : "zacht"], telefoon)
      if (!reis) return
      el.querySelector(".ro-plak")!.prepend(doek)
      el.dataset.aan = ""

      let weg = false, frame = 0, plek = -1, vorige = 0, scherpte = 1, traag = 0, zichtbaar = false
      const maat = () => {
        const b = doek.clientWidth, h = doek.clientHeight
        const d = Math.min(devicePixelRatio || 1, 2, Math.sqrt(1.7e6 / Math.max(1, b * h))) * scherpte
        reis.maat(Math.round(b * d), Math.round(h * d))
      }
      const zet = (nu: number) => {
        frame = 0
        if (weg || !zichtbaar) return
        const duur = nu - vorige
        const dt = Math.min(100, duur)
        vorige = nu
        // 0 = bovenaan, 1 = de opening schuift net weg
        const doel = tussen(-el.getBoundingClientRect().top, 0, Math.max(1, el.clientHeight - innerHeight))
        plek = plek < 0 ? doel : plek + (doel - plek) * (1 - Math.exp(-dt / 220))
        // heel trage beelden (boven 60 ms) tellen zwaarder en mogen ook lager uitkomen
        if (duur > 26 && duur < 1500) traag += duur > 60 ? 6 : 1
        else traag = Math.max(0, traag - 1)
        if (traag > 24 && scherpte > (duur > 60 ? 0.35 : 0.6)) { scherpte *= 0.8; traag = 0; maat() }
        const tijd = (nu / 1000) % 600
        const zij: [number, number] = [Math.sin(tijd * 0.35) * 0.007, Math.cos(tijd * 0.27) * 0.004]
        const twee = lijst.length > 1 && reis.klaar(1)
        const m = twee ? zacht(tussen(plek, 0.25, 0.8)) : 0
        zetKlank(meng(klank[0], klank[1] ?? klank[0], m))
        if (m >= 1) reis.teken(1, 0, tussen(plek, 0.25, 1), 0, tijd, zij)
        else reis.teken(0, m, lijst.length > 1 ? tussen(plek, 0, 0.8) : plek, tussen(plek, 0.25, 1), tijd, zij)
        frame = requestAnimationFrame(zet)
      }
      const kijk = new IntersectionObserver(([e]) => {
        zichtbaar = e.isIntersecting
        if (zichtbaar && !frame && !weg) { vorige = performance.now(); frame = requestAnimationFrame(zet) }
      })
      const opVerlies = (e: Event) => { e.preventDefault(); stop?.(); stop = undefined }

      maat()
      const maatKijker = new ResizeObserver(maat)
      maatKijker.observe(doek)
      doek.addEventListener("webglcontextlost", opVerlies)
      void (async () => {
        await reis.laad(0).catch(() => {})
        if (weg || !reis.klaar(0)) return
        el.dataset.klaar = ""
        kijk.observe(el)
        if (lijst.length > 1) await reis.laad(1).catch(() => {})
      })()

      stop = () => {
        weg = true
        cancelAnimationFrame(frame)
        kijk.disconnect()
        maatKijker.disconnect()
        doek.removeEventListener("webglcontextlost", opVerlies)
        reis.stop()
        doek.remove()
        delete el.dataset.aan
        delete el.dataset.klaar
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
      zetKlank()
      kijkHtml.disconnect()
      minder.removeEventListener("change", wissel)
      stop?.()
      stop = undefined
    }
  }, [rij])

  return (
    <section ref={ref} className="ro" style={{ "--scenes": scenes.length } as React.CSSProperties} aria-labelledby="pagina-titel" data-opening>
      <div className="ro-plak">
        <picture className="ro-stil">
          <source media="(max-width: 767px) and (orientation: portrait)" srcSet={`/reis/t${eerste}.webp`} />
          <img src={`/reis/b${eerste}.webp`} alt="" fetchPriority="high" decoding="async" />
        </picture>
        {children}
      </div>
    </section>
  )
}
