"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { Assistent } from "@/components/beheer/assistent"
import { KleurKeuze } from "@/components/beheer/kleur"
import { GROEPEN, HOOFD, onderdeelVan, type Onderdeel } from "@/lib/crm/navigatie"
import { Icoon } from "./iconen"
import { KlantTabs } from "./klant-tabs"
import { Melding } from "./melding"
import { NieuwVenster, OPEN_NIEUW } from "./nieuw"
import { OPEN_ZOEKVENSTER, Zoekvenster, type Treffer } from "./zoekvenster"

// De schil van het bedrijfssysteem (eigenaar, 29 okt 2026: "het moest
// dashboard helemaal vervangen door een nieuw systeem"): links een
// inklapbare zijbalk met alle onderdelen, "+ Nieuw" en zoeken (⌘K), in het
// midden de pagina, rechts Grønn als zijpaneel (⌘J). Grønn weet op een
// klantkaart vanzelf over welke klant het gaat. Eerst alleen voor desktop;
// sinds 2 nov 2026 ook op de telefoon (Nick: "kun je dashboard ook mobiel
// vriendelijk maken"): onder lg een balk bovenaan, de zijbalk schuift als
// menu over de pagina en Grønn vult het scherm. Sinds 23 dec 2026 (richting A)
// vijf vaste onderdelen, de rest in Rekenen en Bedrijf, en op de telefoon een
// balk onderaan: Vandaag, Klanten, Nieuw, Planning, Meer.
const KEY = "gronn-crm-schil"
/** Opent Grønn van buiten de schil, bijvoorbeeld vanaf een klantkaart. */
export const OPEN_GRØNN = "crm-gronn"

