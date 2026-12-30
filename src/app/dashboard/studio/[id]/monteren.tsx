"use client"

import { upload } from "@vercel/blob/client"
import { useEffect, useRef, useState } from "react"
import { meld } from "@/components/crm/melding"
import { Venster } from "@/components/crm/schil/venster"
import type { Soort } from "@/lib/beheer/instagram-cijfers"
import { MAX_BEELDEN, STIL, isVideo, lengte, type Beeld, type Gezicht, type Montage } from "@/lib/beheer/montage"
import { Uploader } from "../../media/uploader"
import { bewaarKlaar, bewaarMontage, laatMonteren, mediaLijst, zoekGezichten } from "../acties"
import { NietGelukt, bekijk, maakBeelden, maakVideo, stilbeeld } from "./maken"

// Opnames erbij, Claude laat knippen, zelf bijstellen en de video maken, op het blad van de post.

const adres = (pad: string) => `/api/media?pad=${encodeURIComponent(pad)}`
const tijd = (s: number) => `${s.toFixed(1).replace(".", ",")} s`
const nieuw = (soort: Beeld["soort"], pad = "", tekst = ""): Beeld => ({ id: crypto.randomUUID(), soort, pad, van: 0, tot: soort === "video" ? 0 : STIL, tekst })

export function Monteren({ id, vorm, begin, hook, script }: { id: string; vorm: Soort; begin: Montage; hook: string; script: string }) {
  const reel = vorm === "Reel"
  const enkel = vorm === "Foto"
  const [beelden, setBeelden] = useState(begin.beelden)
  const [geluid, setGeluid] = useState(begin.geluid)
  const [klaar, setKlaar] = useState<{ adres: string; naam: string; bestand?: File }[]>(begin.klaar.map((p) => ({ adres: adres(p), naam: p.split("/").pop()! })))
  const [vorige, setVorige] = useState<Beeld[] | null>(null)
  const [bezig, setBezig] = useState<{ wat: string; deel?: number } | null>(null)
  const [fout, setFout] = useState("")
  const [wens, setWens] = useState("")
  // Net gekozen bestanden staan nog op de telefoon; dat scheelt opnieuw ophalen.
  const [vers] = useState(() => new Map<string, { bestand: File; url: string }>())
  // Waar het gezicht zit, per bestand en moment: een tweede keer maken hoeft het niet opnieuw te vragen.
  const [gevonden] = useState(() => new Map<string, Gezicht | null>())
  const bron = (pad: string) => vers.get(pad)?.bestand ?? adres(pad)

  // Elke wijziging wordt vanzelf bewaard, kort nadat je stopt; en meteen als je weggaat.
  const open = useRef<(() => void) | null>(null)
  const eerste = useRef(true)
  useEffect(() => {
    if (eerste.current) return void (eerste.current = false)
    const bewaar = () => {
      open.current = null
      bewaarMontage(id, beelden, geluid).then((mis) => mis && setFout(mis), () => setFout("Niet opgeslagen. Kijk of je verbinding hebt."))
    }
    open.current = bewaar
    const klok = setTimeout(bewaar, 700)
    return () => clearTimeout(klok)
  }, [id, beelden, geluid])
  useEffect(() => {
    const weg = () => open.current?.()
    window.addEventListener("pagehide", weg)
    return () => {
      window.removeEventListener("pagehide", weg)
      weg()
    }
  }, [])

  const pas = (wie: string, w: Partial<Beeld>) => setBeelden((l) => l.map((b) => (b.id === wie ? { ...b, ...w } : b)))
  const erbij = (l: Beeld[]) => setBeelden((oud) => (enkel ? l.slice(-1).map((b) => ({ ...b, tekst: oud[0]?.tekst || hook })) : [...oud, ...l].slice(0, MAX_BEELDEN)))
  const schuif = (i: number, naar: number) =>
    setBeelden((l) => {
      const uit = [...l]
      uit.splice(naar, 0, ...uit.splice(i, 1))
      return uit
    })

  /** Eén zwaar karwei tegelijk, met het scherm aan en een zin als het misgaat. */
  async function doe(wat: string, werk: (deel: (d: number) => void) => Promise<void>) {
    setFout("")
    setBezig({ wat })
    const slot = await navigator.wakeLock?.request("screen").catch(() => null)
    try {
      await werk((deel) => setBezig({ wat, deel }))
    } catch (e) {
      if (!(e instanceof NietGelukt)) console.error(e)
      setFout(e instanceof NietGelukt ? e.message : "Dat lukte niet. Kijk of je verbinding hebt en probeer het nog eens.")
    } finally {
      await slot?.release().catch(() => {})
      setBezig(null)
    }
  }

  const monteer = () =>
    doe("Je opnames bekijken", async (deel) => {
      const paden = [...new Set(beelden.filter((b) => b.pad).map((b) => b.pad))]
      const { bestanden, kijk } = await bekijk(paden, bron, deel)
      setBezig({ wat: "Claude monteert" })
      const uit = await laatMonteren(id, bestanden, kijk, wens)
      if (typeof uit === "string") throw new NietGelukt(uit)
      setVorige(beelden)
      setBeelden(uit)
      meld("De montage staat klaar")
    })

  async function gezichten(deel: (d: number) => void) {
    const moment = (b: Beeld) => (b.soort === "video" ? (reel ? (b.van + b.tot) / 2 : b.van) : 0)
    const sleutel = (b: Beeld) => `${b.pad}@${moment(b)}`
    const nog = [...new Map(beelden.filter((b) => b.pad && !gevonden.has(sleutel(b))).map((b) => [sleutel(b), b])).values()]
    const plaatjes: { sleutel: string; jpg: string }[] = []
    for (const [i, b] of nog.entries()) {
      const jpg = await stilbeeld(b.pad, moment(b), bron)
      if (jpg) plaatjes.push({ sleutel: sleutel(b), jpg })
      deel((i + 1) / nog.length)
    }
    if (plaatjes.length) {
      const uit = await zoekGezichten(plaatjes.map((p) => p.jpg))
      if (typeof uit === "string") setFout(`Je gezicht staat misschien niet op de vaste hoogte. ${uit}`)
      else plaatjes.forEach((p, i) => gevonden.set(p.sleutel, uit[i]))
    }
    return beelden.map((b) => gevonden.get(sleutel(b)) ?? null)
  }

  const maak = () =>
    doe("Je gezicht op de goede hoogte zetten", async (vooraf) => {
      open.current?.() // eerst de lijst zelf bewaren, niet pas straks
      const waar = await gezichten(vooraf)
      const deel = (d: number) => setBezig({ wat: reel ? "De video maken" : enkel ? "De foto maken" : "De beelden maken", deel: d })
      deel(0)
      let bestanden: File[]
      if (reel) {
        const { bestand, stil } = await maakVideo(beelden, geluid, bron, waar, deel)
        bestanden = [bestand]
        if (stil) setFout("De video is gemaakt zonder geluid: deze browser kan geen geluid opslaan. Werk je iPhone bij.")
      } else bestanden = await maakBeelden(beelden, bron, waar, deel)
      // Eerst laten zien, dan pas bewaren: de video is er al, ook als het bewaren hapert.
      setKlaar(bestanden.map((bestand) => ({ adres: URL.createObjectURL(bestand), naam: bestand.name, bestand })))
      setBezig({ wat: "Opslaan" })
      const paden: string[] = []
      for (const b of bestanden) paden.push((await upload(`media/${b.name}`, b, { access: "private", handleUploadUrl: "/api/media", contentType: b.type, multipart: b.size > 10_000_000 })).pathname)
      const mis = await bewaarKlaar(id, paden)
      if (mis) throw new NietGelukt(mis)
      meld(reel ? "Je video is klaar" : enkel ? "Je foto is klaar" : "Je beelden zijn klaar")
    })

  async function deel() {
    const bestanden = await Promise.all(klaar.map(async (k) => {
      if (k.bestand) return k.bestand
      const blob = await (await fetch(k.adres)).blob()
      return new File([blob], k.naam, { type: blob.type })
    }))
    setKlaar(klaar.map((k, i) => ({ ...k, bestand: bestanden[i] })))
    if (navigator.canShare?.({ files: bestanden })) {
      // Duurde het ophalen te lang, dan wil iOS nog een tik; het bestand staat er dan al.
      return void (await navigator.share({ files: bestanden }).catch((e: Error) => e.name === "NotAllowedError" && meld("Tik nog een keer")))
    }
    for (const b of bestanden) {
      const a = document.createElement("a")
      a.href = URL.createObjectURL(b)
      a.download = b.name
      a.click()
    }
  }

  const metOpname = beelden.some((b) => b.pad)
  const onbekend = reel && beelden.some((b) => b.tot <= b.van)
  return (
    <div className="montage">
      <Uploader
        titel={reel ? "Kies je opnames" : enkel ? (beelden.length ? "Kies een andere foto" : "Kies je foto") : "Kies je foto's"}
        erbij={(pad, bestand) => {
          vers.set(pad, { bestand, url: URL.createObjectURL(bestand) })
          erbij([nieuw(isVideo(pad) ? "video" : "foto", pad)])
        }}
      />
      <div className="rij">
        <Venster knop="Kies uit wat er al staat" className="link" titel="Foto's en video's" uitleg="De nieuwste staan bovenaan." bewaar="Zet erbij" klaar="Staat erbij" actie={async (d) => {
          const paden = d.getAll("pad").map(String)
          if (!paden.length) return "Kies er minstens één."
          erbij(paden.map((p) => nieuw(isVideo(p) ? "video" : "foto", p)))
        }}><Voorraad /></Venster>
        {!enkel && <button type="button" className="link" onClick={() => erbij([nieuw("tekst")])}>Beeld met alleen tekst</button>}
        {vorm === "Carrousel" && !beelden.length && script && <button type="button" className="link" onClick={() => erbij([hook, ...script.split("\n")].map((t) => t.trim()).filter(Boolean).map((t) => nieuw("tekst", "", t)))}>Maak tekstbeelden van het script</button>}
      </div>

      {/* Bij een foto valt er alleen iets te kiezen als het een filmpje is: het beste moment. */}
      {metOpname && (!enkel || beelden[0].soort === "video") && (
        <div className="vorm">
          <label>{enkel ? "Welk moment zoek je?" : "Wens voor de montage"}<input value={wens} maxLength={500} onChange={(e) => setWens(e.target.value)} placeholder="Mag leeg blijven" /></label>
          <div className="rij" style={{ marginTop: 10 }}>
            <button type="button" className="knop" disabled={!!bezig} onClick={monteer}>{enkel ? "Laat Claude het beste moment kiezen" : "Laat Claude monteren"}</button>
            {vorige && <button type="button" className="link" onClick={() => { setBeelden(vorige); setVorige(null) }}>Zet de vorige montage terug</button>}
          </div>
        </div>
      )}

      {beelden.length > 0 && (
        <>
          <ol className="stukken">
            {beelden.map((b, i) => (
              <Stuk key={b.id} b={b} i={i} aantal={beelden.length} reel={reel} enkel={enkel} src={b.pad && (vers.get(b.pad)?.url ?? adres(b.pad))} pas={(w) => pas(b.id, w)} schuif={(n) => schuif(i, n)} weg={() => setBeelden((l) => l.filter((x) => x.id !== b.id))} />
            ))}
          </ol>
          {reel && <p className="dim">{onbekend ? "Een opname wordt nog geladen." : `Samen ${tijd(lengte(beelden))}.`} De tekst van het eerste stuk staat er meteen, daarna komt hij woord voor woord.</p>}
          {reel && <label className="aan"><input type="checkbox" checked={geluid} onChange={(e) => setGeluid(e.target.checked)} />Geluid van de opnames</label>}
          <button type="button" className="knop vol" disabled={!!bezig || onbekend} onClick={maak}>{reel ? "Maak de video" : enkel ? "Maak de foto" : beelden.length > 1 ? "Maak de beelden" : "Maak het beeld"}</button>
        </>
      )}

      {bezig && (
        <div role="status">
          <p>{bezig.wat}{bezig.deel !== undefined && ` ${Math.round(bezig.deel * 100)}%`}. Houd deze pagina open.</p>
          <progress max={1} value={bezig.deel} aria-label={bezig.wat} />
        </div>
      )}
      {fout && <p role="alert" className="rood fout">{fout}</p>}

      {klaar.length > 0 && !bezig && (
        <div className="resultaat">
          <h3>{reel ? "Je video is klaar" : enkel ? "Je foto is klaar" : "Je beelden zijn klaar"}</h3>
          <ul className="slides">
            {klaar.map((k, i) => <li key={k.adres}>{isVideo(k.naam) ? <video src={k.adres} controls playsInline preload="metadata" aria-label="De gemaakte video" /> : <Foto src={k.adres} alt={enkel ? "De gemaakte foto" : `Beeld ${i + 1}`} />}</li>)}
          </ul>
          <div className="rij">
            <a href="#inplannen" className="knop vol">Inplannen</a>
            <button type="button" className="link" onClick={deel}>Bewaar op dit toestel</button>
          </div>
        </div>
      )}
    </div>
  )
}

