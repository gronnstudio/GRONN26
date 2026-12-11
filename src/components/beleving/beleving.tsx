"use client"

import { useEffect, useRef, useState } from "react"
import { NAMEN, SOORTEN, type Soort } from "./objecten"
import "./beleving.css"

// De 3D-laag en de koppen die regel voor regel omhoog schuiven, alleen op de
// voorpagina (Nick, 8 dec 2026, naar het voorbeeld van desteinsemeent.nl).
// three.js komt pas binnen als de pagina er staat, en niet bij: de Tuinplan-
// weergave, een zuinige verbinding of een toestel zonder WebGL2. Bij minder
// beweging staat alles stil op zijn plek en schuiven de koppen niet.
// Op de preview kies je het object met ?object=lelie|druppel|blad|steen; de
// keuzeknoppen staan alleen buiten gronn.studio. Live staat het gekozen object.
const LIVE: Soort = "lelie"
const isLive = () => /(^|\.)gronn\.studio$|greunstudio\.nl$/.test(location.hostname)
const gekozen = (): Soort => {
  const q = new URLSearchParams(location.search).get("object") as Soort | null
  return !isLive() && q && SOORTEN.includes(q) ? q : LIVE
}

export function Beleving() {
  const houder = useRef<HTMLDivElement>(null)
  const [kiezer, setKiezer] = useState<Soort | null>(null)

  useEffect(() => {
    const html = document.documentElement
    const stil = () => html.classList.contains("stil") || matchMedia("(prefers-reduced-motion: reduce)").matches
    const zuinig = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData
    const kanGl = (() => {
      try { return !!document.createElement("canvas").getContext("webgl2") } catch { return false }
    })()
    if (html.classList.contains("plan") || zuinig || !kanGl || !houder.current) return

    const bed = { stand: "top", stil: stil(), pointer: [0, 0] as [number, number] }
    let stop: (() => void) | undefined
    let weg = false

    // welke sectie het midden van het scherm vult
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => {
        if (!e.isIntersecting) return
        const el = e.target as HTMLElement
        bed.stand = el.dataset.blStand!
      }),
      { rootMargin: "-48% 0px -48% 0px" },
    )

    const muis = (e: PointerEvent) => { bed.pointer = [(e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1] }
    const beweging = new MutationObserver(() => (bed.stil = stil()))
    beweging.observe(html, { attributes: true, attributeFilter: ["class"] })

    const begin = async () => {
      const { start, SECTIES } = await import("./scene")
      if (weg || !houder.current) return
      SECTIES.forEach(([sel, stand]) => {
        const el = document.querySelector<HTMLElement>(`.ls ${sel}`)
        if (el) { el.dataset.blStand = stand; io.observe(el) }
      })
      html.classList.add("beleving")
      addEventListener("pointermove", muis, { passive: true })
      try {
        stop = await start(houder.current, bed, document.querySelector<HTMLElement>(".bl-rand"), gekozen())
      } catch {
        html.classList.remove("beleving")
      }
      if (weg) stop?.()
    }
    const wacht = window.setTimeout(() => void begin(), 400)
    if (!isLive()) setTimeout(() => setKiezer(gekozen()))

    return () => {
      weg = true
      clearTimeout(wacht)
      io.disconnect()
      beweging.disconnect()
      removeEventListener("pointermove", muis)
      html.classList.remove("beleving")
      stop?.()
    }
  }, [])

  return (
    <>
      {/* één doorlopende achtergrond: een paar zachte gloedvlekken die blijven staan */}
      <div ref={houder} className="bl-podium" aria-hidden />
      {kiezer && (
        <nav className="bl-kiezer" aria-label="Object kiezen (alleen op de preview)">
          <span>Object</span>
          {SOORTEN.map((s) => (
            <a key={s} href={`?object=${s}`} aria-current={s === kiezer ? "true" : undefined}>{NAMEN[s]}</a>
          ))}
        </nav>
      )}
    </>
  )
}

