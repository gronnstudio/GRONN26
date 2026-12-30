"use client"

import { useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { VAKKEN } from "@/lib/crm/navigatie"
import { Icoon } from "../iconen"
import { OPEN_ZOEKVENSTER } from "../zoekvenster"

// Elk tabblad is een gewoon dashboardscherm in een kader; de schil laat daar het menu weg. Twee tabbladen staan
// half om half, bij drie krijgt het eerste de helft en de andere twee elk een kwart. Alles blijft zo staan tot
// je dit browsertabblad sluit.
type Tab = { id: number; start: string; pad: string; titel: string; zoom: number }
const BEWAAR = "gronn-naast"
const HIER = "/dashboard/naast"
const MAX = 3
let teller = 0
const maakTab = (pad = "", zoom = 1): Tab => ({ id: ++teller, start: pad, pad, titel: "", zoom })
const isScherm = (p: unknown): p is string => typeof p === "string" && /^\/dashboard(?![^/?#])/.test(p) && !p.startsWith(HIER)

function begin(): { tabs: Tab[]; samen: boolean } {
  let oud: { tabs?: { pad: string; zoom: number }[]; samen?: boolean } = {}
  try {
    oud = JSON.parse(sessionStorage.getItem(BEWAAR) ?? "{}")
  } catch {}
  let tabs = (oud.tabs ?? []).filter((t) => isScherm(t.pad)).slice(0, MAX).map((t) => maakTab(t.pad, Math.min(1.5, Math.max(0.5, Number(t.zoom) || 1))))
  const open = new URLSearchParams(location.search).get("open")
  if (isScherm(open)) tabs = [tabs.find((t) => t.pad === open) ?? maakTab(open), ...tabs.filter((t) => t.pad !== open)].slice(0, MAX)
  history.replaceState(null, "", HIER)
  while (tabs.length < 2) tabs.push(maakTab())
  return { tabs, samen: oud.samen !== false }
}

export function Naast() {
  const router = useRouter()
  const [tabs, setTabs] = useState<Tab[]>([])
  // De volgorde bepaalt de plek: de eerste is de grote. Los van `tabs`, want een kader dat verhuist laadt opnieuw.
  const [volgorde, setVolgorde] = useState<number[]>([])
  const [samen, setSamen] = useState(true)
  const kaders = useRef(new Map<number, HTMLIFrameElement>())

  useEffect(() => {
    const t = setTimeout(() => {
      const b = begin()
      setTabs(b.tabs)
      setVolgorde(b.tabs.map((x) => x.id))
      setSamen(b.samen)
    }, 0)
    return () => clearTimeout(t)
  }, [])

  // Waar ben je in elk kader? Dat geeft het tabblad zijn naam en onthoudt de plek.
  useEffect(() => {
    const t = setInterval(() => {
      setTabs((oud) => {
        const nieuw = oud.map((x) => {
          const w = kaders.current.get(x.id)?.contentWindow
          if (!w?.document?.title || !isScherm(w.location.pathname)) return x
          const pad = w.location.pathname + w.location.search
          const titel = w.document.title.split(" · ")[0].replace(/^GRØNN Studio$/, "Overzicht")
          return pad === x.pad && titel === x.titel ? x : { ...x, pad, titel }
        })
        return nieuw.some((x, i) => x !== oud[i]) ? nieuw : oud
      })
    }, 500)
    return () => clearInterval(t)
  }, [])

  const rij = volgorde.map((id) => tabs.find((t) => t.id === id)!)
  useEffect(() => {
    if (tabs.length) sessionStorage.setItem(BEWAAR, JSON.stringify({ samen, tabs: volgorde.map((id) => tabs.find((t) => t.id === id)).filter((t) => t?.pad).map((t) => ({ pad: t!.pad, zoom: t!.zoom })) }))
  }, [tabs, volgorde, samen])

  const wijzig = (id: number, w: Partial<Tab>) => setTabs(tabs.map((t) => (t.id === id ? { ...t, ...w } : t)))
  const vooraan = (id: number) => setVolgorde([id, ...volgorde.filter((x) => x !== id)])
  const erbij = () => {
    const t = maakTab()
    setTabs([...tabs, t])
    setVolgorde(samen ? [...volgorde, t.id] : [t.id, ...volgorde])
  }
  const sluit = (id: number) => {
    if (tabs.length === 1) return router.push("/dashboard")
    setTabs(tabs.filter((t) => t.id !== id))
    setVolgorde(volgorde.filter((x) => x !== id))
  }
  const naam = (t: Tab) => t.titel || (t.start ? "Laden" : "Nieuw tabblad")

  return (
    <main className="naast">
      <h1 className="weg-uit-beeld">Naast elkaar</h1>
      <div className="naastkop">
        <ul>
          {/* De tabbladen staan stil; alleen welke vooraan staat verandert. */}
          {tabs.map((t) => (
            <li key={t.id} data-voor={volgorde[0] === t.id || undefined}>
              <button type="button" aria-pressed={volgorde[0] === t.id} title={samen ? "Groot zetten" : undefined} onClick={() => vooraan(t.id)}>{naam(t)}</button>
              <button type="button" className="kruis" aria-label={`${naam(t)} sluiten`} onClick={() => sluit(t.id)}><Kruis /></button>
            </li>
          ))}
        </ul>
        {tabs.length < MAX && <button type="button" className="los" onClick={erbij}>Tabblad erbij</button>}
        <div role="group" aria-label="Weergave" className="keus">
          <button type="button" aria-pressed={samen} onClick={() => setSamen(true)}>Naast elkaar</button>
          <button type="button" aria-pressed={!samen} onClick={() => setSamen(false)}>Eén tegelijk</button>
        </div>
        <button type="button" className="los" onClick={() => router.push(rij[0]?.pad || "/dashboard")}>Terug</button>
      </div>
      <div className="delen" data-aantal={samen ? tabs.length : 1}>
        {tabs.map((t) => {
          const plek = volgorde.indexOf(t.id)
          return (
            <section key={t.id} aria-label={naam(t)} data-plek={plek} hidden={!samen && plek > 0}>
              {t.start ? (
                <>
                  <div className="deelkop">
                    <b>{naam(t)}</b>
                    <button type="button" aria-label={`Zoeken in ${naam(t)}`} onClick={() => kaders.current.get(t.id)?.contentWindow?.dispatchEvent(new Event(OPEN_ZOEKVENSTER))}><Icoon naam="zoek" /></button>
                    <button type="button" aria-label="Uitzoomen" disabled={t.zoom <= 0.5} onClick={() => wijzig(t.id, { zoom: Math.round(t.zoom * 10 - 1) / 10 })}>−</button>
                    <button type="button" className="procent" aria-label={`Zoom ${Math.round(t.zoom * 100)} procent, terug naar 100`} onClick={() => wijzig(t.id, { zoom: 1 })}>{Math.round(t.zoom * 100)}%</button>
                    <button type="button" aria-label="Inzoomen" disabled={t.zoom >= 1.5} onClick={() => wijzig(t.id, { zoom: Math.round(t.zoom * 10 + 1) / 10 })}>+</button>
                  </div>
                  <div className="kader">
                    <iframe
                      ref={(f) => void (f ? kaders.current.set(t.id, f) : kaders.current.delete(t.id))}
                      src={t.start}
                      title={naam(t)}
                      style={{ width: `${100 / t.zoom}%`, height: `${100 / t.zoom}%`, transform: `scale(${t.zoom})` }}
                    />
                  </div>
                </>
              ) : (
                <div className="kies">
                  <h2>Wat wil je hier openen?</h2>
                  <ul>
                    {VAKKEN.map((v) => (
                      <li key={v.naam}>
                        {v.onderdelen.map((o) => <button key={o.href} type="button" onClick={() => wijzig(t.id, { start: o.href, pad: o.href })}>{o.naam}</button>)}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          )
        })}
      </div>
    </main>
  )
}

const Kruis = () => <svg viewBox="0 0 24 24" aria-hidden><path d="M7 7l10 10M17 7L7 17" /></svg>
