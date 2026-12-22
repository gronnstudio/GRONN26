"use client"

import { useEffect, useState } from "react"
import { useTaal } from "@/components/taal-klant"
import { geluidAan, geluidUit, pauze } from "./klank"
import "./geluid.css"

// De knop voor het natuurgeluid, rechtsboven op elke pagina met 3D. Staat altijd uit bij binnenkomst
// en blijft aan als je naar een andere pagina gaat.
export function Geluid() {
  const en = useTaal() === "en"
  const [aan, setAan] = useState(false)
  const [klein, setKlein] = useState(false)

  // op de telefoon wordt de knop tijdens het lezen een rondje, zodat hij geen tekst bedekt
  useEffect(() => {
    const kijk = () => setKlein(scrollY > 80)
    kijk()
    addEventListener("scroll", kijk, { passive: true })
    return () => removeEventListener("scroll", kijk)
  }, [])

  useEffect(() => {
    if (!aan) return
    const kijk = () => pauze(document.hidden)
    document.addEventListener("visibilitychange", kijk)
    return () => document.removeEventListener("visibilitychange", kijk)
  }, [aan])

  return (
    <button
      type="button"
      className="geluid"
      aria-pressed={aan}
      data-klein={klein || undefined}
      onClick={() => {
        if (aan) geluidUit()
        else void geluidAan()
        setAan(!aan)
      }}
    >
      <span className="geluid-golf" aria-hidden><i /><i /><i /><i /></span>
      <span className="geluid-naam">{en ? "Sound" : "Geluid"}</span>
    </button>
  )
}
