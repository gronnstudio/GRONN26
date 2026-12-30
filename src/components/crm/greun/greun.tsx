"use client"

import Link from "next/link"
import { useCallback, useEffect, useRef, useState } from "react"
import { doeVoorstel, draaiTerug } from "@/app/dashboard/greun-acties"
import { hardop, inWoorden, jaOfNee, naGreun, uitspraak, type Link as Schermlink, type Terug, type Voorstel } from "@/lib/crm/greun"
import { GeenMicrofoon, kanMeeluisteren, leesVoor, luisterMee, neemOp, speel, verstaMetBrowser, wekGeluid } from "./spraak"

// Het gesprek met Greun, op elk scherm. Nick typt of praat, Greun antwoordt en zet dingen klaar.
// Er verandert pas iets als Nick op Doen tikt of ja zegt, en daarna kan het nog terug.
// Praatte Nick, dan praat Greun terug; typte hij, dan blijft het stil.

type Klaargezet = { v: Voorstel; stand: "open" | "gedaan" | "niet"; terug?: Terug; fout?: string }
type Beurt = { rol: "nick" | "greun"; tekst: string; voorstellen?: Klaargezet[]; links?: Schermlink[] }
type Stand = "rust" | "luistert" | "verstaat" | "denkt" | "praat"

export const OPEN_GREUN = "gronn-greun"
/** Opent Greun vanaf een ander onderdeel: met een vraag, of om te praten. */
export const roepGreun = (d: { vraag?: string; praat?: boolean } = {}) => dispatchEvent(new CustomEvent(OPEN_GREUN, { detail: d }))

const BEWAARD = "gronn-greun-gesprek"
const SNEL = ["Wat moet ik vandaag doen?", "Wie moet mij nog betalen?", "Wat staat er deze week in de agenda?"]
const SNEL_KLANT = ["Vat deze klant samen", "Wat is de volgende stap?", "Schrijf een bericht over de volgende stap"]
const WAT = { rust: "", luistert: "Ik luister", verstaat: "Even verstaan", denkt: "Even denken", praat: "Greun praat" }

/** Het gesprek voor het model, met wat Nick op het scherm met een voorstel deed. */
const voorModel = (beurten: Beurt[]) =>
  beurten.map((b) => ({
    rol: b.rol,
    tekst: b.tekst,
    na: b.voorstellen?.map((k) => `${inWoorden(k.v).kop}: ${k.stand === "gedaan" ? "bevestigd en gedaan" : k.stand === "niet" ? "niet gedaan" : "nog niet bevestigd"}`).join("; "),
  })).map((b, i, alle) => ({ rol: b.rol, tekst: b.rol === "nick" && alle[i - 1]?.na ? `[Op het scherm: ${alle[i - 1].na}]\n${b.tekst}` : b.tekst }))

