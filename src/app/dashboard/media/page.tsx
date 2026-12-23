import type { Metadata } from "next"
import { list } from "@vercel/blob"
import { Chips, Kop } from "@/components/crm/schil/delen"
import { Venster } from "@/components/crm/schil/venster"
import { eisEigenaar } from "@/lib/crm/toegang"
import { verwijderMedia } from "./acties"
import { Uploader } from "./uploader"

// Foto's en video's in de privé opslag, voor de site en voor social. Alleen voor de ingelogde eigenaar.
export const metadata: Metadata = { title: "Foto's en video's" }
export const dynamic = "force-dynamic"

const mb = (b: number) => (b > 1e9 ? `${(b / 1e9).toFixed(2)} GB` : `${(b / 1e6).toFixed(1)} MB`)
const isVideo = (pad: string) => /\.(mp4|mov|webm)$/i.test(pad)
const SOORTEN = ["Alles", "Foto's", "Video's"]

export default async function MediaPagina({ searchParams }: { searchParams: Promise<{ soort?: string }> }) {
  await eisEigenaar()
  const { soort = "Alles" } = await searchParams
  const aan = !!process.env.BLOB_READ_WRITE_TOKEN
  // list geeft er hooguit 1000 per keer, dus door tot er niets meer is
  const blobs: Awaited<ReturnType<typeof list>>["blobs"] = []
  for (let cursor: string | undefined, eerst = true; aan && (eerst || cursor); eerst = false) {
    const r = await list({ prefix: "media/", limit: 1000, cursor })
    blobs.push(...r.blobs)
    cursor = r.hasMore ? r.cursor : undefined
  }
  const zichtbaar = blobs
    .filter((b) => (soort === "Foto's" ? !isVideo(b.pathname) : soort === "Video's" ? isVideo(b.pathname) : true))
    .sort((a, b) => +b.uploadedAt - +a.uploadedAt)

  return (
    <main className="nc">
      <Kop titel="Foto's en video's" sub={`${blobs.length} bestanden, ${mb(blobs.reduce((s, b) => s + b.size, 0))}. Alleen jij kunt ze zien.`} />
      {aan ? <Uploader /> : <p className="leeg">De opslag staat hier uit.</p>}
      {blobs.length > 0 && <div style={{ marginTop: 28 }}><Chips label="Soort" keuzes={SOORTEN} nu={soort} href={(s) => `/dashboard/media${s === "Alles" ? "" : `?soort=${encodeURIComponent(s)}`}`} /></div>}
      <ul className="media">
        {zichtbaar.map((b) => {
          const src = `/api/media?pad=${encodeURIComponent(b.pathname)}`
          const naam = b.pathname.slice("media/".length)
          return (
            <li key={b.url}>
              <a href={src} target="_blank" rel="noopener">
                {isVideo(b.pathname) ? (
                  <video src={src} muted playsInline preload="metadata" aria-label={naam} />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element -- privé beeld achter de inlog
                  <img src={src} alt={naam} loading="lazy" />
                )}
              </a>
              <p className="naam" title={naam}>{naam}</p>
              <div className="rij">
                <a href={src} download={naam} className="link">Downloaden<span className="weg-uit-beeld">: {naam}</span></a>
                <Venster knop={<>Weg<span className="weg-uit-beeld">: {naam}</span></>} className="link" titel="Bestand weggooien?" uitleg={`${naam} kun je daarna niet meer terughalen.`} bewaar="Weggooien" klaar="Weggegooid" actie={verwijderMedia.bind(null, b.url)}>{null}</Venster>
                <span className="dim klein">{mb(b.size)}</span>
              </div>
            </li>
          )
        })}
      </ul>
    </main>
  )
}
