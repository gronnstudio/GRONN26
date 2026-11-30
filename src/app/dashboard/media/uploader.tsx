"use client"

import { upload } from "@vercel/blob/client"
import { useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"

// Kies of sleep foto's en video's; ze gaan rechtstreeks naar de privé Blob-opslag.
// Op de telefoon (eigenaar, 30 nov 2026: "in mobiel gaat het klote bij meerdere bestanden"):
// één bestand tegelijk in een wachtrij, elk bestand zijn eigen regel en balk, een mislukt
// bestand houdt de rest niet tegen en krijgt een knop Opnieuw. Tijdens het uploaden blijft
// het scherm aan, want een telefoon die op slot gaat breekt de upload af.

type Status = "wacht" | "bezig" | "klaar" | "fout"
type Item = { id: number; bestand: File; pct: number; status: Status; fout?: string }

const POGINGEN = 3 // per bestand, voordat het op fout gaat
const MULTIPART_VANAF = 10 * 1024 * 1024 // grote bestanden in stukjes: een hapering kost dan één stukje, niet alles

const zichtbaar = () =>
  new Promise<void>((klaar) => {
    if (document.visibilityState === "visible") return klaar()
    const kijk = () => {
      if (document.visibilityState !== "visible") return
      document.removeEventListener("visibilitychange", kijk)
      klaar()
    }
    document.addEventListener("visibilitychange", kijk)
  })

const mb = (b: number) => (b > 1e9 ? `${(b / 1e9).toFixed(2)} GB` : `${(b / 1e6).toFixed(1)} MB`)

export function Uploader() {
  const router = useRouter()
  const [items, setItems] = useState<Item[]>([])
  const [over, setOver] = useState(false)
  const rij = useRef<Item[]>([])
  const loopt = useRef(false)
  const volgend = useRef(0)

  function zet(id: number, wijziging: Partial<Item>) {
    rij.current = rij.current.map((x) => (x.id === id ? { ...x, ...wijziging } : x))
    setItems(rij.current)
  }

  async function verwerk() {
    if (loopt.current) return
    loopt.current = true
    let slot: WakeLockSentinel | null = null
    try {
      for (let item = rij.current.find((x) => x.status === "wacht"); item; item = rij.current.find((x) => x.status === "wacht")) {
        const f = item.bestand
        const veilig = f.name.normalize("NFKD").replace(/[^\w.-]+/g, "-").toLowerCase()
        zet(item.id, { status: "bezig", pct: 0, fout: undefined })
        for (let poging = 1; ; poging++) {
          try {
            await zichtbaar() // op de achtergrond stopt de telefoon het netwerk; wacht tot je terug bent
            // de browser laat het schermslot los zodra de pagina uit beeld gaat: dan opnieuw vragen
            if (!slot || slot.released) slot = (await navigator.wakeLock?.request("screen").catch(() => null)) ?? null
            await upload(`media/${veilig}`, f, {
              access: "private",
              handleUploadUrl: "/api/media",
              contentType: f.type || undefined,
              multipart: f.size > MULTIPART_VANAF,
              onUploadProgress: ({ percentage }) => zet(item.id, { pct: Math.round(percentage) }),
            })
            zet(item.id, { status: "klaar", pct: 100 })
            break
          } catch (e) {
            if (poging >= POGINGEN) {
              zet(item.id, { status: "fout", fout: (e as Error).message })
              break
            }
            await new Promise((r) => setTimeout(r, 2000 * poging))
          }
        }
      }
    } finally {
      await slot?.release().catch(() => {})
      loopt.current = false
      // tijdens het vrijgeven van het scherm bijgekozen? dan meteen verder
      if (rij.current.some((x) => x.status === "wacht")) return void verwerk()
      router.refresh()
      // alles gelukt: lijst weg; anders blijven de mislukte staan met hun knop
      if (rij.current.every((x) => x.status === "klaar")) {
        rij.current = []
        setItems([])
      }
    }
  }

  function voegToe(lijst: FileList | null) {
    if (!lijst?.length) return
    const nieuw = [...lijst].map((bestand) => ({ id: volgend.current++, bestand, pct: 0, status: "wacht" as Status }))
    rij.current = [...rij.current.filter((x) => x.status !== "klaar"), ...nieuw]
    setItems(rij.current)
    verwerk()
  }

  function opnieuw(id?: number) {
    rij.current = rij.current.map((x) => (x.status === "fout" && (id === undefined || x.id === id) ? { ...x, status: "wacht", pct: 0 } : x))
    setItems(rij.current)
    verwerk()
  }

  // sluiten of herladen tijdens het uploaden breekt het af: eerst vragen (een link binnen het dashboard
  // vangt beforeunload niet; daarom zegt de regel boven de lijst "houd deze pagina open")
  const bezig = items.some((x) => x.status === "wacht" || x.status === "bezig")
  useEffect(() => {
    if (!bezig) return
    const waarschuw = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener("beforeunload", waarschuw)
    return () => window.removeEventListener("beforeunload", waarschuw)
  }, [bezig])

  const klaar = items.filter((x) => x.status === "klaar").length
  const fouten = items.filter((x) => x.status === "fout").length

  return (
    <div>
      <label
        onDragOver={(e) => { e.preventDefault(); setOver(true) }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); voegToe(e.dataTransfer.files) }}
        className={`flex min-h-[160px] cursor-pointer flex-col items-center justify-center gap-2 rounded-[16px] border-2 border-dashed p-6 text-center ${over ? "border-inkt bg-vlak" : "border-lijn"}`}
      >
        <span className="text-[17px] font-semibold">Kies of sleep foto&apos;s en video&apos;s</span>
        <span className="text-[14px] text-gedempt">JPG, PNG, WebP, HEIC, MP4 of MOV, tot 1 GB per bestand. Je kunt er ook bij kiezen terwijl het uploadt.</span>
        <input
          type="file"
          multiple
          accept="image/*,video/mp4,video/quicktime,video/webm"
          className="sr-only"
          onChange={(e) => { voegToe(e.target.files); e.target.value = "" }}
        />
      </label>
      {items.length > 0 && (
        <div className="mt-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[14px]">
            <p className="m-0" aria-live="polite">
              {klaar} van {items.length} klaar{fouten > 0 && ` · ${fouten} mislukt`}
              {bezig && " · houd deze pagina open"}
            </p>
            {fouten > 0 && !bezig && (
              <button type="button" onClick={() => opnieuw()} className="knop-klein border border-inkt/30">
                Mislukte opnieuw proberen
              </button>
            )}
          </div>
          <ul className="m-0 mt-3 list-none space-y-2 p-0">
            {items.map((x) => (
              <li key={x.id} className="text-[14px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="min-w-0 truncate" title={x.bestand.name}>{x.bestand.name}</span>
                  <span className="shrink-0 text-gedempt">
                    {x.status === "wacht" && `wacht · ${mb(x.bestand.size)}`}
                    {x.status === "bezig" && `${x.pct}%`}
                    {x.status === "klaar" && "klaar"}
                    {x.status === "fout" && "mislukt"}
                  </span>
                </div>
                <progress max={100} value={x.pct} aria-label={x.bestand.name} className="mt-1 block w-full accent-inkt" />
                {x.status === "fout" && (
                  <div className="mt-1 flex items-center justify-between gap-2">
                    <span role="alert" className="min-w-0 truncate text-gedempt">{x.fout}</span>
                    <button type="button" onClick={() => opnieuw(x.id)} className="knop-klein shrink-0 border border-inkt/30">
                      Opnieuw
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
