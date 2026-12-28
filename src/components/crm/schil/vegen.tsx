"use client"

import { useEffect } from "react"

// Een regel naar links vegen op de telefoon (Nick, 28 dec 2026: "links trekken van kaart en
// dan archief of verwijderen. Net als gmail"). Een klein stukje laat de knoppen zien, ver
// doortrekken archiveert meteen. Alles zit ook onder Meer, dus vegen hoeft nooit.

/** De knoppen naast een regel in een Tabel. De eerste is wat ver doortrekken doet. */
export const Veeg = ({ children }: { children: React.ReactNode }) => <span className="veeg">{children}</span>

export function useVegen() {
  useEffect(() => {
    let rij: HTMLElement | null = null, open: HTMLElement | null = null
    let x = 0, y = 0, begin = 0, dx = 0, id = 0, sleept = false, net = 0
    const veeg = (r: HTMLElement) => r.querySelector<HTMLElement>(".veeg")!
    const zet = (r: HTMLElement, naar: number) => { r.style.translate = naar ? `${naar}px 0` : "" }
    const dicht = (r = open) => {
      if (!r) return
      zet(r, 0)
      delete r.dataset.veeg
      if (r === open) open = null
    }
    const neer = (e: PointerEvent) => {
      const op = e.target as Element
      if (open && !open.contains(op)) dicht()
      if (e.pointerType === "mouse" || !e.isPrimary || op.closest("dialog, .veeg, .meer[open]")) return
      const r = op.closest<HTMLElement>("tr:has(.veeg)")
      if (!r || getComputedStyle(veeg(r)).position !== "absolute") return
      rij = r; id = e.pointerId; x = e.clientX; y = e.clientY; dx = 0; sleept = false
      begin = r === open ? -veeg(r).offsetWidth : 0
    }
    const beweeg = (e: PointerEvent) => {
      if (!rij || e.pointerId !== id) return
      dx = e.clientX - x
      if (!sleept) {
        if (Math.abs(e.clientY - y) > 10) return void (rij = null)
        if (Math.abs(dx) < 10) return
        sleept = true
        rij.dataset.sleep = ""
      }
      zet(rij, Math.min(0, begin + dx))
    }
    const los = (e: PointerEvent) => {
      if (!rij || e.pointerId !== id) return
      const r = rij, breed = veeg(r).offsetWidth, weg = -(begin + dx)
      rij = null
      if (!sleept) return
      net = e.timeStamp
      delete r.dataset.sleep
      if (e.type === "pointerup" && weg > r.offsetWidth * 0.75) {
        dicht(r)
        return veeg(r).querySelector("button")?.click()
      }
      if (e.type === "pointerup" && weg > breed / 3) {
        zet(r, -breed)
        r.dataset.veeg = ""
        open = r
      } else dicht(r)
    }
    // Na het slepen mag dezelfde vinger geen link of knop in de regel aantikken.
    const klik = (e: MouseEvent) => {
      if (e.isTrusted && e.timeStamp - net < 80) { e.preventDefault(); e.stopPropagation() }
    }
    addEventListener("pointerdown", neer)
    addEventListener("pointermove", beweeg)
    addEventListener("pointerup", los)
    addEventListener("pointercancel", los)
    addEventListener("click", klik, true)
    return () => {
      removeEventListener("pointerdown", neer)
      removeEventListener("pointermove", beweeg)
      removeEventListener("pointerup", los)
      removeEventListener("pointercancel", los)
      removeEventListener("click", klik, true)
    }
  }, [])
}
