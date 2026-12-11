"use client"

import { useEffect, useRef, type ReactNode } from "react"

// Werk als horizontale galerij (Nick, 11 dec 2026, suggestie 2): vanaf 1024px
// blijft het blok staan en schuiven de projecten opzij terwijl je naar beneden
// scrolt. Op telefoon en tablet, en bij minder beweging, is het een gewone rij
// die je zelf opzij veegt (scroll-snap); daar rekent dit niets.
export function Galerij({ kop, children }: { kop: ReactNode; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const hok = ref.current
    const spoor = hok?.querySelector<HTMLElement>(".ls-galerij-spoor")
    if (!hok || !spoor) return
    const html = document.documentElement
    const breed = matchMedia("(min-width: 1024px)")
    const aan = () => breed.matches && !html.classList.contains("stil") && !matchMedia("(prefers-reduced-motion: reduce)").matches
    let frame = 0
    const maat = () => {
      if (!aan()) { hok.style.height = ""; spoor.style.translate = ""; hok.classList.remove("ls-galerij-aan"); return }
      hok.classList.add("ls-galerij-aan")
      const extra = Math.max(0, spoor.scrollWidth - innerWidth)
      hok.style.height = `${innerHeight + extra}px`
      zet()
    }
    const zet = () => {
      frame = 0
      if (!aan()) return
      const extra = Math.max(0, spoor.scrollWidth - innerWidth)
      const p = Math.min(1, Math.max(0, -hok.getBoundingClientRect().top / Math.max(1, extra)))
      spoor.style.translate = `${(-p * extra).toFixed(1)}px 0`
    }
    const vraag = () => { if (!frame) frame = requestAnimationFrame(zet) }
    // met Tab naar een kaart: scroll de pagina zo ver dat die kaart in beeld schuift
    const focus = (e: FocusEvent) => {
      const kaart = (e.target as HTMLElement).closest<HTMLElement>(".ls-galerij-spoor > *")
      if (!kaart || !aan()) return
      const extra = Math.max(0, spoor.scrollWidth - innerWidth)
      const p = Math.min(1, Math.max(0, (kaart.offsetLeft - innerWidth * 0.15) / Math.max(1, extra)))
      scrollTo({ top: hok.getBoundingClientRect().top + scrollY + p * extra, behavior: "instant" })
      zet()
    }
    hok.addEventListener("focusin", focus)
    maat()
    addEventListener("scroll", vraag, { passive: true })
    addEventListener("resize", maat)
    breed.addEventListener("change", maat)
    return () => {
      cancelAnimationFrame(frame)
      hok.removeEventListener("focusin", focus)
      removeEventListener("scroll", vraag)
      removeEventListener("resize", maat)
      breed.removeEventListener("change", maat)
    }
  }, [])

  return (
    <div ref={ref} className="ls-galerij">
      <div className="ls-galerij-plak">
        {kop}
        <div className="ls-galerij-spoor">{children}</div>
      </div>
    </div>
  )
}
