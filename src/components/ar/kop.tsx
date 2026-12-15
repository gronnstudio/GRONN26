"use client"

import Link from "next/link"
import "./ar.css"
import { usePathname } from "next/navigation"
import { useEffect, useRef, useState, type MouseEvent } from "react"
import { track } from "@vercel/analytics"
import { Instellingen } from "@/components/weergave"
import "@/components/sneltoetsen.css"
import { Komeet } from "@/components/komeet"
import { T, kies } from "@/components/taal"
import { useTaal } from "@/components/taal-klant"
import type { L } from "@/lib/i18n"
import { Pijl } from "@/components/pijl"
import { MEGA } from "./mega"
import { FAMILIE } from "@/lib/familie"

const KENNIS: L = { nl: "Kennismaken", en: "Get in touch" }
const SLUIT: L = { nl: "Sluit", en: "Close" }
const OMHOOG: L = { nl: "Terug naar boven", en: "Back to top" }
const WEERGAVE: L = { nl: "Weergave", en: "Display" }

// De navigatie van de nieuwe site is één dock onderin, op telefoon en desktop
// (eigenaar, 14 nov 2026: "Kunnen we het menu helemaal vervangen voor dock?",
// koos Home, Projecten, Vijvers, Tuinen, Menu). Menu klapt de pil zelf omhoog
// open tot het menu met wat niet in het dock staat ("niks dubbel"). Bovenaan
// staat niets meer: geen logo, geen belknop (eigenaar, 14 nov 2026).
// de iconen en het glas van het oude dock, zonder tekst (eigenaar, 14 nov 2026: "laat de oude iconen en stijl staan van het dock. Zonder tekst")
// Sinds 13 dec 2026 zijn Vijvers en Tuinen één pagina Werk (eigenaar: "Eén
// pagina Werk"); hun twee vakken gaan naar Studio en Prijzen, zodat het dock op
// de telefoon vijf vakken houdt: Werk, Studio, Prijzen, Menu, Omhoog. Sinds
// 15 dec 2026 zeven: Journaal en Shop erbij (eigenaar).
const STUDIO = "M11 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM4 19c1-4 4-5.5 7-5.5s6 1.5 7 5.5"
const PRIJZEN = "M3.5 11.5 11 4h7v7l-7.5 7.5zM14.5 7.5v.01"
const DOCK: { href: string; naam: L; beweging: string; icoon: string }[] = [
  { href: "/werk", naam: { nl: "Werk", en: "Work" }, beweging: "spit", icoon: "M8 2.5h6M11 2.5v9M7 11.5h8v4a4 4 0 0 1-8 0z" },
  { href: "/over", naam: { nl: "Studio", en: "Studio" }, beweging: "knik", icoon: STUDIO },
  // één prijspagina (eigenaar, 11 dec 2026)
  { href: "/prijzen", naam: { nl: "Prijzen", en: "Prices" }, beweging: "plop", icoon: PRIJZEN },
]
// iconen in dezelfde lijnstijl als het dock in plaats van nummers (eigenaar, 14 nov 2026)
// Home staat in het paneel; zijn plek in het dock is voor Omhoog (eigenaar, 14 nov 2026)
const MEER = [
  { href: "/", naam: { nl: "Home", en: "Home" }, icoon: "M3.5 10 11 3.5l7.5 6.5M5.5 8.5v10h11v-10M9 18.5v-5h4v5" },
  { href: "/journaal", naam: { nl: "Journaal", en: "Journal" }, icoon: "M3 5.5c3-1 5.5-.5 8 1.5 2.5-2 5-2.5 8-1.5v12c-3-1-5.5-.5-8 1.5-2.5-2-5-2.5-8-1.5zM11 7v12" },
  { href: "/shop", naam: { nl: "Shop", en: "Shop" }, icoon: "M4.5 8h13l-1 11.5h-11zM8 8V6a3 3 0 0 1 6 0v2" },
  { href: "/tuinen/borderpakketten", naam: { nl: "Zelf aan de slag", en: "Do it yourself" }, icoon: "M6 19.5h10M11 19.5V10m0 0c-3 0-5-2-5-5.5 3 0 5 2 5 5.5zm0 0c3 0 5-2 5-5.5-3 0-5 2-5 5.5z" },
  { href: "/faq", naam: { nl: "Vragen", en: "Questions" }, icoon: "M11 19.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17zM8.6 8.6a2.5 2.5 0 1 1 3.4 2.3c-.6.3-1 .8-1 1.5v.6M11 15.6v.1" },
]

