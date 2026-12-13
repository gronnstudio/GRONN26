"use client"

import { useEffect, type RefObject } from "react"
import "./beweging.css"

// Beweging op de projectpagina's (eigenaar, 13 dec 2026: "maak project pagina
// meer modern, interactie animatie etc"). Eén IntersectionObserver zet
// .zien op elk [data-zie] dat in beeld komt; de rest is CSS (beweging.css).
// Wat bij het laden al in beeld of erboven staat, staat er meteen. Bij
// "minder beweging" (systeem of html.stil) gebeurt er niets: dan zet de CSS
// alles gewoon neer.

const stil = () =>
  matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("stil")

export function useZien(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const doos = ref.current
    if (!doos || stil() || !("IntersectionObserver" in window)) return
    const io = new IntersectionObserver(
      (rij) => {
        for (const e of rij) {
          if (!e.isIntersecting) continue
          e.target.classList.add("zien")
          io.unobserve(e.target)
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    )
    const hoogte = innerHeight
    for (const el of doos.querySelectorAll<HTMLElement>("[data-zie]")) {
      if (el.getBoundingClientRect().top < hoogte) el.classList.add("zien")
      else io.observe(el)
    }
    doos.classList.add("wk-fx")
    return () => io.disconnect()
  }, [ref])
}

/**
 * Een pil "Bekijk" die met de muis meeloopt boven een beeld dat de diashow
 * opent. Alleen met een fijne aanwijzer; het element zelf zit in de Galerij.
 * De positie gaat via transform, zonder React-render per beweging.
 */
export function useKijkpil(pil: RefObject<HTMLElement | null>, opent: (el: Element) => boolean) {
  useEffect(() => {
    const p = pil.current
    if (!p || !matchMedia("(hover: hover) and (pointer: fine)").matches) return
    let x = 0, y = 0, raam = 0
    const zet = () => { raam = 0; p.style.transform = `translate3d(${x}px, ${y}px, 0)` }
    const beweeg = (e: PointerEvent) => {
      const el = e.pointerType === "mouse" ? (e.target as Element).closest?.("img, video") : null
      const aan = !!el && !stil() && opent(el)
      p.toggleAttribute("data-aan", aan)
      if (!aan) return
      x = e.clientX; y = e.clientY
      if (!raam) raam = requestAnimationFrame(zet)
    }
    const weg = () => p.removeAttribute("data-aan")
    const doos = p.parentElement
    doos?.addEventListener("pointermove", beweeg, { passive: true })
    doos?.addEventListener("pointerleave", weg)
    addEventListener("scroll", weg, { passive: true })
    return () => {
      doos?.removeEventListener("pointermove", beweeg)
      doos?.removeEventListener("pointerleave", weg)
      removeEventListener("scroll", weg)
      cancelAnimationFrame(raam)
    }
  }, [pil, opent])
}
