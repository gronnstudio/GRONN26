"use client"

import { useEffect, useRef, useState } from "react"

/** Zo lang houd je een kaart met je vinger vast voor hij meekomt; korter is tikken of scrollen. */
const VAST = 250

/**
 * Een hele kaart slepen, met de muis en met je vinger, naar elk vak met `data-doel`. De Pipeline en de
 * Studio gebruiken dit allebei. `laatLos` krijgt de kaart en de naam van het vak, of "" ernaast.
 */
export function useSlepen<K>(laatLos: (k: K, plek: string) => void) {
  const [boven, setBoven] = useState("")
  const [sleept, setSleept] = useState<K>()
  const wortel = useRef<HTMLDivElement>(null)
  const bezig = useRef(false)

  // Met de vinger moet de pagina stilstaan zolang er een kaart meekomt; dat kan alleen met een eigen luisteraar.
  useEffect(() => {
    const el = wortel.current
    const stil = (e: TouchEvent) => bezig.current && e.preventDefault()
    el?.addEventListener("touchmove", stil, { passive: false })
    return () => el?.removeEventListener("touchmove", stil)
  }, [])

  const pak = (e: React.PointerEvent<HTMLElement>, k: K) => {
    if (e.button || !e.isPrimary) return
    const kaart = e.currentTarget
    const vinger = e.pointerType !== "mouse"
    const begin = { x: e.clientX, y: e.clientY }
    const hoek = kaart.getBoundingClientRect()
    let nu = begin
    let mee: HTMLElement | undefined
    let plek = ""
    let beeld = 0
    const uit = new AbortController()

    const plaats = () => {
      mee!.style.translate = `${nu.x - begin.x}px ${nu.y - begin.y}px`
      const doel = document.elementFromPoint(nu.x, nu.y)?.closest<HTMLElement>("[data-doel]")?.dataset.doel ?? ""
      if (doel !== plek) setBoven((plek = doel))
    }
    const start = () => {
      bezig.current = true
      mee = kaart.cloneNode(true) as HTMLElement
      mee.classList.add("mee")
      mee.setAttribute("aria-hidden", "true")
      // Boven je vinger, anders ligt de kaart op de plek waar hij heen moet.
      const top = vinger ? begin.y - hoek.height - 24 : hoek.top
      Object.assign(mee.style, { left: `${hoek.left}px`, top: `${top}px`, width: `${hoek.width}px` })
      kaart.parentElement!.append(mee)
      setSleept(() => k)
      plaats()
      // Bij de rand schuift de pagina mee. Met de vinger niet: daar staan alle plekken in de balk onderin.
      const schuifMee = () => {
        const rand = nu.y < 90 ? nu.y - 90 : nu.y > innerHeight - 90 ? nu.y - innerHeight + 90 : 0
        if (rand && !vinger) {
          scrollBy(0, rand / 6)
          plaats()
        }
        beeld = requestAnimationFrame(schuifMee)
      }
      beeld = requestAnimationFrame(schuifMee)
    }
    const klok = vinger ? window.setTimeout(start, VAST) : 0
    const klaar = (los: boolean) => {
      uit.abort()
      clearTimeout(klok)
      cancelAnimationFrame(beeld)
      if (!mee) return
      mee.remove()
      setSleept(undefined)
      setBoven("")
      // De klik die na het loslaten komt, mag de kaart niet openen.
      const slik = (c: Event) => (c.preventDefault(), c.stopPropagation())
      addEventListener("click", slik, { capture: true, once: true })
      setTimeout(() => {
        removeEventListener("click", slik, { capture: true })
        bezig.current = false
      }, 50)
      if (los) laatLos(k, plek)
    }
    const opties = { signal: uit.signal }
    addEventListener("pointermove", (m) => {
      if (m.pointerId !== e.pointerId) return
      nu = { x: m.clientX, y: m.clientY }
      if (mee) return plaats()
      if (Math.hypot(nu.x - begin.x, nu.y - begin.y) < 6) return
      if (vinger) klaar(false)
      else start()
    }, opties)
    addEventListener("pointerup", (m) => m.pointerId === e.pointerId && klaar(true), opties)
    addEventListener("pointercancel", (m) => m.pointerId === e.pointerId && klaar(false), opties)
    addEventListener("keydown", (t) => t.key === "Escape" && klaar(false), opties)
  }

  /** Wat elke sleepbare kaart nodig heeft. */
  const greep = (k: K) => ({
    onPointerDown: (e: React.PointerEvent<HTMLElement>) => pak(e, k),
    onDragStart: (e: React.DragEvent) => e.preventDefault(),
    onContextMenu: (e: React.MouseEvent) => bezig.current && e.preventDefault(),
  })
  return { wortel, boven, sleept, greep }
}