export function Schil({ index, tellers, namen, children }: { index: Treffer[]; tellers: Record<NonNullable<Onderdeel["teller"]>, number>; namen: Record<string, string>; children: React.ReactNode }) {
  const pad = usePathname()
  const actief = onderdeelVan(pad)
  const klantId = /^\/dashboard\/klanten\/([^/]+)/.exec(pad)?.[1]
  const [smal, setSmal] = useState(false)
  const [menu, setMenu] = useState(false)
  // Het telefoonmenu als dialoog: focus erin, Esc sluit, de pagina erachter is inert, en bij
  // sluiten gaat de focus terug naar de Menu-knop.
  const menuKnop = useRef<HTMLButtonElement>(null)
  const sluitKnop = useRef<HTMLButtonElement>(null)
  const wasOpen = useRef(false)
  useEffect(() => {
    if (menu) {
      sluitKnop.current?.focus()
      const esc = (e: KeyboardEvent) => e.key === "Escape" && setMenu(false)
      // Wordt het scherm breed genoeg voor de zijbalk (draaien, venster groter), dan gaat het menu dicht.
      const breed = matchMedia("(min-width: 1024px)")
      const dicht = () => breed.matches && setMenu(false)
      addEventListener("keydown", esc)
      breed.addEventListener("change", dicht)
      wasOpen.current = true
      return () => {
        removeEventListener("keydown", esc)
        breed.removeEventListener("change", dicht)
      }
    }
    if (wasOpen.current) menuKnop.current?.focus()
    wasOpen.current = false
  }, [menu])
  const [grønn, setGrønn] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => {
      try {
        const s = JSON.parse(localStorage.getItem(KEY) || "{}")
        setSmal(!!s.smal)
        setGrønn(!!s.grønn)
      } catch {}
    }, 0)
    return () => clearTimeout(t)
  }, [])
  const bewaar = (s: { smal: boolean; grønn: boolean }) => {
    try {
      localStorage.setItem(KEY, JSON.stringify(s))
    } catch {}
  }
  const zetSmal = (v: boolean) => (setSmal(v), bewaar({ smal: v, grønn }))
  const zetGrønn = (v: boolean) => (setGrønn(v), bewaar({ smal, grønn: v }))

  useEffect(() => {
    const toets = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "j") {
        e.preventDefault()
        setGrønn((g) => {
          bewaar({ smal, grønn: !g })
          return !g
        })
      }
    }
    const open = () => {
      setGrønn(true)
      bewaar({ smal, grønn: true })
    }
    addEventListener("keydown", toets)
    addEventListener(OPEN_GRØNN, open)
    return () => {
      removeEventListener("keydown", toets)
      removeEventListener(OPEN_GRØNN, open)
    }
  }, [smal])

  const item = "flex h-[38px] items-center gap-3 rounded-[8px] px-2.5 text-[14px] font-medium transition-colors"
  // Op de telefoon is het menu altijd breed: ingeklapt heeft daar geen zin.
  const klein = smal && !menu
  const link = (o: Onderdeel) => {
    const hier = actief?.href === o.href
    const n = o.teller ? tellers[o.teller] : 0
    return (
      <li key={o.href}>
        <Link href={o.href} aria-current={hier ? "page" : undefined} title={klein ? o.naam : undefined} className={`${item} relative ${klein ? "justify-center !px-0" : ""} ${hier ? "bg-inkt text-grond" : "text-gedempt hover:text-inkt"}`}>
          <Icoon naam={o.icoon} />
          <span className={klein ? "sr-only" : "flex-1 whitespace-nowrap"}>{o.naam}</span>
          {n > 0 && (klein ? <span className="absolute top-1.5 right-1.5 size-[7px] rounded-full bg-accent"><span className="sr-only">{n}</span></span> : <span className="crm-cijfer text-[13px] font-semibold">{n}</span>)}
        </Link>
      </li>
    )
  }
  // De balk onderaan op telefoon en tablet. Alles in px: de balk groeit niet mee met de tekst.
  const vak = (hier: boolean) => `grid h-[62px] cursor-pointer content-center justify-items-center gap-[3px] text-[12px] ${hier ? "font-bold text-inkt" : "font-medium text-gedempt"}`
  const balkLink = (o: Onderdeel) => (
    <Link href={o.href} aria-current={actief?.href === o.href ? "page" : undefined} className={vak(actief?.href === o.href)}>
      <Icoon naam={o.icoon} className="size-[22px]" /> {o.naam}
    </Link>
  )
  return (
    <div className="crm min-h-svh print:block print:min-w-0 print:bg-white lg:grid lg:grid-cols-[auto_minmax(0,1fr)_auto]">
      {menu && <div aria-hidden onClick={() => setMenu(false)} className="fixed inset-0 z-40 bg-black/40 lg:hidden" />}
      <aside
        id="crm-menu"
        aria-label="Systeem"
        {...(menu ? { role: "dialog", "aria-modal": true } : {})}
        // Elke link in het menu sluit het op de telefoon, ook als alleen ?nieuw=1 of #nieuw verandert.
        onClick={(e) => (e.target as Element).closest("a") && setMenu(false)}
        className={`flex h-svh flex-col border-r border-lijn bg-zijbalk print:hidden max-lg:fixed max-lg:inset-y-0 max-lg:right-0 max-lg:z-50 max-lg:w-[min(300px,85vw)] lg:sticky lg:top-0 ${menu ? "" : "max-lg:hidden"} ${klein ? "lg:w-[64px]" : "lg:w-[228px]"}`}
      >
        <div className={`flex h-[64px] shrink-0 items-center ${klein ? "justify-center" : "justify-between pr-2 pl-6"}`}>
          {!klein && (
            <Link href="/dashboard" aria-label="GRØNN Studio, naar Vandaag">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/woordmerk-primair-antraciet.svg" alt="" className="h-[15px] w-auto [.donker_&]:hidden" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/woordmerk-primair.svg" alt="" className="hidden h-[15px] w-auto [.donker_&]:block" />
            </Link>
          )}
          <button type="button" onClick={() => zetSmal(!smal)} aria-label={klein ? "Zijbalk uitklappen" : "Zijbalk inklappen"} title={klein ? "Uitklappen" : "Inklappen"} className="crm-knop-stil crm-knop-klein size-[32px] !px-0 max-lg:hidden">
            <Icoon naam={klein ? "uitklappen" : "inklappen"} className="size-[16px]" />
          </button>
          <button ref={sluitKnop} type="button" onClick={() => setMenu(false)} aria-label="Menu sluiten" className="crm-knop-stil size-[44px] !px-0 lg:hidden">
            <Icoon naam="sluit" />
          </button>
        </div>

        <div className={klein ? "px-2" : "px-3.5"}>
          <button type="button" onClick={() => (setMenu(false), dispatchEvent(new Event(OPEN_ZOEKVENSTER)))} className={`${item} w-full cursor-pointer border border-lijn bg-vlak text-gedempt hover:text-inkt ${klein ? "justify-center !px-0" : ""}`} title="Zoeken (Ctrl K)">
            <Icoon naam="zoek" />
            <span className={klein ? "sr-only" : "flex-1 text-left"}>Zoeken</span>
          </button>
        </div>

        <nav aria-label="Onderdelen" className={`mt-3 flex-1 overflow-y-auto pb-4 ${klein ? "px-2" : "px-3.5"}`}>
          <ul className="m-0 grid list-none gap-0.5 p-0">{HOOFD.map(link)}</ul>
          <div className="mt-3 grid gap-0.5 border-t border-lijn pt-3">
            {GROEPEN.map((g) => {
              const binnen = g.onderdelen.some((o) => o.href === actief?.href)
              return (
                // key: wie via zoeken in een andere groep belandt, ziet die groep open.
                <details key={`${g.naam}-${binnen}`} open={binnen} className="group">
                  <summary title={klein ? g.naam : undefined} className={`${item} cursor-pointer list-none text-gedempt hover:text-inkt [&::-webkit-details-marker]:hidden ${klein ? "justify-center !px-0" : ""}`}>
                    <Icoon naam={g.icoon} />
                    <span className={klein ? "sr-only" : "flex-1"}>{g.naam}</span>
                    {!klein && <Icoon naam="uitklappen" className="size-[14px] group-open:rotate-90" />}
                  </summary>
                  <ul className={`m-0 grid list-none gap-0.5 p-0 ${klein ? "" : "pl-3"}`}>{g.onderdelen.map(link)}</ul>
                </details>
              )
            })}
          </div>
        </nav>

        <div className={`grid gap-1 border-t border-lijn py-3 ${klein ? "px-2" : "px-3.5"}`}>
          <button type="button" onClick={() => (zetGrønn(!grønn), setMenu(false))} aria-pressed={grønn} className={`${item} w-full cursor-pointer ${grønn ? "text-inkt" : "text-gedempt hover:text-inkt"} ${klein ? "justify-center !px-0" : ""}`} title="Grønn (Ctrl J)">
            <Icoon naam="grønn" />
            <span className={klein ? "sr-only" : "flex-1 text-left"}>Vraag Grønn</span>
          </button>
          {!klein && (
            <div className="mt-1">
              <KleurKeuze />
            </div>
          )}
          <div className={`mt-1 flex ${klein ? "flex-col items-center gap-1" : "gap-1 px-1"}`}>
            <Link href="/" className="crm-knop-stil crm-knop-klein" title="Naar de website">
              <Icoon naam="site" className="size-[15px]" />
              <span className={klein ? "sr-only" : ""}>Site</span>
            </Link>
            <a href="/api/uitloggen" className="crm-knop-stil crm-knop-klein" title="Uitloggen">
              <Icoon naam="uit" className="size-[15px]" />
              <span className={klein ? "sr-only" : ""}>Uitloggen</span>
            </a>
          </div>
        </div>
      </aside>

      <div inert={menu} className="@container min-w-0 max-lg:pb-[calc(84px+env(safe-area-inset-bottom))]"><KlantTabs namen={namen} />{children}<Melding /></div>

      {grønn && (
        <aside aria-label="Grønn" className="flex h-svh flex-col border-l border-lijn bg-vlak print:hidden max-lg:fixed max-lg:inset-0 max-lg:z-50 lg:sticky lg:top-0 lg:w-[380px]">
          <div className="flex h-[60px] shrink-0 items-center justify-between border-b border-lijn px-4">
            <span className="flex items-center gap-2 font-semibold">
              <Icoon naam="grønn" className="size-[18px] text-accent-tekst" /> Grønn
              <span className="crm-badge crm-badge-stil">{klantId ? "kent deze klant" : "kent je klanten"}</span>
            </span>
            <button type="button" onClick={() => zetGrønn(false)} aria-label="Grønn sluiten" className="crm-knop-stil crm-knop-klein size-[32px] !px-0">
              <Icoon naam="sluit" className="size-[16px]" />
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-4">
            <Assistent
              key={klantId ?? "algemeen"}
              klantId={klantId}
              snel={klantId ? ["Vat deze klant samen", "Wat ontbreekt nog in de opname?", "Is de prijs scherp genoeg?", "Schrijf een bericht voor de volgende stap"] : undefined}
            />
          </div>
        </aside>
      )}
      <nav inert={menu} aria-label="Snel" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-lijn bg-vlak pb-[env(safe-area-inset-bottom)] lg:hidden print:hidden">
        {balkLink(HOOFD[0])}
        {balkLink(HOOFD[1])}
        <button type="button" onClick={() => dispatchEvent(new Event(OPEN_NIEUW))} className={vak(false)}>
          <Icoon naam="plus" className="size-[22px]" /> Nieuw
        </button>
        {balkLink(HOOFD[2])}
        <button ref={menuKnop} type="button" onClick={() => setMenu(true)} aria-expanded={menu} aria-controls="crm-menu" className={vak(false)}>
          <Icoon naam="menu" className="size-[22px]" /> Meer
        </button>
      </nav>
      <Zoekvenster index={index} />
      <NieuwVenster />
    </div>
  )
}