export function Greun({ open, zetOpen, klantId, spraak }: { open: boolean; zetOpen: (aan: boolean) => void; klantId?: string; spraak: boolean }) {
  const [beurten, setBeurten] = useState<Beurt[]>([])
  const [tekst, setTekst] = useState("")
  const [stand, setStand] = useState<Stand>("rust")
  const [mee, setMee] = useState(false)
  const [kanMee, setKanMee] = useState(false)
  // Wat er nu loopt. Iets nieuws breekt het oude af: praat Greun en tik je op Praat, dan is hij stil.
  const loopt = useRef<{ stop: AbortController; klaar: AbortController } | null>(null)
  const nu = useRef<Beurt[]>([])
  const einde = useRef<HTMLDivElement>(null)

  const zet = useCallback((f: (b: Beurt[]) => Beurt[]) => {
    nu.current = f(nu.current).slice(-40)
    setBeurten(nu.current)
    try {
      localStorage.setItem(BEWAARD, JSON.stringify(nu.current))
    } catch {}
  }, [])

  useEffect(() => {
    const t = setTimeout(() => {
      setKanMee(kanMeeluisteren())
      try {
        nu.current = JSON.parse(localStorage.getItem(BEWAARD) || "[]")
        setBeurten(nu.current)
        // De gesprekken van vóór 23 dec 2026 stonden per klant; die ruimen we op.
        Object.keys(localStorage).filter((k) => k.startsWith("gronn-assistent")).forEach((k) => localStorage.removeItem(k))
      } catch {}
    }, 0)
    return () => {
      clearTimeout(t)
      loopt.current?.stop.abort()
    }
  }, [])
  useEffect(() => {
    if (open) einde.current?.scrollIntoView({ block: "end" })
  }, [beurten, open, stand])

  const begin = () => {
    loopt.current?.stop.abort()
    return (loopt.current = { stop: new AbortController(), klaar: new AbortController() })
  }
  const stil = () => {
    loopt.current?.stop.abort()
    setStand("rust")
  }

  const wijzig = (beurt: Beurt, i: number, wat: Partial<Klaargezet>) =>
    zet((alle) => alle.map((b) => (b.voorstellen && b.voorstellen[i]?.v === beurt.voorstellen?.[i]?.v ? { ...b, voorstellen: b.voorstellen.map((k, j) => (j === i ? { ...k, ...wat } : k)) } : b)))
  const bevestig = async (beurt: Beurt, i: number) => {
    const r = await doeVoorstel(beurt.voorstellen![i].v).catch(() => ({ fout: "Het lukte niet. Probeer het nog eens." }))
    wijzig(beurt, i, "fout" in r ? { fout: r.fout } : { stand: "gedaan", terug: r.terug, fout: undefined })
    return !("fout" in r)
  }
  const terug = async (beurt: Beurt, i: number) => {
    const mis = await draaiTerug(beurt.voorstellen![i].terug!).catch(() => "Terugdraaien lukte niet.")
    wijzig(beurt, i, mis ? { fout: mis } : { stand: "open", terug: undefined, fout: undefined })
  }

  const zeg = async (antwoord: string, l: { stop: AbortController }) => {
    const zin = hardop(antwoord)
    if (!zin || l.stop.signal.aborted) return
    setStand("praat")
    try {
      if (!spraak) throw new Error("geen stem")
      const r = await fetch("/api/assistent/stem", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ tekst: zin }), signal: l.stop.signal })
      if (!r.ok) throw new Error("geen stem")
      await speel(await r.arrayBuffer(), l.stop.signal)
    } catch {
      if (!l.stop.signal.aborted) await leesVoor(uitspraak(zin), l.stop.signal)
    }
  }

  const vraag = async (zin: string, gesproken = false) => {
    const v = zin.trim()
    if (!v) return
    const l = begin()
    const eerder = nu.current
    zet((b) => [...b, { rol: "nick", tekst: v }])
    setTekst("")
    setStand("denkt")

    let antwoord: Beurt
    const vorige = eerder.at(-1)
    const staatOpen = vorige?.voorstellen?.flatMap((k, i) => (k.stand === "open" ? [i] : [])) ?? []
    const besluit = staatOpen.length ? jaOfNee(v) : undefined
    if (besluit === "ja") {
      let goed = true
      for (const i of staatOpen) goed = (await bevestig(vorige!, i)) && goed
      antwoord = { rol: "greun", tekst: goed ? "Gedaan." : "Niet alles lukte. Kijk even bij het voorstel hierboven." }
    } else if (besluit === "nee") {
      staatOpen.forEach((i) => wijzig(vorige!, i, { stand: "niet" }))
      antwoord = { rol: "greun", tekst: "Goed, dan doe ik niets." }
    } else {
      try {
        const alles = voorModel([...eerder, { rol: "nick", tekst: v }])
        const r = await fetch("/api/assistent", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ vraag: alles.at(-1)!.tekst, eerder: alles.slice(0, -1), klantId }), signal: l.stop.signal })
        if (!r.ok) throw new Error()
        const d = (await r.json()) as { antwoord: string; voorstellen?: Voorstel[]; links?: Schermlink[] }
        antwoord = { rol: "greun", tekst: d.antwoord, voorstellen: d.voorstellen?.map((x) => ({ v: x, stand: "open" })), links: d.links }
      } catch {
        if (l.stop.signal.aborted) return
        antwoord = { rol: "greun", tekst: "Ik kan de server niet bereiken. Probeer het zo nog eens." }
      }
    }
    if (l.stop.signal.aborted) return
    zet((b) => [...b, antwoord])
    if (gesproken) {
      await zeg(antwoord.tekst, l)
      if (l.stop.signal.aborted) return
      // Vroeg Greun iets of staat er iets klaar, dan luistert hij vanzelf naar het antwoord.
      if (antwoord.voorstellen?.length || hardop(antwoord.tekst).endsWith("?")) return praat()
    }
    setStand("rust")
  }

  const praat = async () => {
    const l = begin()
    wekGeluid()
    setStand("luistert")
    try {
      let zin: string
      if (spraak) {
        const opname = await neemOp(l.stop.signal, l.klaar.signal)
        if (l.stop.signal.aborted) return
        if (!opname) return setStand("rust")
        setStand("verstaat")
        const r = await fetch("/api/assistent/verstaan", { method: "POST", headers: { "Content-Type": opname.type }, body: opname, signal: l.stop.signal })
        if (!r.ok) throw new Error("Ik kon je niet verstaan. Probeer het nog eens of typ je vraag.")
        zin = ((await r.json()) as { tekst: string }).tekst
      } else zin = await verstaMetBrowser(l.stop.signal, l.klaar.signal)
      if (l.stop.signal.aborted) return
      // "Hé Greun" vooraan hoort niet bij de vraag.
      zin = naGreun(zin) || zin
      if (!zin) return setStand("rust")
      await vraag(zin, true)
    } catch (fout) {
      if (l.stop.signal.aborted) return
      const mis = fout instanceof GeenMicrofoon ? "Ik mag de microfoon niet gebruiken. Zet hem aan in de instellingen van je browser, of typ je vraag." : fout instanceof Error && fout.message ? fout.message : "Dat ging mis. Typ je vraag maar."
      zet((b) => [...b, { rol: "greun", tekst: mis }])
      setStand("rust")
    }
  }

  // Luisteren naar zijn naam: alleen zolang er verder niets loopt, anders hoort hij zichzelf.
  const gehoord = useRef<(zin: string) => void>(() => {})
  useEffect(() => {
    gehoord.current = (zin) => {
      const rest = naGreun(zin)
      if (rest === undefined) return
      zetOpen(true)
      if (rest) void vraag(rest, true)
      else void praat()
    }
  })
  useEffect(() => {
    if (!mee || stand !== "rust") return
    const stop = new AbortController()
    luisterMee(stop.signal, (z) => { if (!stop.signal.aborted) gehoord.current(z) }, () => setMee(false))
    return () => stop.abort()
  }, [mee, stand])

  const roep = useRef<(d: { vraag?: string; praat?: boolean }) => void>(() => {})
  useEffect(() => {
    roep.current = (d) => {
      zetOpen(true)
      if (d.vraag) void vraag(d.vraag)
      else if (d.praat) void praat()
    }
  })
  useEffect(() => {
    const f = (e: Event) => roep.current((e as CustomEvent).detail ?? {})
    addEventListener(OPEN_GREUN, f)
    return () => removeEventListener(OPEN_GREUN, f)
  }, [])

  if (!open) return null
  const sluit = () => {
    stil()
    zetOpen(false)
  }
  const knop = stand === "luistert" ? "Klaar" : stand === "rust" ? "Praat" : stand === "praat" ? "Onderbreek" : "Stop"

  return (
    <aside aria-label="Greun" className="greun print:hidden" onKeyDown={(e) => e.key === "Escape" && sluit()}>
      <div className="greunkop">
        <b>Greun</b>
        <span aria-live="polite">{WAT[stand] || (mee ? "Luistert naar zijn naam" : "")}</span>
        {beurten.length > 0 && <button type="button" onClick={() => { stil(); zet(() => []) }}>Wis</button>}
        <button type="button" onClick={sluit}>Sluit</button>
      </div>

      <div className="gesprek">
        {beurten.length === 0 ? (
          <>
            <p>Vraag iets, of vertel wat je gedaan hebt. Greun zet het klaar en jij zegt of het klopt.</p>
            <ul>{(klantId ? SNEL_KLANT : SNEL).map((v) => <li key={v}><button type="button" onClick={() => vraag(v)}>{v}</button></li>)}</ul>
          </>
        ) : (
          <ol role="log">
            {beurten.map((b, i) => (
              <li key={i} data-nick={b.rol === "nick" || undefined}>
                {b.tekst}
                {b.voorstellen?.map((k, j) => {
                  const w = inWoorden(k.v)
                  return (
                    <div key={j} className="klaargezet" data-stand={k.stand}>
                      <b>{w.kop}</b>
                      <p>{w.wat}</p>
                      {k.fout && <p role="alert">{k.fout}</p>}
                      {k.stand === "open" && <div><DoeKnop doe={() => bevestig(b, j)} className="ja">Doen</DoeKnop><button type="button" onClick={() => wijzig(b, j, { stand: "niet" })}>Niet doen</button></div>}
                      {k.stand === "gedaan" && <div><span>Gedaan</span><DoeKnop doe={() => terug(b, j)}>Maak ongedaan</DoeKnop></div>}
                      {k.stand === "niet" && <div><span>Niet gedaan</span></div>}
                    </div>
                  )
                })}
                {b.links?.map((l) => <Link key={l.href} href={l.href} onClick={() => { if (innerWidth < 760) sluit() }}>Open {l.naam}</Link>)}
              </li>
            ))}
          </ol>
        )}
        <div ref={einde} />
      </div>

      <form onSubmit={(e) => { e.preventDefault(); void vraag(tekst) }}>
        <div>
          <input value={tekst} onChange={(e) => setTekst(e.target.value)} aria-label="Typ iets tegen Greun" placeholder="Typ hier" autoComplete="off" />
          {tekst.trim() ? <button type="submit" className="stuur">Stuur</button> : <button type="button" className="stuur" data-stand={stand} onClick={() => (stand === "luistert" ? loopt.current?.klaar.abort() : stand === "rust" || stand === "praat" ? praat() : stil())}>{knop}</button>}
        </div>
        {kanMee && (
          <label>
            <input type="checkbox" checked={mee} onChange={(e) => { wekGeluid(); setMee(e.target.checked) }} />
            Luister naar de naam Greun
          </label>
        )}
      </form>
    </aside>
  )
}

/** Dicht zolang hij bezig is, zodat een tweede tik niets dubbel doet. */
function DoeKnop({ doe, className, children }: { doe: () => Promise<unknown>; className?: string; children: React.ReactNode }) {
  const [bezig, setBezig] = useState(false)
  return (
    <button type="button" className={className} disabled={bezig} onClick={async () => { setBezig(true); await doe(); setBezig(false) }}>{children}</button>
  )
}

/** De regel op Vandaag: meteen typen of praten, zonder eerst iets te openen. */
export function GreunRegel() {
  const [tekst, setTekst] = useState("")
  return (
    <form
      className="greunregel"
      onSubmit={(e) => {
        e.preventDefault()
        if (tekst.trim()) roepGreun({ vraag: tekst })
        setTekst("")
      }}
    >
      <input value={tekst} onChange={(e) => setTekst(e.target.value)} aria-label="Vraag of vertel Greun iets" placeholder="Vraag of vertel iets" autoComplete="off" />
      {tekst.trim() ? <button className="knop vol">Stuur</button> : <button type="button" className="knop vol" onClick={() => roepGreun({ praat: true })}>Praat met Greun</button>}
    </form>
  )
}
