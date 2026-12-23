"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { bewaarIntake, type IntakeWijziging } from "@/app/dashboard/klanten/intake-acties"
import { toonDecimaal } from "@/lib/crm/geld"
import { Venster } from "./schil/venster"
import {
  INTAKE_SOORTEN,
  JNOV,
  ZONE_SOORTEN,
  isOpenAntwoord,
  openPunten,
  schoonAntwoord,
  telling,
  vragenVoor,
  zoneOppervlak,
  type IntakeSoort,
  type Vraag,
  type Vragenlijst,
  type Zone,
} from "@/lib/crm/vragenlijst"

// De intake op locatie (docs/architecture/intake.md §2 en §4). Eerst voor de
// telefoon: één categorie per scherm, grote knoppen. Elke wijziging gaat na
// een korte pauze naar de server (bewaarIntake). Lukt dat niet, dan blijft de
// wijziging in deze browser staan en gaat ze mee zodra er weer verbinding is.

export type IntakeBegin = {
  antwoorden: Record<string, string>
  notities: Record<string, string>
  aandacht: string[]
  diensten: string[]
  soort: IntakeSoort
  zones: Zone[]
}

type Stand = IntakeBegin
type Bewaard = "bewaard" | "bezig" | "wacht" | "fout"

const PAUZE = 700

/** Een antwoord van buiten de intake (een bevestigd voorstel van Claude), via de gewone weg bewaard. */
export const INTAKE_ANTWOORD = "crm-intake-antwoord"
export type IntakeAntwoord = { tuin: string; vraag: string; antwoord: string }
/** De zones zoals de intake ze nu kent, voor de foto's ernaast (die anders pas na herladen een nieuwe zone zien). */
export const INTAKE_ZONES = "crm-intake-zones"
export type IntakeZones = { tuin: string; zones: Zone[] }
const KORT: Record<IntakeSoort, string> = { snel: "Snel", uitgebreid: "Alles", vervolg: "Wat nog open is" }
/** "C · Bestaande situatie" heet op het scherm gewoon "Bestaande situatie". */
const kop = (naam: string) => naam.replace(/^[A-Z] · /, "")
const opslagSleutel = (tuin: string) => `gronn-intake-${tuin}`

function voegSamen(a: IntakeWijziging, b: IntakeWijziging): IntakeWijziging {
  return {
    antwoorden: a.antwoorden || b.antwoorden ? { ...a.antwoorden, ...b.antwoorden } : undefined,
    notities: a.notities || b.notities ? { ...a.notities, ...b.notities } : undefined,
    aandacht: a.aandacht || b.aandacht ? { ...a.aandacht, ...b.aandacht } : undefined,
    diensten: b.diensten ?? a.diensten,
    soort: b.soort ?? a.soort,
    zones: b.zones ?? a.zones,
  }
}

function pasToe(s: Stand, w: IntakeWijziging): Stand {
  const antwoorden = { ...s.antwoorden }
  for (const [id, v] of Object.entries(w.antwoorden ?? {})) if (v) antwoorden[id] = v
  else delete antwoorden[id]
  const notities = { ...s.notities }
  for (const [id, v] of Object.entries(w.notities ?? {})) if (v) notities[id] = v
  else delete notities[id]
  let aandacht = s.aandacht
  for (const [id, aan] of Object.entries(w.aandacht ?? {})) aandacht = aan ? [...new Set([...aandacht, id])] : aandacht.filter((x) => x !== id)
  return { antwoorden, notities, aandacht, diensten: w.diensten ?? s.diensten, soort: w.soort ?? s.soort, zones: w.zones ?? s.zones }
}

const leeg = (w: IntakeWijziging) => !Object.values(w).some((v) => v !== undefined)

function leesLokaal(tuin: string): IntakeWijziging | null {
  try {
    const ruw = localStorage.getItem(opslagSleutel(tuin))
    return ruw ? (JSON.parse(ruw) as IntakeWijziging) : null
  } catch {
    return null
  }
}
function schrijfLokaal(tuin: string, w: IntakeWijziging | null) {
  try {
    if (w && !leeg(w)) localStorage.setItem(opslagSleutel(tuin), JSON.stringify(w))
    else localStorage.removeItem(opslagSleutel(tuin))
  } catch {
    // Privévenster of vol: dan alleen in het geheugen.
  }
}

