"use client"

import Image from "next/image"
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react"
import { useKijkpil, useZien } from "./beweging"
import { Pijl } from "@/components/pijl"
import { T } from "@/components/taal"
import { useTaal } from "@/components/taal-klant"
import type { L } from "@/lib/i18n"
import type { Foto, Video } from "@/lib/data/vijverrenovatie"
import "./diashow.css"

// Een foto of clip groot, met vaste knoppen voor vorige en volgende (eigenaar,
// 18 okt 2026: "elke tegel klikbaar en dan als slideshow door te klikken";
// 13 dec 2026: "alles klikbaar … vaste knoppen voor en achteruit, autoplay en
// optie tot swipen"). Een gewone <dialog>: Esc sluit, de focus blijft erin,
// pijltjes bladeren, vegen op de telefoon. Automatisch afspelen staat uit tot
// de bezoeker het aanzet (geen beweging zonder vraag).

export type Dia = { foto?: Foto; video?: Video; fase?: L; zin?: L }

const TIK = 5000

export function Diashow({ dias, open, naar }: { dias: Dia[]; open: number | null; naar: (i: number | null) => void }) {
  const doos = useRef<HTMLDialogElement>(null)
  const veeg = useRef<number | null>(null)
  const [speelt, zetSpeelt] = useState(false)
  const en = useTaal() === "en"
  const n = dias.length

  useEffect(() => {
    const d = doos.current
    if (!d) return
    if (open !== null && !d.open) d.showModal()
    if (open === null && d.open) d.close()
  }, [open])

  useEffect(() => {
    if (open === null) return
    const toets = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") naar((open + 1) % n)
      if (e.key === "ArrowLeft") naar((open - 1 + n) % n)
    }
    addEventListener("keydown", toets)
    return () => removeEventListener("keydown", toets)
  }, [open, n, naar])

  // Automatisch: elke vijf seconden verder; een clip speelt eerst uit.
  const dia = open === null ? null : dias[open]
  useEffect(() => {
    if (!speelt || open === null || dia?.video) return
    const t = setTimeout(() => naar((open + 1) % n), TIK)
    return () => clearTimeout(t)
  }, [speelt, open, n, naar, dia])

  let beeld: ReactNode = null
  if (dia?.video) {
    beeld = (
      <video
        key={dia.video.src}
        src={dia.video.src}
        poster={dia.video.poster}
        width={dia.video.width}
        height={dia.video.height}
        aria-label={en ? dia.video.beschrijving.en : dia.video.beschrijving.nl}
        autoPlay
        muted
        playsInline
        controls
        loop={!speelt}
        onEnded={() => { if (speelt && open !== null) naar((open + 1) % n) }}
      />
    )
  } else if (dia?.foto) {
    beeld = (
      <Image
        key={dia.foto.src}
        src={dia.foto.src}
        alt={en && dia.foto.en ? dia.foto.en.alt : dia.foto.alt}
        width={dia.foto.width}
        height={dia.foto.height}
        sizes="90vw"
      />
    )
  }

  return (
    <dialog
      ref={doos}
      className="ds"
      aria-label={en ? "Photos of the project" : "Foto's van het project"}
      onClose={() => { zetSpeelt(false); naar(null) }}
      onClick={(e) => { if (e.target === e.currentTarget) naar(null) }}
    >
      {dia && open !== null && (
        <div className="ds-binnen">
          <div
            className="ds-beeld"
            onPointerDown={(e) => { veeg.current = e.clientX }}
            onPointerUp={(e) => {
              if (veeg.current === null) return
              const dx = e.clientX - veeg.current
              veeg.current = null
              if (Math.abs(dx) > 50) naar(dx < 0 ? (open + 1) % n : (open - 1 + n) % n)
            }}
          >
            {beeld}
          </div>
          <div className="ds-onder">
            <div className="grid gap-1">
              {dia.fase && <span className="lbl text-oranje-tekst"><T t={dia.fase} /></span>}
              {dia.zin && <p className="m-0"><T t={dia.zin} /></p>}
            </div>
            <span className="lbl tabular-nums text-gedempt" aria-live="polite">
              {String(open + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}
            </span>
          </div>
          <button type="button" className="ds-knop ds-vorige" onClick={() => naar((open - 1 + n) % n)}>
            <Pijl richting="w" /> {en ? "Previous" : "Vorige"}
          </button>
          <button type="button" className="ds-knop ds-speel" aria-pressed={speelt} onClick={() => zetSpeelt((s) => !s)}>
            {speelt ? (en ? "Pause" : "Pauze") : (en ? "Play" : "Afspelen")}
          </button>
          <button type="button" className="ds-knop ds-volgende" onClick={() => naar((open + 1) % n)}>
            {en ? "Next" : "Volgende"} <Pijl richting="e" />
          </button>
          <button type="button" className="ds-knop ds-sluit" onClick={() => naar(null)} autoFocus>
            {en ? "Close" : "Sluiten"}
          </button>
        </div>
      )}
    </dialog>
  )
}

/**
 * Maakt elke foto en clip binnen `children` klikbaar: een klik zoekt het
 * beeld op in `dias` (op bestandsnaam) en opent daar de diashow. Beelden in
 * een link (Volgend project) en de voor/na-schuif blijven wat ze zijn.
 */
export function Galerij({ dias, children }: { dias: Dia[]; children: ReactNode }) {
  const [open, naar] = useState<number | null>(null)
  const en = useTaal() === "en"
  const doos = useRef<HTMLDivElement>(null)
  const pil = useRef<HTMLSpanElement>(null)
  // Welk beeld in de diashow staat; -1 = geen (logo, link, voor/na-schuif).
  const plek = useCallback((el: Element) => {
    if (el.closest("a, .ds")) return -1
    let src = el.getAttribute("src") ?? ""
    const m = src.match(/[?&]url=([^&]+)/)
    if (m) src = decodeURIComponent(m[1])
    return dias.findIndex((d) => (d.video?.src ?? d.foto?.src ?? "") === src)
  }, [dias])
  const opent = useCallback((el: Element) => plek(el) >= 0, [plek])
  useZien(doos)
  useKijkpil(pil, opent)
  return (
    <div
      ref={doos}
      className="gl"
      onClick={(e) => {
        const el = (e.target as HTMLElement).closest("img, video")
        if (!el) return
        const i = plek(el)
        if (i < 0) return
        e.preventDefault()
        naar(i)
      }}
    >
      <div className="wk-voortgang" aria-hidden />
      {children}
      <span ref={pil} className="wk-pil" aria-hidden>{en ? "View" : "Bekijk"}</span>
      <Diashow dias={dias} open={open} naar={naar} />
    </div>
  )
}
