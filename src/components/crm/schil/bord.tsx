"use client"

import Link from "next/link"
import { startTransition, useEffect, useOptimistic, useRef, useState } from "react"
import { aanvraagNaarKlant } from "@/app/dashboard/acties"
import { zetFase, zetOnderhoud } from "@/app/dashboard/klanten/acties"
import { KOLOMMEN, type Kolom, type Pijpkaart } from "@/lib/crm/pijplijn"
import { meld } from "../melding"
import { Doe } from "./venster"

export type Bordkaart = Pijpkaart & { wanneer: string; laat: boolean }
export type Nieuweling = { id: string; naam: string; wat: string; wanneer: string; moodboard?: string }

/** Hele euro's: hier gaat het om de grote lijn. */
const euro = (n: number) => `€\u00a0${Math.round(n).toLocaleString("nl-NL")}`
const NA = ["Betalen", "Nazorg"] as string[]
/** Waar een kaart heen kan. Onderhoud pas na de oplevering; Betalen en Nazorg zijn samen "Opgeleverd". */
const doelen = (k: Bordkaart) => [
  ...KOLOMMEN.flatMap((c) => ("fase" in c && !NA.includes(c.naam) && c.naam !== k.kolom ? [c.naam as string] : [])),
  ...(NA.includes(k.kolom) ? ["Onderhoud"] : k.kolom === "Onderhoud" ? [] : ["Opgeleverd"]),
  "Gaat niet door",
]

/** Zo lang houd je een kaart met je vinger vast voor hij meekomt; korter is tikken of scrollen. */
const VAST = 250

/**
 * De pijplijn: drie rijen onder elkaar, dus nooit zijwaarts zoeken. De hele kaart is sleepbaar, met de
 * muis en met je vinger (Nick, 30 dec 2026: "ipv dit maak ze sleepbaar"). Onderin verschijnt tijdens het
 * slepen een balk met de andere plekken. Zonder slepen: de fasen op de projectpagina.
 */
export function Bord({ kaarten, nieuw }: { kaarten: Bordkaart[]; nieuw: Nieuweling[] }) {
  const [lijst, schuif] = useOptimistic(kaarten, (l, [id, naar]: [string, string]) =>
    naar === "Gaat niet door" ? l.filter((k) => k.id !== id) : l.map((k) => (k.id === id ? { ...k, kolom: (naar === "Opgeleverd" ? "Nazorg" : naar) as Kolom } : k)),
  )
  const [boven, setBoven] = useState("")
  const [sleept, setSleept] = useState<Bordkaart>()
  const wortel = useRef<HTMLDivElement>(null)
  const bezig = useRef(false)

  // Met de vinger moet de pagina stilstaan zolang er een kaart meekomt; dat kan alleen met een eigen luisteraar.
  useEffect(() => {
    const el = wortel.current
    const stil = (e: TouchEvent) => bezig.current && e.preventDefault()
    el?.addEventListener("touchmove", stil, { passive: false })
    return () => el?.removeEventListener("touchmove", stil)
  }, [])

  const zet = (k: Bordkaart, naar: string) =>
    startTransition(async () => {
      schuif([k.id, naar])
      if (naar === "Onderhoud") await zetOnderhoud(k.id)
      else await zetFase(k.id, naar === "Gaat niet door" ? "Verloren" : naar === "Opgeleverd" ? naar : fase(naar))
      meld(naar === "Gaat niet door" ? `${k.naam} gaat niet door` : `${k.naam} staat op ${naar.toLowerCase()}`)
    })

  const laatLos = (k: Bordkaart, plek: string) => {
    const naar = NA.includes(plek) ? "Opgeleverd" : plek
    if (!plek || plek === k.kolom) return
    if (doelen(k).includes(naar)) zet(k, naar)
    else meld(plek === "Onderhoud" ? "Onderhoud kan na de oplevering" : "Deze kaart schuift vanzelf door")
  }

  const pak = (e: React.PointerEvent<HTMLElement>, k: Bordkaart) => {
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
      setSleept(k)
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

  return (
    <div ref={wortel} data-sleept={sleept ? "" : undefined}>
      {[...new Set(KOLOMMEN.map((c) => c.deel))].map((deel) => (
        <div key={deel} className="pijp">
          <h2>{deel}</h2>
          <div className="bord">
            {KOLOMMEN.filter((c) => c.deel === deel).map(({ naam, kleur }) => {
              const hier = lijst.filter((k) => k.kolom === naam)
              const bedrag = Math.round(hier.reduce((t, k) => t + k.bedrag, 0))
              const n = naam === "Nieuw" ? nieuw.length : hier.length
              return (
                <section
                  key={naam}
                  aria-label={naam}
                  style={{ "--kleur": kleur } as React.CSSProperties}
                  data-op={(boven === naam && sleept?.kolom !== naam) || undefined}
                  data-doel={naam === "Nieuw" ? undefined : naam}
                >
                  <h3>{naam}</h3>
                  <span className="dim klein">{n || "Niemand"}{bedrag > 0 && `, ${euro(bedrag)}${naam === "Betalen" ? " open" : ""}`}</span>
                  {naam === "Nieuw" && nieuw.map((a) => (
                    <div key={a.id} className="kaart">
                      <Link href="/dashboard/aanvragen"><b>{a.naam}</b><span className="dim">{a.wat}</span><span>{a.wanneer}</span></Link>
                      {a.moodboard && <a href={a.moodboard} target="_blank" rel="noreferrer" className="knop">Bekijk moodboard<span className="weg-uit-beeld"> van {a.naam}</span></a>}
                      <Doe actie={aanvraagNaarKlant.bind(null, a.id)}>Maak klant<span className="weg-uit-beeld"> van {a.naam}</span></Doe>
                    </div>
                  ))}
                  {hier.map((k) => (
                    <div key={k.id} className="kaart sleep" data-weg={sleept?.id === k.id || undefined} onPointerDown={(e) => pak(e, k)} onDragStart={(e) => e.preventDefault()} onContextMenu={(e) => bezig.current && e.preventDefault()}>
                      <Link href={k.href} draggable={false}>
                        <b>{k.naam}</b>
                        {k.wat && <span className="dim">{k.wat}</span>}
                        {k.bedrag > 0 && <span>{euro(k.bedrag)}{naam === "Betalen" && " open"}</span>}
                        {(k.stap || k.wanneer) && <span className={k.laat ? "rood" : undefined}>{[k.stap, k.wanneer].filter(Boolean).join(", ")}</span>}
                        {k.vergeten && <span className="vergeten"><i aria-hidden>!</i>Geen volgende stap</span>}
                      </Link>
                      {k.moodboard && <a href={k.moodboard} target="_blank" rel="noreferrer" className="knop">Bekijk moodboard<span className="weg-uit-beeld"> van {k.naam}</span></a>}
                    </div>
                  ))}
                </section>
              )
            })}
          </div>
        </div>
      ))}
      {sleept && (
        <div className="sleepbalk" aria-hidden>
          {doelen(sleept).map((d) => <span key={d} style={{ "--kleur": kleurVan(d) } as React.CSSProperties} data-doel={d} data-op={boven === d || undefined}>{d}</span>)}
        </div>
      )}
    </div>
  )
}

const kleurVan = (doel: string) => KOLOMMEN.find((c) => c.naam === (doel === "Opgeleverd" ? "Nazorg" : doel))?.kleur ?? "var(--rand)"
const fase = (kolom: string) => {
  const c = KOLOMMEN.find((x) => x.naam === kolom)
  return c && "fase" in c ? c.fase : ""
}