export function Intake({ klant, tuin, lijst, begin }: { klant: string; tuin: string; lijst: Vragenlijst; begin: IntakeBegin }) {
  const [s, setS] = useState<Stand>(begin)
  const [bewaard, setBewaard] = useState<Bewaard>("bewaard")
  const [afgewezen, setAfgewezen] = useState<string[]>([])
  const [blad, setBlad] = useState<string>("")
  // De vervolginspectie houdt de lijst vast waarmee hij begon, anders verdwijnt een vraag zodra je hem beantwoordt.
  const [vervolgIds, setVervolgIds] = useState<Set<string> | null>(() => (begin.soort === "vervolg" ? new Set(vragenVoor(lijst, begin, "vervolg").flatMap((c) => c.vragen.map((v) => v.id))) : null))
  const wachtrij = useRef<IntakeWijziging>({})
  // Wat nu naar de server onderweg is: blijft in de lokale buffer tot de server het bevestigt.
  const onderweg = useRef<IntakeWijziging>({})
  const bewaarLokaal = useCallback(() => schrijfLokaal(tuin, voegSamen(onderweg.current, wachtrij.current)), [tuin])
  const bezig = useRef(false)
  const klok = useRef<ReturnType<typeof setTimeout> | null>(null)

  const stuur = useCallback(async () => {
    if (bezig.current) return
    bezig.current = true
    while (!leeg(wachtrij.current)) {
      const w = wachtrij.current
      onderweg.current = w
      wachtrij.current = {}
      setBewaard("bezig")
      let gelukt = false
      try {
        const r = await bewaarIntake(klant, tuin, w)
        gelukt = r.ok
        if (!r.ok) setBewaard("fout")
        else setAfgewezen(r.afgewezen)
      } catch {
        setBewaard("wacht")
      }
      onderweg.current = {}
      if (!gelukt) {
        wachtrij.current = voegSamen(w, wachtrij.current)
        break
      }
      bewaarLokaal()
      if (leeg(wachtrij.current)) setBewaard("bewaard")
    }
    bezig.current = false
    bewaarLokaal()
  }, [klant, tuin, bewaarLokaal])

  const wijzig = useCallback(
    (w: IntakeWijziging) => {
      setS((oud) => pasToe(oud, w))
      wachtrij.current = voegSamen(wachtrij.current, w)
      bewaarLokaal()
      setBewaard("bezig")
      if (klok.current) clearTimeout(klok.current)
      klok.current = setTimeout(() => void stuur(), PAUZE)
    },
    [stuur, bewaarLokaal],
  )

  // Bij openen: wat er nog in deze browser stond eerst toepassen en versturen.
  useEffect(() => {
    const lokaal = leesLokaal(tuin)
    if (lokaal && !leeg(lokaal)) {
      wachtrij.current = lokaal
      const t = setTimeout(() => {
        setS((oud) => pasToe(oud, lokaal))
        void stuur()
      }, 0)
      return () => clearTimeout(t)
    }
  }, [stuur, tuin])

  useEffect(() => {
    const zet = (e: Event) => {
      const d = (e as CustomEvent<IntakeAntwoord>).detail
      if (d?.tuin === tuin) wijzig({ antwoorden: { [d.vraag]: d.antwoord } })
    }
    window.addEventListener(INTAKE_ANTWOORD, zet)
    return () => window.removeEventListener(INTAKE_ANTWOORD, zet)
  }, [tuin, wijzig])

  useEffect(() => {
    window.dispatchEvent(new CustomEvent<IntakeZones>(INTAKE_ZONES, { detail: { tuin, zones: s.zones } }))
  }, [tuin, s.zones])

  // Weer verbinding, of elke 15 tellen zolang er iets wacht.
  useEffect(() => {
    const opnieuw = () => void stuur()
    window.addEventListener("online", opnieuw)
    const tik = setInterval(() => {
      if (!leeg(wachtrij.current) && !bezig.current) void stuur()
    }, 15_000)
    return () => {
      window.removeEventListener("online", opnieuw)
      clearInterval(tik)
    }
  }, [stuur])

  // Niet weggaan met iets dat nog niet bewaard is zonder waarschuwing.
  useEffect(() => {
    const weg = (e: BeforeUnloadEvent) => {
      if (!leeg(wachtrij.current) || !leeg(onderweg.current)) e.preventDefault()
    }
    window.addEventListener("beforeunload", weg)
    return () => window.removeEventListener("beforeunload", weg)
  }, [])

  const kiesSoort = (soort: IntakeSoort) => {
    if (soort === s.soort) return
    setVervolgIds(soort === "vervolg" ? new Set(vragenVoor(lijst, s, "vervolg").flatMap((c) => c.vragen.map((v) => v.id))) : null)
    setBlad("")
    wijzig({ soort })
  }

  const categorieen = useMemo(() => {
    if (s.soort !== "vervolg") return vragenVoor(lijst, s, s.soort)
    const ids = vervolgIds ?? new Set(vragenVoor(lijst, s, "vervolg").flatMap((c) => c.vragen.map((v) => v.id)))
    return vragenVoor(lijst, s, "uitgebreid")
      .map((c) => ({ ...c, vragen: c.vragen.filter((v) => ids.has(v.id)) }))
      .filter((c) => c.vragen.length)
  }, [lijst, s, vervolgIds])

  const open = useMemo(() => openPunten(lijst, s), [lijst, s])
  const n = telling(lijst, s)
  const huidig = blad === "open" || blad === "zones" ? blad : (categorieen.find((c) => c.id === blad) ?? categorieen[0])?.id ?? "open"
  const plek = categorieen.findIndex((c) => c.id === huidig)
  const categorie = plek >= 0 ? categorieen[plek] : null

  const naarVraag = (catId: string, vraagId: string) => {
    if (!categorieen.some((c) => c.id === catId && c.vragen.some((v) => v.id === vraagId))) kiesSoort("uitgebreid")
    setBlad(catId)
    setTimeout(() => document.getElementById(`v-${vraagId}`)?.scrollIntoView({ block: "center" }), 50)
  }

  const statusTekst = { bewaard: "Bewaard", bezig: "Bewaren", wacht: "Nog niet bewaard, geen verbinding. Dat gebeurt vanzelf zodra die er is.", fout: "Niet bewaard: deze tuin bestaat niet meer." }[bewaard]
  const bladen = [
    ...categorieen.map((c) => ({ id: c.id, naam: kop(c.naam), bij: `${c.vragen.filter((v) => !isOpenAntwoord(s.antwoorden[v.id])).length} van ${c.vragen.length}` })),
    { id: "zones", naam: "Zones en maten", bij: String(s.zones.length) },
    { id: "open", naam: "Nog open", bij: String(open.length) },
  ]
  const bladNr = bladen.findIndex((x) => x.id === huidig)
  const ga = (id: string) => {
    setBlad(id)
    document.getElementById("vragen")?.scrollIntoView({ block: "start" })
  }

  return (
    <div className="opname">
      <div className="opnamekop">
        <div role="group" aria-label="Welke vragen" className="keuze">
          {INTAKE_SOORTEN.map((x) => <button key={x} type="button" aria-pressed={s.soort === x} onClick={() => kiesSoort(x)}>{KORT[x]}</button>)}
        </div>
        <p className="dim">{n.gevuld} van {n.van} beantwoord</p>
        <p role="status" data-stil className={bewaard === "wacht" || bewaard === "fout" ? "rood" : "dim"}>{statusTekst}</p>
      </div>
      {afgewezen.length > 0 && (
        <p role="alert" className="rood fout">
          Niet bewaard, de vragenlijst is intussen veranderd: {afgewezen.join(", ")}. Ververs de pagina en vul {afgewezen.length === 1 ? "die vraag" : "die vragen"} opnieuw in.
        </p>
      )}

      <fieldset className="werk">
        <legend>Wat voor werk wordt het?</legend>
        <div className="chips">
          {[...lijst.diensten, ...s.diensten.filter((x) => !lijst.diensten.includes(x))].map((dn) => {
            const aan = s.diensten.includes(dn)
            return <button key={dn} type="button" aria-pressed={aan} onClick={() => wijzig({ diensten: aan ? s.diensten.filter((x) => x !== dn) : [...s.diensten, dn] })}>{dn}</button>
          })}
        </div>
      </fieldset>

      <div className="bladen" id="vragen">
        <nav aria-label="Onderwerpen">
          {bladen.map((x) => <button key={x.id} type="button" aria-current={huidig === x.id ? "step" : undefined} onClick={() => ga(x.id)}><span>{x.naam}</span><span className="dim">{x.bij}</span></button>)}
        </nav>
        <div>
          {categorie && (
            <section aria-labelledby="blad-kop">
              <h2 id="blad-kop">{kop(categorie.naam)}</h2>
              {categorie.vragen.map((v) => <VraagRij key={v.id} v={v} s={s} wijzig={wijzig} />)}
            </section>
          )}
          {huidig === "zones" && <Zones zones={s.zones} wijzig={(zones) => wijzig({ zones })} />}
          {huidig === "open" && (
            <section aria-labelledby="blad-kop">
              <h2 id="blad-kop">Nog open</h2>
              {!open.length && <p className="leeg">Alles is beantwoord.</p>}
              <ul className="lijst">
                {open.map(({ categorie: c, vraag: v, reden }) => (
                  <li key={v.id}>
                    <button type="button" onClick={() => naarVraag(c.id, v.id)} className="kort openpunt">
                      <span><b>{v.tekst}</b><br /><span className="dim klein">{kop(c.naam)}</span></span>
                      <span className={reden === "leeg" ? "dim" : "rood"}>{{ aandacht: "Let op", onbekend: "Onbekend", leeg: "Leeg" }[reden]}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {bladNr < bladen.length - 1 && <button type="button" onClick={() => ga(bladen[bladNr + 1].id)} className="knop vol verder">Verder met {bladen[bladNr + 1].naam.toLowerCase()}</button>}
        </div>
      </div>
    </div>
  )
}

function VraagRij({ v, s, wijzig }: { v: Vraag; s: Stand; wijzig: (w: IntakeWijziging) => void }) {
  const waarde = s.antwoorden[v.id] ?? ""
  const notitie = s.notities[v.id] ?? ""
  const letOp = s.aandacht.includes(v.id)
  const [notitieOpen, setNotitieOpen] = useState(Boolean(notitie))
  const veldId = `i-${v.id}`
  const zet = (w: string) => wijzig({ antwoorden: { [v.id]: w } })
  const vraag = <>{v.tekst}{v.eenheid && <span className="dim"> in {v.eenheid}</span>}</>
  const hulp = v.hulp && <p className="dim klein">{v.hulp}</p>

  return (
    <div id={`v-${v.id}`} className="opnamevraag" data-let-op={letOp || undefined}>
      {v.soort === "jnov" ? (
        <fieldset>
          <legend>{vraag}</legend>
          {hulp}
          <div className="keuze">
            {JNOV.map((o) => <button key={o} type="button" aria-pressed={waarde === o} onClick={() => zet(waarde === o ? "" : o)}>{o}</button>)}
          </div>
        </fieldset>
      ) : (
        <div className="los">
          <label htmlFor={veldId}>{vraag}</label>
          {hulp}
          {v.soort === "keuze" ? (
            <select id={veldId} value={waarde} onChange={(e) => zet(e.target.value)}>
              <option value="">Kies</option>
              {v.opties?.map((o) => <option key={o}>{o}</option>)}
            </select>
          ) : v.soort === "lang" ? (
            <textarea id={veldId} value={waarde} onChange={(e) => zet(e.target.value)} />
          ) : (
            <input id={veldId} value={waarde} onChange={(e) => zet(e.target.value)} type={v.soort === "datum" ? "date" : "text"} inputMode={v.soort === "getal" ? "decimal" : undefined} />
          )}
        </div>
      )}
      {/* Een antwoord dat niet meer bij de vraag past (keuze weg, soort veranderd) blijft leesbaar. */}
      {waarde && schoonAntwoord(v, waarde) !== waarde && <p className="klein">Eerder ingevuld: <b>{waarde}</b></p>}
      <div className="rij">
        <button type="button" aria-expanded={notitieOpen} onClick={() => setNotitieOpen((x) => !x)} className="link">Notitie</button>
        <button type="button" aria-pressed={letOp} onClick={() => wijzig({ aandacht: { [v.id]: !letOp } })} className={`link${letOp ? " rood" : ""}`}>{letOp ? "Staat op let op" : "Let op"}</button>
      </div>
      {notitieOpen && <Notitie id={`n-${v.id}`} label={`Notitie bij ${v.tekst}`} waarde={notitie} zet={(x) => wijzig({ notities: { [v.id]: x } })} />}
    </div>
  )
}

type Herkenning = { lang: string; interimResults: boolean; continuous: boolean; start(): void; stop(): void; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null; onend: (() => void) | null; onerror: (() => void) | null }

function Notitie({ id, label, waarde, zet }: { id: string; label: string; waarde: string; zet: (n: string) => void }) {
  const [luistert, setLuistert] = useState(false)
  const [kan, setKan] = useState(false)
  const herkenning = useRef<Herkenning | null>(null)
  const basis = useRef(waarde)

  useEffect(() => {
    const W = window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown }
    const t = setTimeout(() => setKan(Boolean(W.SpeechRecognition ?? W.webkitSpeechRecognition)), 0)
    return () => {
      clearTimeout(t)
      herkenning.current?.stop()
    }
  }, [])

  const spreek = () => {
    if (luistert) return herkenning.current?.stop()
    const W = window as unknown as { SpeechRecognition?: new () => Herkenning; webkitSpeechRecognition?: new () => Herkenning }
    const Klasse = W.SpeechRecognition ?? W.webkitSpeechRecognition
    if (!Klasse) return
    const h = new Klasse()
    h.lang = "nl-NL"
    h.interimResults = false
    h.continuous = true
    basis.current = waarde
    h.onresult = (e) => {
      const gehoord = Array.from(e.results)
        .filter((r) => r.isFinal)
        .map((r) => r[0].transcript.trim())
        .join(" ")
      if (gehoord) zet([basis.current, gehoord].filter(Boolean).join(basis.current ? " " : ""))
    }
    h.onend = () => setLuistert(false)
    h.onerror = () => setLuistert(false)
    herkenning.current = h
    setLuistert(true)
    h.start()
  }

  return (
    <div className="los">
      <label htmlFor={id} className="weg-uit-beeld">{label}</label>
      <textarea id={id} value={waarde} onChange={(e) => zet(e.target.value)} />
      {kan && <button type="button" onClick={spreek} aria-pressed={luistert} className="knop">{luistert ? "Stop met inspreken" : "Spreek in"}</button>}
    </div>
  )
}

function Zones({ zones, wijzig }: { zones: Zone[]; wijzig: (z: Zone[]) => void }) {
  const zet = (id: string, veld: keyof Zone, w: string) => wijzig(zones.map((z) => (z.id === id ? { ...z, [veld]: w } : z)))
  const nieuw = () => wijzig([...zones, { id: crypto.randomUUID(), naam: `Zone ${String.fromCharCode(65 + (zones.length % 26))}`, soort: "Terras", lengte: "", breedte: "", oppervlak: "", diepte: "", notitie: "" }])
  const maat = (z: Zone, veld: "lengte" | "breedte" | "oppervlak" | "diepte", label: string, voorbeeld?: string) => (
    <label>{label}<input value={z[veld]} onChange={(e) => zet(z.id, veld, e.target.value)} inputMode="decimal" placeholder={voorbeeld} /></label>
  )
  return (
    <section aria-labelledby="blad-kop">
      <h2 id="blad-kop">Zones en maten</h2>
      <p className="dim">Deel de tuin op in stukken, zoals terras, gazon en border. Uit de maten volgt vanzelf hoeveel zand, grond en steen je nodig hebt.</p>
      {zones.map((z) => {
        const opp = zoneOppervlak(z)
        return (
          <fieldset key={z.id} className="vorm zone">
            <legend className="weg-uit-beeld">{z.naam}</legend>
            <div className="velden">
              <label>Naam<input value={z.naam} onChange={(e) => zet(z.id, "naam", e.target.value)} /></label>
              <label>Soort<select value={z.soort} onChange={(e) => zet(z.id, "soort", e.target.value)}>{ZONE_SOORTEN.map((o) => <option key={o}>{o}</option>)}</select></label>
              {maat(z, "lengte", "Lengte in meter")}
              {maat(z, "breedte", "Breedte in meter")}
              {maat(z, "oppervlak", "Of het oppervlak in m²", opp && !z.oppervlak ? toonDecimaal(opp, 3) : undefined)}
              {maat(z, "diepte", z.soort === "Vijver" ? "Diepte in meter" : "Ophogen of afgraven in cm")}
              <label className="heel">Notitie<textarea value={z.notitie} onChange={(e) => zet(z.id, "notitie", e.target.value)} style={{ minHeight: 70 }} /></label>
            </div>
            <div className="kop">
              <b>{opp ? `${toonDecimaal(opp, 3)} m²` : "Nog geen oppervlak"}</b>
              <Venster knop={<>Zone weghalen<span className="weg-uit-beeld">: {z.naam}</span></>} className="link" titel={`${z.naam} weghalen?`} bewaar="Weghalen" klaar="Weggehaald" actie={async () => wijzig(zones.filter((x) => x.id !== z.id))}>{null}</Venster>
            </div>
          </fieldset>
        )
      })}
      <button type="button" onClick={nieuw} className="knop" style={{ marginTop: 18 }}>Zone erbij</button>
    </section>
  )
}
