"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { SPRONGEN, VAKKEN, plekVan, type Teller } from "@/lib/crm/navigatie"
import { Greun } from "../greun/greun"
import { Icoon } from "../iconen"
import { Melding } from "../melding"
import { OPEN_ZOEKVENSTER, Zoekvenster, type Treffer } from "../zoekvenster"
import { SeizoenKeuze } from "./seizoen"
import { Sneltoetsen, WeergaveVenster, onthoud } from "./weergave"
import "./nieuw.css"

// Het menu om elk scherm (Nicks Master UI Prompt, 24 dec 2026): acht vakken links, bovenaan zoeken,
// weergave, Greun en één oranje knop. De schermen van een vak staan boven de pagina. Op de telefoon
// schuift het menu open met de knop Menu.
const GREUN = "gronn-greun-open"

export function Schil({ index, tellers, spraak, smal: beginSmal, raster: beginRaster, seizoenen, seizoen, children }: { index: Treffer[]; tellers: Record<Teller, number>; spraak: boolean; smal: boolean; raster: boolean; seizoenen: string[]; seizoen: string; children: React.ReactNode }) {
  const pad = usePathname()
  const router = useRouter()
  const plek = plekVan(pad)
  const klantId = /^\/dashboard\/(?:klanten|projecten)\/([^/]+)/.exec(pad)?.[1]
  const [greun, setGreun] = useState(false)
  const [menu, setMenu] = useState(false)
  const [smal, setSmal] = useState(beginSmal)
  const [raster, setRaster] = useState(beginRaster)
  const weergave = useRef<HTMLDialogElement>(null)
  const toetsen = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const t = setTimeout(() => setGreun(sessionStorage.getItem(GREUN) === "1"), 0)
    return () => clearTimeout(t)
  }, [])
  // Op de telefoon past de rij met schermen niet altijd: schuif het gekozen scherm in beeld.
  const sub = useRef<HTMLElement>(null)
  useEffect(() => {
    const nu = sub.current?.querySelector<HTMLElement>('[aria-current="page"]')
    if (nu) sub.current!.scrollLeft = nu.offsetLeft - 20
  }, [pad])

  useEffect(() => {
    let g = 0
    const druk = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenu(false)
      const veld = e.target as HTMLElement
      if (e.metaKey || e.ctrlKey || e.altKey || document.querySelector("dialog[open]") || veld.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(veld.tagName)) return
      if (e.key === "?") return toetsen.current?.showModal()
      if (e.key.toLowerCase() === "g") return void (g = Date.now())
      const sprong = Date.now() - g < 1500 && SPRONGEN.find((s) => s.toets === e.key.toUpperCase())
      g = 0
      if (sprong) router.push(sprong.href)
    }
    addEventListener("keydown", druk)
    return () => removeEventListener("keydown", druk)
  }, [router])

  const zetGreun = (aan: boolean) => {
    setGreun(aan)
    sessionStorage.setItem(GREUN, aan ? "1" : "0")
  }
  const getal = (t?: Teller) => t && tellers[t] > 0 && <b>{tellers[t]}</b>
  const toonWeergave = () => {
    setMenu(false)
    weergave.current?.showModal()
  }

  return (
    <div className="crm crm-nieuw" data-smal={smal || undefined} data-raster={raster || undefined} data-menu={menu || undefined}>
      <div className="rail print:hidden" id="crm-menu">
        <Link href="/dashboard" aria-label="GRØNN Studio, naar het overzicht" className="logo" onClick={() => setMenu(false)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/woordmerk-primair.svg" alt="" />
        </Link>
        <nav aria-label="Hoofdmenu">
          {VAKKEN.map((v, i) => (
            <Link key={v.naam} href={v.onderdelen[0].href} title={v.naam} aria-current={plek?.vak === v ? "page" : undefined} onClick={() => setMenu(false)}>
              <Lijn pad={v.pad} />
              <i aria-hidden>B-0{i + 1}</i>
              <span>{v.naam}</span>
              {getal(v.teller)}
            </Link>
          ))}
        </nav>
        {pad === "/dashboard" && <SeizoenKeuze keuzes={seizoenen} nu={seizoen} className="alleen-tel" />}
        <button type="button" className="alleen-tel" onClick={toonWeergave}><Lijn pad="M12 4a8 8 0 1 0 0 16zM12 4a8 8 0 0 1 0 16" /><span>Weergave</span></button>
        <button
          type="button"
          className="klap"
          aria-pressed={smal}
          title={smal ? "Menu uitklappen" : "Menu inklappen"}
          onClick={() => {
            setSmal(!smal)
            onthoud("crm-smal", smal ? "" : "1")
          }}
        >
          <Lijn pad="M4 4h16v16H4zM9 4v16" />
          <span>Inklappen</span>
        </button>
      </div>
      {menu && <button type="button" className="achter" aria-label="Menu sluiten" onClick={() => setMenu(false)} />}

      <div className="blad">
        <header className="kopbalk print:hidden">
          <button type="button" className="rand menuknop" aria-expanded={menu} aria-controls="crm-menu" onClick={() => setMenu(!menu)}>Menu</button>
          <button type="button" onClick={() => dispatchEvent(new Event(OPEN_ZOEKVENSTER))} className="rand zoek"><Icoon naam="zoek" /><span>Zoeken</span><kbd aria-hidden>Ctrl K</kbd></button>
          {pad === "/dashboard" && <SeizoenKeuze keuzes={seizoenen} nu={seizoen} className="breed" />}
          <button type="button" onClick={toonWeergave} className="rand breed">Weergave</button>
          <button type="button" onClick={() => zetGreun(true)} aria-pressed={greun} aria-label="Vraag Greun" className="rand"><span><span className="breed">Vraag </span>Greun</span></button>
          <Link href="/dashboard/aanvragen?nieuw=1" className="pil">Nieuwe aanvraag</Link>
        </header>
        {plek && plek.vak.onderdelen.length > 1 && (
          <nav aria-label={`Onderdelen van ${plek.vak.naam}`} className="sub print:hidden" ref={sub}>
            {plek.vak.onderdelen.map((o) => (
              <Link key={o.href} href={o.href} aria-current={plek.onderdeel === o ? "page" : undefined}>
                {o.naam}
                {getal(o.teller)}
              </Link>
            ))}
          </nav>
        )}
        {children}
      </div>

      <Greun open={greun} zetOpen={zetGreun} klantId={klantId} spraak={spraak} />
      <Melding />
      <Zoekvenster index={index} />
      <WeergaveVenster
        doos={weergave}
        raster={raster}
        zetRaster={(aan) => {
          setRaster(aan)
          onthoud("crm-raster", aan ? "1" : "")
        }}
        toetsen={() => toetsen.current?.showModal()}
      />
      <Sneltoetsen doos={toetsen} />
    </div>
  )
}

const Lijn = ({ pad }: { pad: string }) => <svg viewBox="0 0 24 24" aria-hidden><path d={pad} /></svg>
