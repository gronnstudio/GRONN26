"use client"

import { useEffect } from "react"
import "./beleving.css"

// Tekstbeweging op de voorpagina: grote zinnen kleuren woord voor woord in.
// Bij minder beweging staat alles stil. Koppen bewegen niet meer (Nick, 11 dec
// 2026: "vind de animatie van heading ook niet mooi"). De 3D-objecten van 8 dec (lelie, druppel, blad,
// steen) zijn weg (Nick, 11 dec 2026: "de objecten doen allemaal afbreuk").

// Grote zinnen kleuren woord voor woord in terwijl je scrolt: half grijs tot
// vol (Nick, 11 dec 2026, keuze A). Alleen op .ls-inkleur; gewone lopende
// tekst blijft gewoon leesbaar. Bij minder beweging gebeurt er niets.
export function Inkleur() {
  useEffect(() => {
    const html = document.documentElement
    if (html.classList.contains("uit-inkleur") || html.classList.contains("stil") || matchMedia("(prefers-reduced-motion: reduce)").matches) return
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
