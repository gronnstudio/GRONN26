"use client"

import { useEffect } from "react"
import "./beleving.css"

// Tekstbeweging op de voorpagina: de H1 schuift regel voor regel omhoog, H2's
// lopen vol als water en grote zinnen kleuren woord voor woord in. Bij minder
// beweging staat alles stil. De 3D-objecten van 8 dec (lelie, druppel, blad,
// steen) zijn weg (Nick, 11 dec 2026: "de objecten doen allemaal afbreuk").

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
