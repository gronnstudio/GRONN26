"use client"

import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { INTAKE_ZONES, type IntakeZones } from "@/components/crm/intake"
import { Venster } from "@/components/crm/schil/venster"
import type { Foto } from "@/lib/crm/klant"
import type { Zone } from "@/lib/crm/vragenlijst"

// Foto's bij een tuin: opname, voor, tijdens en na. De browser verkleint tot
// hooguit 1600px JPG (zoals de vijverfoto op Kennismaken) en stuurt hem naar
// /api/crm/foto; daar staat hij privé. Voor-en-na staat naast elkaar.
// Een video wordt niet bewaard: de browser haalt er elke 3 seconden een beeld
// uit (hooguit 20), en die beelden worden foto's met hun tijdcode
// (intake.md §5, zonder ffmpeg of nieuwe afhankelijkheid).

const MOMENTEN = ["Opname", "Voor", "Tijdens", "Na"] as const

function naarJpg(bron: CanvasImageSource, breedte: number, hoogte: number): Promise<Blob> {
  const schaal = Math.min(1, 1600 / Math.max(breedte, hoogte))
  const doek = document.createElement("canvas")
  doek.width = Math.round(breedte * schaal)
  doek.height = Math.round(hoogte * schaal)
  doek.getContext("2d")?.drawImage(bron, 0, 0, doek.width, doek.height)
  return new Promise((klaar, mis) => doek.toBlob((b) => (b ? klaar(b) : mis(new Error("leeg"))), "image/jpeg", 0.85))
}

async function verklein(bestand: File): Promise<Blob> {
  const beeld = await createImageBitmap(bestand)
  try {
    return await naarJpg(beeld, beeld.width, beeld.height)
  } finally {
    beeld.close()
  }
}