// Weergave: het toegankelijkheidspoppetje in een cirkel (eigenaar, 22 nov 2026), gelijk aan de backbone
const PALET = (
                  <svg viewBox="0 0 20 20" width="24" height="24" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="10" cy="10" r="7.6" />
                    <circle cx="10" cy="6.2" r="1.15" fill="currentColor" stroke="none" />
                    <path d="M6.4 8.3 10 9.1l3.6-.8M10 9.1v2.6m0 0-2 3.2m2-3.2 2 3.2" />
                  </svg>
)


// een kleine versie via Next's beeldoptimalisatie (de originelen zijn groot)
const beeldSrc = (pad: string) => `/_next/image?url=${encodeURIComponent(pad)}&w=828&q=75`

const isHier = (pad: string, href: string) => (href === "/" ? pad === "/" : pad === href || pad.startsWith(href + "/"))

export function ArKop() {
  const pad = usePathname()
  const taal = useTaal()
  const n = (t: L | string) => kies(t, taal)
  const [open, setOpen] = useState(false)
  // "inhoud" en "weergave" zijn de vaste panelen; elke andere waarde is een sectie uit MEGA
  const [tab, setTab] = useState<string>("inhoud")
  const [actief, setActief] = useState(0)
  const knop = useRef<HTMLButtonElement>(null)
  const weergaveKnop = useRef<HTMLButtonElement>(null)
  const mega = MEGA[tab]
  // desktop: een klik op Shop opent het megamenu; is het open,
  // dan wisselt aanwijzen van sectie. Niet meer openen bij aanwijzen: de dock
  // staat onderin, dus elke muisbeweging erheen klapte menu's open en dicht
  // (Nick, 11 dec 2026: "werkt niet soepel genoeg").
  // sinds 15 dec 2026 overal hetzelfde dock (eigenaar: "geen uitzonderingen"): Shop is
  // ook op desktop gewoon een link, geen megamenu meer
  const kanWijzen = () => false
  const klik = (e: MouseEvent, href: string) => {
    if (!MEGA[href] || !kanWijzen()) return
    e.preventDefault()
    if (open && tab === href) { setOpen(false); return }
    setTab(href); setActief(0); setOpen(true)
  }
  const wijs = (href: string) => {
    if (!open || !MEGA[tab] || !MEGA[href] || href === tab) return
    setTab(href); setActief(0)
  }
  // de beelden alvast laden zodra iemand de dock nadert, klein via de beeldoptimalisatie
  const geladen = useRef(false)
  const laadVooruit = () => {
    if (geladen.current || !kanWijzen()) return
    geladen.current = true
    Object.values(MEGA).flatMap((m) => m.links).forEach((l) => { const i = new Image(); i.src = beeldSrc(l.beeld) })
  }
  // bovenaan staat alleen de pijl; na scrollen wordt het de oranje knop met voortgangsring (eigenaar, 14 nov 2026)
  const [boven, setBoven] = useState(true)
  const naarBoven = () => scrollTo({ top: 0, behavior: document.documentElement.classList.contains("stil") || matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })
  useEffect(() => {
    const meet = () => setBoven(scrollY < 48)
    meet()
    addEventListener("scroll", meet, { passive: true })
    return () => removeEventListener("scroll", meet)
  }, [pad])

  const [vorig, setVorig] = useState(pad)
  if (pad !== vorig) {
    setVorig(pad)
    setOpen(false)
  }

  useEffect(() => {
    document.documentElement.classList.toggle("ar-open", open)
    if (!open) return
    // Esc: de focus terug naar de knop die het paneel opende (op desktop Weergave aan de rand)
    const terug = tab === "weergave" && matchMedia("(min-width: 1024px)").matches ? weergaveKnop : knop
    const toets = (e: KeyboardEvent) => e.key === "Escape" && (setOpen(false), terug.current?.focus())
    document.addEventListener("keydown", toets)
    return () => document.removeEventListener("keydown", toets)
  }, [open, tab])

  return (
    <>

      <button type="button" className="ar-scherm" tabIndex={-1} aria-hidden onClick={() => setOpen(false)} />

      <nav className="ar-dock" data-open={open || undefined} data-mega={(open && mega) ? "" : undefined} onPointerEnter={laadVooruit} onFocus={laadVooruit} aria-label={n({ nl: "Hoofdmenu", en: "Main menu" })}>
        <div className="ar-dock-vel" id="ar-dock-menu" inert={!open}>
          <div className="ar-dock-vel-binnen">
            <div className="ar-dock-vel-inhoud">
              <div className="ar-dock-top">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/brand/woordmerk-primair-antraciet.svg" alt="GRØNN Studio" className="ls-logo-licht" />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/brand/woordmerk-primair.svg" alt="GRØNN Studio" className="ls-logo-donker" />
                <p className="ar-lbl"><T t={tab === "weergave" ? { nl: "Weergave", en: "Display" } : mega ? mega.titel : "Menu"} /></p>
              </div>
              {tab === "weergave" ? (
                <div className="ar-weergave"><Instellingen smal zonderLayout /></div>
              ) : mega ? (
                <div className="ar-mega" key={tab}>
                  <ul className="ar-mega-lijst">
                    {mega.links.map((l, i) => (
                      <li key={l.naam.nl}>
                        <Link href={l.href} transitionTypes={["schuif"]} className="ar-mega-link" data-actief={i === actief || undefined} onClick={() => setOpen(false)} onMouseEnter={() => setActief(i)} onFocus={() => setActief(i)}>
                          <span className="ar-mega-naam"><T t={l.naam} /><Pijl richting="e" className="ar-mega-pijl" /></span>
                          <span className="ar-mega-sub"><T t={l.sub} /></span>
                        </Link>
                      </li>
                    ))}
                    <li className="ar-mega-alles">
                      <Link href={mega.alles.href} transitionTypes={["schuif"]} className="ar-knop ar-knop-oranje" onClick={() => setOpen(false)}><T t={mega.alles.naam} /> <Pijl richting="e" /></Link>
                    </li>
                  </ul>
                  <div className="ar-mega-beeld" aria-hidden>
                    {mega.links.map((l, i) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img key={l.naam.nl} src={beeldSrc(l.beeld)} alt="" decoding="async" data-actief={i === actief || undefined} />
                    ))}
                  </div>
                </div>
              ) : (
                <ol className="ar-dock-lijst">
                  {MEER.map((p) => (
                    <li key={p.href}>
                      <Link href={p.href} transitionTypes={["schuif"]} className="ar-dock-link" aria-current={isHier(pad, p.href) ? "page" : undefined}>
                        <svg className="ar-dock-ico" viewBox="0 0 22 22" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={p.icoon} /></svg>
                        <span className="ar-dock-naam"><T t={p.naam} /></span>
                      </Link>
                    </li>
                  ))}
                </ol>
              )}
              {tab === "inhoud" && !mega && (
                <div className="ar-familie">
                  <p className="ar-lbl"><T t={{ nl: "De familie", en: "The family" }} /></p>
                  {FAMILIE.map((f) => (
                    <a key={f.id} href={f.href} className="ar-familie-link">
                      {f.naam} <Pijl richting="ne" />
                    </a>
                  ))}
                </div>
              )}
              <div className="ar-dock-voet" data-tab={tab}>
                {tab === "inhoud" && (
                  <Link href="/kennismaken" className="ar-knop ar-knop-oranje" transitionTypes={["schuif"]} onClick={() => track("cta_kennismaken", { plek: "dock" })}><T t={KENNIS} /></Link>
                )}
                {/* WhatsApp staat niet meer in het menu (eigenaar, 13 dec 2026: "haal whatsapp uit menu, doet afbreuk");
                    op de telefoon in de voet en in Snel geregeld, op desktop links aan de rand */}
                <button type="button" className="ar-rondknop" aria-pressed={tab === "weergave"} aria-label={n(WEERGAVE)} title={n(WEERGAVE)} onClick={() => setTab(tab === "weergave" ? "inhoud" : "weergave")}>
                  {PALET}
                </button>
              </div>
            </div>
          </div>
        </div>

        <Komeet />
        <ul className="ar-dock-rij">
          {/* desktop: Home vooraan in de rij (eigenaar, 14 nov 2026: "we hebben plek voor home") */}
          <li className="ar-dock-alleen-breed">
            <Link href="/" transitionTypes={["schuif"]} className="ar-dock-vak" aria-current={pad === "/" ? "page" : undefined}>
              <svg viewBox="0 0 22 22" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={MEER[0].icoon} /></svg>
              <span className="ar-dock-label">Home</span>
            </Link>
          </li>
          {DOCK.map((d) => (
            <li key={d.href}>
              <Link href={d.href} transitionTypes={["schuif"]} className="ar-dock-vak menu-icoon" data-beweging={d.beweging} onClick={(e) => klik(e, d.href)} onMouseEnter={() => wijs(d.href)} aria-expanded={MEGA[d.href] ? open && tab === d.href : undefined} aria-label={n(d.naam)} title={n(d.naam)} aria-current={isHier(pad, d.href) ? "page" : undefined}>
                <svg viewBox="0 0 22 22" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={d.icoon} /></svg>
                {/* telefoon: alleen het actieve vak draagt zijn naam (eigenaar, 14 nov 2026); desktop: elk vak, de dock is daar volle breedte */}
                <span className="ar-dock-label" aria-hidden><T t={d.naam} /></span>
              </Link>
            </li>
          ))}
          {/* desktop: de dock heeft de ruimte, dus ook deze pagina's direct erin (eigenaar, 14 nov 2026: "maak menu meer items, we hebben de plek!") */}
          {/* Vragen staat op desktop alleen in de voet en ⌘K (11 dec 2026); Studio en Prijzen staan sinds 13 dec 2026 in DOCK */}
          {MEER.filter((p) => p.href !== "/" && p.href !== "/tuinen/borderpakketten" && p.href !== "/faq").map((p) => (
            // Journaal en Shop ook op de telefoon, zeven vakken zonder labels (eigenaar, 15 dec 2026: "Behoud het dock! Kijk of er meer items inkunnen")
            <li key={p.href} className={p.href === "/journaal" || p.href === "/shop" ? undefined : "ar-dock-alleen-breed"}>
              <Link href={p.href} transitionTypes={["schuif"]} className="ar-dock-vak" aria-label={n(p.naam)} onClick={(e) => klik(e, p.href)} onMouseEnter={() => wijs(p.href)} aria-expanded={MEGA[p.href] ? open && tab === p.href : undefined} aria-current={isHier(pad, p.href) ? "page" : undefined}>
                <svg viewBox="0 0 22 22" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={p.icoon} /></svg>
                <span className="ar-dock-label"><T t={p.naam} /></span>
              </Link>
            </li>
          ))}
          <li className="ar-dock-alleen-breed">
            <Link href="/kennismaken" transitionTypes={["schuif"]} className="ar-dock-vak ar-dock-kennis" onClick={() => track("cta_kennismaken", { plek: "dock-breed" })}>
              <span className="ar-dock-label"><T t={KENNIS} /></span>
            </Link>
          </li>
          <li className="ar-dock-niet-breed">
            <button ref={knop} type="button" className="ar-dock-vak" aria-expanded={open} aria-controls="ar-dock-menu" aria-label={open ? n({ nl: "Sluit het menu", en: "Close the menu" }) : "Menu"} title={open ? n(SLUIT) : "Menu"} onClick={() => { setOpen(!open); setTab("inhoud") }}>
              {/* vier stippen als vier perkjes; open worden ze een kruis */}
              <svg viewBox="0 0 22 22" aria-hidden fill="currentColor">
                {open ? <path d="M5 5l12 12M17 5 5 17" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /> : <><circle cx="6.5" cy="6.5" r="2.2" /><circle cx="15.5" cy="6.5" r="2.2" /><circle cx="6.5" cy="15.5" r="2.2" /><circle cx="15.5" cy="15.5" r="2.2" /></>}
              </svg>
              <span className="ar-dock-label ar-dock-label-breed" aria-hidden><T t={open ? SLUIT : "Menu"} /></span>
            </button>
          </li>
          {/* Omhoog achteraan, na de vier stippen, zoals in het oude dock (eigenaar, 14 nov 2026);
              op desktop los van het dock, rechtsonder (eigenaar, 13 dec 2026) */}
          <li className="ar-dock-niet-breed">
            <button type="button" className="ar-dock-vak ar-dock-omhoog" disabled={boven} aria-label={n(OMHOOG)} title={n(OMHOOG)} onClick={naarBoven}>
              <svg viewBox="0 0 64 48" aria-hidden className="ar-omhoog-ring"><rect x="3" y="3" width="58" height="42" rx="21" pathLength="1" /></svg>
              {/* 22px groot, dus dikkere lijn: zo even dik als de iconen van 30px (eigenaar, 14 nov 2026) */}
              <svg viewBox="0 0 22 22" aria-hidden fill="none" stroke="currentColor" strokeWidth="2.45" strokeLinecap="round" strokeLinejoin="round"><path d="M11 18V4M5 10l6-6 6 6" /></svg>
            </button>
          </li>
        </ul>
      </nav>


      {/* desktop: terug naar boven los van het dock, rechtsonder (eigenaar, 13 dec 2026:
          "zet de back to top knop los van dock op desktop, tablet in dock en mobiel ook") */}
      <button type="button" className="ar-omhoog-los" disabled={boven} aria-label={n(OMHOOG)} title={n(OMHOOG)} onClick={naarBoven}>
        <svg viewBox="0 0 64 64" aria-hidden className="ar-omhoog-ring"><rect x="2.5" y="2.5" width="59" height="59" rx="29.5" pathLength="1" /></svg>
        <svg viewBox="0 0 22 22" aria-hidden fill="none" stroke="currentColor" strokeWidth="2.45" strokeLinecap="round" strokeLinejoin="round"><path d="M11 18V4M5 10l6-6 6 6" /></svg>
      </button>
      {/* desktop: Weergave links aan de rand, direct onder Sneltoetsen, in dezelfde
          ronde stijl (eigenaar, 13 dec 2026: "zet de toegankelijkheid recht onder
          sneltoetsen en maak alles in een zelfde stijl"). Opent hetzelfde paneel als
          voorheen in de rij; op de telefoon blijft Weergave in het menu. */}
      <button ref={weergaveKnop} type="button" className="rand-knop weergave-rand" aria-expanded={open && tab === "weergave"} aria-controls="ar-dock-menu" aria-label={n(WEERGAVE)} title={n(WEERGAVE)} onClick={() => { const aan = open && tab === "weergave"; setOpen(!aan); setTab("weergave") }}>
        {PALET}
      </button>
    </>
  )
}
