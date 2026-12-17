"use client"

import { useEffect, useRef, useState } from "react"
import { T } from "@/components/taal"
import "./volledig-scherm.css"

/* Openingsscherm (Nick, 17 dec 2026): "zet daarop dat de website tot zijn meeste
   recht komt in full screen met een knop die fullscreen toestaat, wanneer
   fullscreen is moet er een optie zijn tot sluiten".
   Eén keer per bezoek (sessionStorage). Het voorverf-script in layout.tsx zet
   html.opening al vóór de eerste verf, zodat de pagina niet eerst even flitst.
   Toestellen zonder Fullscreen API (iPhone) krijgen het scherm niet: daar kan de
   knop niets. */
export const OPENING_SLEUTEL = "gronn-opening"

function sluitOpening() {
  try { sessionStorage.setItem(OPENING_SLEUTEL, "1") } catch {}
  document.documentElement.classList.remove("opening")
}

export function VolledigScherm() {
  const [open, setOpen] = useState(false)
  const [vol, setVol] = useState(false)
  const knop = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const zet = () => {
      setOpen(document.documentElement.classList.contains("opening"))
      setVol(!!document.fullscreenElement)
    }
    zet()
    document.addEventListener("fullscreenchange", zet)
    return () => document.removeEventListener("fullscreenchange", zet)
  }, [])

  useEffect(() => {
    if (!open) return
    knop.current?.focus()
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { sluitOpening(); setOpen(false) } }
    document.addEventListener("keydown", esc)
    return () => document.removeEventListener("keydown", esc)
  }, [open])

  function sluit() {
    sluitOpening()
    setOpen(false)
  }

  async function aan() {
    sluit()
    try { await document.documentElement.requestFullscreen({ navigationUI: "hide" }) } catch {}
  }

  return (
    <>
      <div className="vol-scherm" role="dialog" aria-modal="true" aria-labelledby="vol-kop">
        <div className="vol-binnen ls-raster">
          <p className="ls-label"><T t={{ nl: "Welkom", en: "Welcome" }} /></p>
          <h2 id="vol-kop" className="vol-kop"><T t={{ nl: "Deze website komt het best tot zijn recht op volledig scherm.", en: "This website is at its best in full screen." }} /></h2>
          <div className="vol-knoppen">
            <button ref={knop} type="button" className="vol-knop vol-knop-vol" onClick={aan}>
              <T t={{ nl: "Volledig scherm", en: "Full screen" }} />
            </button>
            <button type="button" className="vol-knop" onClick={sluit}>
              <T t={{ nl: "Verder zonder", en: "Continue without" }} />
            </button>
          </div>
        </div>
      </div>
      {vol && (
        <button type="button" className="vol-sluit" onClick={() => document.exitFullscreen().catch(() => {})}>
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden><path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="1.5" fill="none" /></svg>
          <T t={{ nl: "Volledig scherm sluiten", en: "Exit full screen" }} />
        </button>
      )}
    </>
  )
}