const STAP = 3
const MAX_BEELDEN = 20
export const tijdcode = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`

/** Beelden uit een video, elke 3 seconden, met hun tijd in seconden. */
async function beeldenUit(bestand: File): Promise<{ tijd: number; jpg: Blob }[]> {
  const url = URL.createObjectURL(bestand)
  const video = document.createElement("video")
  video.muted = true
  video.playsInline = true
  video.preload = "auto"
  video.src = url
  try {
    await new Promise<void>((klaar, mis) => {
      video.onloadeddata = () => klaar()
      video.onerror = () => mis(new Error("Deze video kan de browser niet openen."))
    })
    const duur = Number.isFinite(video.duration) ? video.duration : 0
    const tijden = Array.from({ length: Math.min(MAX_BEELDEN, Math.floor(duur / STAP) + 1) }, (_, i) => Math.min(i * STAP, Math.max(0, duur - 0.1)))
    const uit: { tijd: number; jpg: Blob }[] = []
    for (const tijd of tijden) {
      await new Promise<void>((klaar) => {
        video.onseeked = () => klaar()
        video.currentTime = tijd
      })
      uit.push({ tijd, jpg: await naarJpg(video, video.videoWidth, video.videoHeight) })
    }
    return uit
  } finally {
    URL.revokeObjectURL(url)
  }
}

export function TuinFotos({ klant, tuin, fotos, zones: begin = [], weg }: { klant: string; tuin: string; fotos: Foto[]; zones?: Zone[]; weg: (fotoId: string) => Promise<void> }) {
  const router = useRouter()
  const [moment, setMoment] = useState<(typeof MOMENTEN)[number]>("Opname")
  const [bijschrift, setBijschrift] = useState("")
  const [zone, setZone] = useState("")
  // De intake ernaast meldt elke zonewijziging, ook voordat de pagina ververst.
  const [zones, setZones] = useState(begin)
  useEffect(() => {
    const zet = (e: Event) => {
      const d = (e as CustomEvent<IntakeZones>).detail
      if (d?.tuin === tuin) setZones(d.zones.filter((z) => z.naam.trim()))
    }
    window.addEventListener(INTAKE_ZONES, zet)
    return () => window.removeEventListener(INTAKE_ZONES, zet)
  }, [tuin])
  const [voortgang, setVoortgang] = useState("")
  const [stand, setStand] = useState<"" | "bezig" | "fout">("")
  const [fout, setFout] = useState("")

  async function stuur(jpg: Blob, tijd?: string) {
    const body = new FormData()
    body.append("foto", jpg, "tuin.jpg")
    body.append("klant", klant)
    body.append("tuin", tuin)
    body.append("moment", moment)
    body.append("bijschrift", bijschrift)
    body.append("zone", zone)
    if (tijd) body.append("tijd", tijd)
    const r = await fetch("/api/crm/foto", { method: "POST", body })
    if (!r.ok) throw new Error(((await r.json().catch(() => ({}))) as { fout?: string }).fout || "Uploaden mislukt.")
  }

  async function kies(lijst: FileList | null, video = false) {
    if (!lijst?.length) return
    setStand("bezig")
    setFout("")
    try {
      for (const bestand of Array.from(lijst)) {
        if (!video) {
          await stuur(await verklein(bestand))
          continue
        }
        setVoortgang("Beelden uit de video halen")
        const beelden = await beeldenUit(bestand)
        for (const [i, b] of beelden.entries()) {
          setVoortgang(`Beeld ${i + 1} van ${beelden.length} uploaden`)
          await stuur(b.jpg, tijdcode(b.tijd))
        }
      }
      setStand("")
      setVoortgang("")
      setBijschrift("")
      router.refresh()
    } catch (e) {
      setStand("fout")
      setVoortgang("")
      setFout(e instanceof Error ? e.message : "Uploaden mislukt.")
    }
  }

  const bezig = stand === "bezig"
  return (
    <section aria-labelledby="fotos-kop">
      <h2 id="fotos-kop">Foto&apos;s</h2>
      <div role="group" aria-label="Moment" className="keuze" style={{ marginTop: 10 }}>
        {MOMENTEN.map((m) => <button key={m} type="button" aria-pressed={m === moment} onClick={() => setMoment(m)}>{m}</button>)}
      </div>
      <div className="vorm">
        {zones.length > 0 && <label>Zone<select value={zone} onChange={(e) => setZone(e.target.value)}><option value="">Geen</option>{zones.map((z) => <option key={z.id} value={z.id}>{z.naam}</option>)}</select></label>}
        <label>Bijschrift, mag leeg<input value={bijschrift} onChange={(e) => setBijschrift(e.target.value)} /></label>
      </div>
      <div className="rij" style={{ marginTop: 14 }}>
        <label className="knop vol kiezer">{bezig ? "Bezig met uploaden" : "Foto's kiezen of maken"}<input type="file" accept="image/*" multiple className="weg-uit-beeld" disabled={bezig} onChange={(e) => kies(e.target.files)} /></label>
        <label className="knop kiezer">Beelden uit een video<input type="file" accept="video/*" className="weg-uit-beeld" disabled={bezig} onChange={(e) => kies(e.target.files, true)} /></label>
      </div>
      {voortgang && <p role="status" className="dim" style={{ marginTop: 10 }}>{voortgang}</p>}
      {fout && <p role="alert" className="rood fout">{fout}</p>}
      {MOMENTEN.filter((m) => fotos.some((f) => f.moment === m)).map((m) => (
        <div key={m} style={{ marginTop: 18 }}>
          <h3>{m}</h3>
          <ul className="fotos">
            {fotos.filter((f) => f.moment === m).map((f) => {
              const bij = [f.tijd && `Video ${f.tijd}`, zones.find((z) => z.id === f.zone)?.naam, f.bijschrift].filter(Boolean).join(", ")
              return (
                <li key={f.id}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- privé foto achter de inlog, niet via next/image */}
                  <a href={`/api/crm/foto?id=${f.id}`} target="_blank" rel="noreferrer"><img src={`/api/crm/foto?id=${f.id}`} alt={f.bijschrift || `Foto ${m.toLowerCase()}`} loading="lazy" /></a>
                  {bij && <p className="klein">{bij}</p>}
                  <Venster knop={<>Weg<span className="weg-uit-beeld"> met foto {bij}</span></>} className="link klein" titel="Foto weggooien?" bewaar="Weggooien" klaar="Weggegooid" actie={async () => { await weg(f.id); router.refresh() }}>{null}</Venster>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </section>
  )
}