/** De grote koppen schuiven regel voor regel van onder een rand omhoog. */
export function Regels() {
  useEffect(() => {
    const html = document.documentElement
    if (html.classList.contains("stil") || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    // Koppen H2 lopen vol als water: eerst een dunne omlijning, dan vult de kop
    // zich van onder naar boven (Nick, 11 dec 2026, keuze 1). De H1 van de
    // opening houdt de regels die omhoog schuiven.
    const vullers = [...document.querySelectorAll<HTMLElement>(".ls :is(h2.ls-display, h2.ls-h1)")]
    vullers.forEach((k) => k.classList.add("bl-vul"))
    const koppen = [...document.querySelectorAll<HTMLElement>(".ls h1.ls-display")]
    // elk woord in twee spans: de buitenste knipt af, de binnenste schuift
    koppen.forEach((kop) => {
      const walker = document.createTreeWalker(kop, NodeFilter.SHOW_TEXT)
      const teksten: Text[] = []
      while (walker.nextNode()) teksten.push(walker.currentNode as Text)
      teksten.forEach((tn) => {
        const delen = (tn.textContent ?? "").split(/(\s+)/)
        if (delen.every((d) => !d.trim())) return
        const frag = document.createDocumentFragment()
        delen.forEach((d) => {
          if (!d) return
          if (!d.trim()) { frag.append(d); return }
          const buiten = document.createElement("span")
          buiten.className = "bl-w"
          const binnen = document.createElement("span")
          binnen.textContent = d
          buiten.append(binnen)
          frag.append(buiten)
        })
        tn.replaceWith(frag)
      })
      kop.classList.add("bl-regels")
    })
    // regelnummer per woord, uit de echte regelval op dit scherm
    const nummer = (kop: HTMLElement) => {
      let vorige = -1
      let regel = -1
      kop.querySelectorAll<HTMLElement>(".bl-w").forEach((w) => {
        if (!w.offsetParent) return
        const top = Math.round(w.offsetTop)
        if (Math.abs(top - vorige) > 4) { regel++; vorige = top }
        w.style.setProperty("--i", String(Math.max(0, regel)))
      })
    }
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => {
        if (!e.isIntersecting) return
        const kop = e.target as HTMLElement
        nummer(kop)
        requestAnimationFrame(() => kop.classList.add("bl-in"))
        io.unobserve(kop)
      }),
      { rootMargin: "0px 0px -10% 0px" },
    )
    koppen.forEach((k) => io.observe(k))
    vullers.forEach((k) => io.observe(k))
    return () => io.disconnect()
  }, [])
  return null
}

// Grote zinnen kleuren woord voor woord in terwijl je scrolt: half grijs tot
// vol (Nick, 11 dec 2026, keuze A). Alleen op .ls-inkleur; gewone lopende
// tekst blijft gewoon leesbaar. Bij minder beweging gebeurt er niets.
export function Inkleur() {
  useEffect(() => {
    const html = document.documentElement
    if (html.classList.contains("stil") || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const zinnen = [...document.querySelectorAll<HTMLElement>(".ls .ls-inkleur")]
    const woorden = zinnen.map((z) => {
      const walker = document.createTreeWalker(z, NodeFilter.SHOW_TEXT)
      const teksten: Text[] = []
      while (walker.nextNode()) teksten.push(walker.currentNode as Text)
      teksten.forEach((tn) => {
        const frag = document.createDocumentFragment()
        ;(tn.textContent ?? "").split(/(\s+)/).forEach((d) => {
          if (!d) return
          if (!d.trim()) { frag.append(d); return }
          const w = document.createElement("span")
          w.className = "bl-k"
          w.textContent = d
          frag.append(w)
        })
        tn.replaceWith(frag)
      })
      z.classList.add("bl-inkleur")
      return [...z.querySelectorAll<HTMLElement>(".bl-k")]
    })
    let frame = 0
    const zet = () => {
      frame = 0
      zinnen.forEach((z, i) => {
        const r = z.getBoundingClientRect()
        if (r.bottom < -200 || r.top > innerHeight + 200) return
        const v = Math.min(1, Math.max(0, (innerHeight * 0.88 - r.top) / (r.height + innerHeight * 0.4)))
        const n = Math.round(v * woorden[i].length)
        woorden[i].forEach((w, j) => w.classList.toggle("bl-aan", j < n))
      })
    }
    const vraag = () => { if (!frame) frame = requestAnimationFrame(zet) }
    zet()
    addEventListener("scroll", vraag, { passive: true })
    addEventListener("resize", vraag)
    return () => {
      cancelAnimationFrame(frame)
      removeEventListener("scroll", vraag)
      removeEventListener("resize", vraag)
    }
  }, [])
  return null
}
