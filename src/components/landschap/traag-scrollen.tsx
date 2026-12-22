"use client"

import { useEffect } from "react"
import "lenis/dist/lenis.css"

/** Zachter en trager scrollen met muis of trackpad, alleen op desktop (ADR 0015, Nick 18 dec 2026). */
export function TraagScrollen() {
  useEffect(() => {
    const mag = matchMedia("(min-width: 1024px) and (pointer: fine) and (prefers-reduced-motion: no-preference)")
    if (!mag.matches || document.documentElement.classList.contains("stil")) return
    let weg = false, frame = 0, lenis: { raf: (t: number) => void; destroy: () => void } | null = null
    import("lenis").then(({ default: Lenis }) => {
      if (weg) return
      lenis = new Lenis({ lerp: 0.075, wheelMultiplier: 0.7, smoothWheel: true })
      const loop = (t: number) => { lenis?.raf(t); frame = requestAnimationFrame(loop) }
      frame = requestAnimationFrame(loop)
    })
    return () => { weg = true; cancelAnimationFrame(frame); lenis?.destroy() }
  }, [])
  return null
}