// eslint-disable-next-line @next/next/no-img-element -- privé beeld achter de inlog
const Foto = ({ src, alt }: { src: string; alt: string }) => <img src={src} alt={alt} loading="lazy" />

/** De nieuwste bestanden uit de opslag, om aan te vinken. */
function Voorraad() {
  const [paden, setPaden] = useState<string[] | null>(null)
  useEffect(() => void mediaLijst().then(setPaden, () => setPaden([])), [])
  if (!paden) return <p className="heel" role="status">Laden…</p>
  if (!paden.length) return <p className="heel">Er staat nog niets.</p>
  return (
    <ul className="voorraad heel">
      {paden.map((p) => {
        const naam = p.slice("media/".length)
        return (
          <li key={p}>
            <label>
              {isVideo(p) ? <video src={`${adres(p)}#t=0.1`} muted playsInline preload="metadata" /> : <Foto src={adres(p)} alt="" />}
              <span><input type="checkbox" name="pad" value={p} />{naam}</span>
            </label>
          </li>
        )
      })}
    </ul>
  )
}

function Stuk({ b, i, aantal, reel, enkel, src, pas, schuif, weg }: { b: Beeld; i: number; aantal: number; reel: boolean; enkel: boolean; src: string; pas: (w: Partial<Beeld>) => void; schuif: (naar: number) => void; weg: () => void }) {
  const video = useRef<HTMLVideoElement>(null)
  const [duur, setDuur] = useState(0)
  const [kapot, setKapot] = useState(false)
  const naam = enkel ? "je foto" : `beeld ${i + 1}`
  const toon = (s: number) => {
    if (!video.current) return
    video.current.pause()
    video.current.currentTime = s
  }
  return (
    <li>
      <div className="stukbeeld">
        {b.soort === "video" ? (
          <video
            ref={video}
            src={src}
            playsInline
            preload="metadata"
            aria-label={`Opname van ${naam}`}
            onLoadedMetadata={(e) => {
              const d = Math.floor(e.currentTarget.duration * 100) / 100
              setDuur(d)
              e.currentTarget.currentTime = b.van || 0.1
              if (!b.tot || b.tot > d) pas({ van: Math.min(b.van, Math.max(0, d - 0.3)), tot: d })
            }}
            onTimeUpdate={(e) => b.tot && e.currentTarget.currentTime >= b.tot && e.currentTarget.pause()}
            onError={() => setKapot(true)}
          />
        ) : b.soort === "foto" ? (
          <Foto src={src} alt={`Foto van ${naam}`} />
        ) : (
          <p>{b.tekst || "Alleen tekst"}</p>
        )}
        {b.soort === "video" && reel && !kapot && (
          <button type="button" className="link" onClick={() => { const v = video.current; if (!v) return; v.currentTime = b.van; v.play().catch(() => {}) }}>Speel af<span className="weg-uit-beeld">: {naam}</span></button>
        )}
      </div>
      <div className="vorm">
        {kapot && <p role="alert" className="rood">Deze browser kan deze opname niet afspelen. Probeer het op je iPhone.</p>}
        <label>{enkel ? "Tekst op de foto, mag leeg" : <>Tekst in beeld<span className="weg-uit-beeld">, {naam}</span></>}<textarea rows={2} maxLength={300} value={b.tekst} onChange={(e) => pas({ tekst: e.target.value })} /></label>
        {b.soort === "video" && duur > 0 && (
          <>
            <label>{reel ? "Begin" : "Moment"}: {tijd(b.van)}<input type="range" min={0} max={duur} step={0.1} value={b.van} onChange={(e) => { const van = Math.min(+e.target.value, (reel ? b.tot : duur) - 0.3); pas({ van: Math.max(0, van) }); toon(van) }} /></label>
            {reel && <label>Einde: {tijd(b.tot)}<input type="range" min={0} max={duur} step={0.1} value={b.tot} onChange={(e) => { const tot = Math.max(+e.target.value, b.van + 0.3); pas({ tot: Math.min(duur, tot) }); toon(tot) }} /></label>}
          </>
        )}
        {b.soort !== "video" && reel && <label>Blijft staan: {tijd(b.tot)}<input type="range" min={0.5} max={10} step={0.5} value={b.tot} onChange={(e) => pas({ tot: +e.target.value })} /></label>}
        <div className="rij">
          {!enkel && <button type="button" className="link" disabled={i === 0} onClick={() => schuif(i - 1)}>Omhoog<span className="weg-uit-beeld">: {naam}</span></button>}
          {!enkel && <button type="button" className="link" disabled={i === aantal - 1} onClick={() => schuif(i + 1)}>Omlaag<span className="weg-uit-beeld">: {naam}</span></button>}
          <button type="button" className="link" onClick={weg}>Weg<span className="weg-uit-beeld">: {naam}</span></button>
        </div>
      </div>
    </li>
  )
}
