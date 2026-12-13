import { Foto } from "@/components/foto"
import { Clip } from "@/components/werk/delen"
import type { Foto as FotoData, Video as VideoData } from "@/lib/data/vijverrenovatie"
import "./fotostrip.css"

const isVideo = (b: FotoData | VideoData): b is VideoData => "poster" in b

/** Zie fotostrip.css. Elke foto of clip houdt zijn eigen verhouding; clips
 *  spelen vanzelf mee (eigenaar, 13 dec 2026: niet los eronder). */
export function Fotostrip({ fotos, label }: { fotos: (FotoData | VideoData)[]; label: string }) {
  return (
    <section aria-label={label} className="fs-buiten">
      <div className="fs-plak">
        <div className="fs-strook" tabIndex={0}>
          {fotos.map((f) => (
            <div key={f.src} style={{ aspectRatio: `${f.width} / ${f.height}` }}>
              {isVideo(f)
                ? <Clip video={{ ...f, bijschrift: undefined }} className="h-full !max-w-none [&_video]:h-full [&_video]:object-cover" />
                : <Foto foto={f} sizes="(min-width: 768px) 50vw, 80vw" className="h-full w-full" />}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
