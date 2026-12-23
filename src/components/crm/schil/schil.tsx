"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { Assistent } from "@/components/beheer/assistent"
import { VAKKEN, plekVan } from "@/lib/crm/navigatie"
import { Icoon } from "../iconen"
import { Melding } from "../melding"
import { NieuwVenster, OPEN_NIEUW } from "../nieuw"
import { OPEN_ZOEKVENSTER, Zoekvenster, type Treffer } from "../zoekvenster"
import "./nieuw.css"

// Het menu om elk scherm (Nick, 23 dec 2026): vijf vakken bovenin, de onderdelen van dat vak eronder,
// zoeken en Nieuw rechts. Op de telefoon staan de vakken onderaan met Nieuw in het midden en Meer
// bovenin.
const GREUN = "gronn-greun-open"

export function Schil({ index, tellers, children }: { index: Treffer[]; tellers: { aanvragen: number; facturen: number }; children: React.ReactNode }) {
  const pad = usePathname()
  const plek = plekVan(pad)
  const klantId = /^\/dashboard\/(?:klanten|projecten)\/([^/]+)/.exec(pad)?.[1]
  const [greun, setGreun] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => setGreun(sessionStorage.getItem(GREUN) === "1"), 0)
    return () => clearTimeout(t)
  }, [])
  // Op de telefoon past de onderste rij niet altijd: schuif het gekozen onderdeel in beeld.
  const sub = useRef<HTMLElement>(null)
  useEffect(() => {
    const nu = sub.current?.querySelector<HTMLElement>('[aria-current="page"]')
    if (nu) sub.current!.scrollLeft = nu.offsetLeft - 20
  }, [pad])
  const zetGreun = (aan: boolean) => {
    setGreun(aan)
    sessionStorage.setItem(GREUN, aan ? "1" : "0")
  }

  const getal = (n: number) => n > 0 && <i>{n}</i>
  const vakLink = (naam: string, eigen = "") => {
    const vak = VAKKEN.find((v) => v.naam === naam)!
    return (
      <Link key={naam} href={vak.onderdelen[0].href} aria-current={plek?.vak === vak ? "page" : undefined} className={eigen}>
        {naam}
        {getal(vak.onderdelen.reduce((t, o) => t + (o.teller ? tellers[o.teller] : 0), 0))}
      </Link>
    )
  }
  const zoek = () => dispatchEvent(new Event(OPEN_ZOEKVENSTER))
  const nieuw = () => dispatchEvent(new Event(OPEN_NIEUW))

  return (
    <div className="crm crm-nieuw">
      <header className="kopbalk print:hidden">
        <div className="top">
          <Link href="/dashboard" aria-label="GRØNN Studio, naar Vandaag" className="logo">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/woordmerk-primair-antraciet.svg" alt="" className="[.donker_&]:hidden" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/woordmerk-primair.svg" alt="" className="hidden [.donker_&]:block" />
          </Link>
          <nav aria-label="Hoofdmenu" className="vakken">{VAKKEN.map((v) => vakLink(v.naam))}</nav>
          <button type="button" onClick={zoek} className="zoek" title="Ctrl K">
            <Icoon naam="zoek" /> <span>Zoek alles</span>
          </button>
          <button type="button" onClick={() => zetGreun(!greun)} aria-pressed={greun} className="rand">Vraag Greun</button>
          <button type="button" onClick={nieuw} className="vol breed">Nieuw</button>
          {vakLink("Meer", "rand smal")}
        </div>
        {plek && plek.vak.onderdelen.length > 1 && (
          <nav aria-label={`Onderdelen van ${plek.vak.naam}`} className="sub" ref={sub}>
            {plek.vak.onderdelen.map((o) => (
              <Link key={o.href} href={o.href} aria-current={plek.onderdeel === o ? "page" : undefined}>
                {o.naam}
                {getal(o.teller ? tellers[o.teller] : 0)}
              </Link>
            ))}
          </nav>
        )}
      </header>

      <div className="inhoud">{children}</div>

      {greun && (
        <aside aria-label="Greun" className="greun print:hidden">
          <div className="greunkop">
            <b>Greun</b>
            <span>{klantId ? "kent deze klant" : "kent je klanten"}</span>
            <button type="button" onClick={() => zetGreun(false)}>Sluit</button>
          </div>
          <div className="greuntekst">
            <Assistent key={klantId ?? "algemeen"} klantId={klantId} snel={klantId ? ["Vat deze klant samen", "Wat is de volgende stap?", "Schrijf een bericht voor de volgende stap"] : undefined} />
          </div>
        </aside>
      )}

      <nav aria-label="Menu" className="onder print:hidden">
        {vakLink("Vandaag")}
        {vakLink("Klanten")}
        <button type="button" onClick={nieuw} aria-label="Nieuw"><Icoon naam="plus" className="size-[26px]" /></button>
        {vakLink("Werk")}
        {vakLink("Geld")}
      </nav>
      <Melding />
      <Zoekvenster index={index} />
      <NieuwVenster />
    </div>
  )
}
