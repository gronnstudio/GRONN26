import { isVideo } from "@/lib/beheer/montage"
import { omslagVan, type StudioPost } from "@/lib/beheer/studio"

const ICOON = { Reel: "M8 5.5v13l11-6.5z", Carrousel: "M8 4h12v12M4 8h12v12H4z", Foto: "M4 7h4l1.5-2h5L16 7h4v12H4zM12 16a3 3 0 1 0 0-6 3 3 0 0 0 0 6z" }

/** Zo ziet een post eruit in het klein: het beeld met de tekst erop, of alleen de tekst. Puur om naar te kijken. */
export function Omslag({ p, groot }: { p: StudioPost; groot?: boolean }) {
  const { pad, tekst } = omslagVan(p)
  const src = pad && `/api/media?pad=${encodeURIComponent(pad)}`
  return (
    <span className="omslag" data-vorm={p.vorm} data-kaal={!pad || undefined} data-idee={(!pad && !p.hook) || undefined}>
      {/* eslint-disable-next-line @next/next/no-img-element -- privé beeld achter de inlog */}
      {src && (isVideo(pad) ? <video src={`${src}#t=0.1`} muted playsInline preload="metadata" tabIndex={-1} aria-hidden controls={false} /> : <img src={src} alt="" loading="lazy" />)}
      {tekst && <span aria-hidden>{tekst}</span>}
      {!groot && <svg viewBox="0 0 24 24" aria-hidden><path d={ICOON[p.vorm]} /></svg>}
    </span>
  )
}
