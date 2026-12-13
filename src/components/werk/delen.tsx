"use client"

import { Pijl } from "@/components/pijl"

import { kies, T, type Tekst } from "@/components/taal"
import { useTaal } from "@/components/taal-klant"
import type { CSSProperties, ReactNode } from "react"
import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { Foto } from "@/components/foto"
import type { Foto as FotoData, Video as VideoData } from "@/lib/data/vijverrenovatie"
import { volgende } from "./projecten"

// De bouwstenen van een projectpagina (WF-021, WF-030): één keer hier, zodat
// de vijver en het terras hetzelfde systeem delen. De opening is de gedeelde
// <Opening> uit src/components/wereld; hier staat wat daarna komt, in de taal
// van de voorpagina (kopregel, Syne-titels, blokken die zacht opkomen). De
// leeskolom zelf beweegt niet. Een clientcomponent alleen voor de
// aria-labels in de gekozen taal; de tekst zelf staat in beide talen.

const volg = (n: number) => ({ "--i": n }) as CSSProperties

/** De fiche: korte feiten als labels onder een lijn. */
export function Fiche({ regels, kolommen }: { regels: [Tekst, Tekst][]; kolommen: string }) {
  return (
    <dl className={`wk-lijn m-0 mt-[clamp(48px,6vw,80px)] grid grid-cols-2 gap-x-6 border-t border-lijn ${kolommen}`} data-zie>
      {regels.map(([k, v], i) => (
        <div key={kies(k, "nl")} className="flex flex-col gap-1 py-3" data-zie style={volg(i % 6)}>
          <dt className="lbl text-gedempt"><T t={k} /></dt>
          <dd className="m-0 text-[17px] font-medium tabular-nums"><T t={v} /></dd>
        </div>
      ))}
    </dl>
  )
}

/** Sectiekop zoals op de voorpagina: lijn, label links, aantal rechts. */
export function Kopregel({ links, rechts, id }: { links: ReactNode; rechts?: ReactNode; id?: string }) {
  return (
    <div className="w-kopregel wk-lijn" data-zie>
      <h2 id={id} className="lbl m-0">{links}</h2>
      {rechts ? <span className="lbl tabular-nums text-gedempt">{rechts}</span> : null}
    </div>
  )
}

/** De leeskolom: smal in het midden (3/6/3), op de telefoon de volle breedte. */
export function Lees({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`grid grid-cols-1 gap-x-8 md:grid-cols-[3fr_6fr_3fr] ${className}`}>
      <div className="min-w-0 md:col-start-2">{children}</div>
    </div>
  )
}

// Op de telefoon staat per hoofdstuk alleen de eerste alinea open; de rest
// achter "Lees verder" (eigenaar, 21 nov 2026: "minder tekst is beter op
// mobiel"). Vanaf 768px staat alles meteen open, zonder knop.
export function Meer({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null)
  useEffect(() => {
    if (ref.current && matchMedia("(min-width: 768px)").matches) ref.current.open = true
  }, [])
  return (
    <details ref={ref} className="w-meer">
      <summary className="w-meer-knop">
        <T t={{ nl: "Lees verder", en: "Read more" }} />
      </summary>
      {children}
    </details>
  )
}

export function Alineas({ teksten }: { teksten: readonly Tekst[] }) {
  return (
    <>
      {teksten.map((t) => (
        <p key={kies(t, "nl").slice(0, 40)} className="m-0 mb-[1.1em] text-[clamp(17px,1.25vw,19px)] leading-[1.7]">
          <T t={t} />
        </p>
      ))}
    </>
  )
}

export function Citaat({ tekst, bron }: { tekst: Tekst; bron: string }) {
  const taal = useTaal()
  return (
    <section aria-label={`${taal === "en" ? "Quote from" : "Citaat van"} ${bron}`} className="w-sectie">
      <figure className="m-0 max-w-[1100px]" data-zie>
        <blockquote className="syne m-0 text-[clamp(26px,2.8vw,40px)] leading-[1.15] tracking-[-.03em]">
          <p className="m-0">“<T t={tekst} />”</p>
        </blockquote>
        <figcaption className="lbl mt-8 text-gedempt">{bron}</figcaption>
      </figure>
    </section>
  )
}

/** De fasen uit de data in het Engels. */
const FASE_EN: Record<NonNullable<FotoData["fase"]>, string> = {
  "bestaande situatie": "existing situation",
  uitvoering: "construction",
  proces: "process",
  eindresultaat: "final result",
}

/** Bijschrift onder een beeld: fase en/of bijschrift uit de data. */
function Onderschrift({ foto }: { foto: FotoData }) {
  if (!foto.fase && !foto.bijschrift) return null
  return (
    <figcaption className="mt-3 flex flex-wrap gap-x-3 text-[14px] text-gedempt">
      {foto.fase ? <span className="lbl"><T t={{ nl: foto.fase, en: FASE_EN[foto.fase] }} /></span> : null}
      {foto.bijschrift ? <span><T t={foto.en?.bijschrift ? { nl: foto.bijschrift, en: foto.en.bijschrift } : foto.bijschrift} /></span> : null}
    </figcaption>
  )
}

/**
 * Een foto in een vast vak waarin het beeld iets meebeweegt tijdens het
 * scrollen (parallax binnen het vak, dus nooit over de tekst heen). Het beeld
 * is 24 % hoger dan het vak; v=1 schuift het hooguit zo'n 12 %.
 */
export function Doorkijk({
  foto,
  sizes,
  className = "",
  v = 1,
  priority,
  eigen = true,
}: {
  foto: FotoData
  sizes: string
  className?: string
  v?: number
  priority?: boolean
  /** Het vak in de verhouding van de foto zelf; false = de className bepaalt de maat. */
  eigen?: boolean
}) {
  const vak = eigen ? { aspectRatio: `${foto.width} / ${foto.height}` } : undefined
  // Een beeld met label (AI-visualisatie) beweegt niet: het label moet altijd zichtbaar blijven.
  if (foto.label)
    return (
      <div className={`wk-beeld ${className}`} style={vak}>
        <Foto foto={foto} sizes={sizes} priority={priority} className="h-full w-full" />
      </div>
    )
  return (
    <div className={`wk-beeld relative overflow-hidden rounded-[var(--foto-hoek)] bg-vlak ${className}`} style={vak}>
      <div className="absolute inset-x-0 -top-[12%] -bottom-[12%]" data-v={v}>
        <Foto foto={foto} sizes={sizes} priority={priority} className="h-full w-full" />
      </div>
    </div>
  )
}

/**
 * Een reeks beelden uit één hoofdstuk. Eén liggend beeld staat breed en
 * beweegt iets mee; één staand beeld half zo breed; een reeks staat naast
 * elkaar. Nooit bijgesneden: elke foto houdt zijn eigen verhouding (behalve
 * het brede parallaxbeeld, dat 24 % ruimte heeft om te bewegen).
 */
export function FotoReeks({ fotos }: { fotos: FotoData[] }) {
  if (fotos.length === 0) return null
  if (fotos.length === 1) {
    const f = fotos[0]
    const liggend = f.width > f.height
    if (liggend && !f.label) {
      return (
        <figure className="m-0" data-zie>
          <Doorkijk foto={f} sizes="(min-width: 1440px) 1328px, 100vw" className="w-full" v={1} />
          <Onderschrift foto={f} />
        </figure>
      )
    }
    return (
      <div className={liggend ? "w-full" : "w-full max-w-[560px]"} data-zie>
        <Figuur foto={f} sizes={liggend ? "(min-width: 1440px) 1328px, 100vw" : "(min-width: 768px) 560px, 100vw"} />
      </div>
    )
  }
  return (
    <div className={`grid grid-cols-2 items-start gap-3 md:gap-8 ${fotos.length === 3 ? "md:grid-cols-3" : ""}`}>
      {fotos.map((f, i) => (
        <div key={f.src} data-zie style={volg(i)} className={fotos.length === 3 && i === 2 ? "col-span-2 md:col-span-1" : ""}>
          <Figuur foto={f} sizes={fotos.length === 3 ? "(min-width: 768px) 33vw, 50vw" : "50vw"} />
        </div>
      ))}
    </div>
  )
}

/** Twee staande beelden verspringend naast elkaar, zoals de collage op de voorpagina. */
export function Paar({ fotos }: { fotos: FotoData[] }) {
  return (
    <div className="grid grid-cols-12 items-start gap-x-3 md:gap-x-8">
      {fotos.map((f, i) => (
        <figure
          key={f.src}
          className={`m-0 min-w-0 ${i % 2 === 0 ? "col-span-7 md:col-span-6 md:col-start-1" : "col-span-5 mt-[clamp(80px,16vw,280px)] md:col-span-5 md:col-start-8"}`}
          data-zie
          style={volg(i)}
        >
          <Doorkijk foto={f} sizes="(min-width: 768px) 45vw, 58vw" className="w-full" v={i % 2 === 0 ? 0.6 : 1.4} />
          <Onderschrift foto={f} />
        </figure>
      ))}
    </div>
  )
}

/** Eén beeld in zijn eigen verhouding, met bijschrift. */
export function Figuur({ foto, sizes, className = "" }: { foto: FotoData; sizes: string; className?: string }) {
  return (
    <figure className={`m-0 min-w-0 ${className}`}>
      <div className="wk-beeld" style={{ aspectRatio: `${foto.width} / ${foto.height}` }}>
        <Foto foto={foto} sizes={sizes} className="h-full w-full" />
      </div>
      <Onderschrift foto={foto} />
    </figure>
  )
}

/**
 * Een korte clip zonder geluid, in een lus. Een klik opent hem groot in de
 * diashow (Galerij).
 */
export function Clip({ video, className = "" }: { video: VideoData; className?: string }) {
  const taal = useTaal()
  const ref = useRef<HTMLVideoElement>(null)
  // Speelt vanzelf, zonder geluid en in een lus (eigenaar, 13 dec 2026: "maak
  // videos auto play"); bij "minder beweging" niet, dan met bediening.
  useEffect(() => {
    const v = ref.current
    if (!v) return
    const toonBediening = () => { v.controls = true }
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return toonBediening()
    v.play().catch(toonBediening)
  }, [])
  return (
    <figure className={`m-0 w-full max-w-[360px] ${className}`} data-zie>
      <video
        src={video.src}
        poster={video.poster}
        width={video.width}
        height={video.height}
        aria-label={kies(video.beschrijving, taal)}
        ref={ref}
        muted
        loop
        playsInline
        preload="metadata"
        className="block h-auto w-full bg-vlak"
      />
      {video.bijschrift ? <figcaption className="mt-3 text-[14px] text-gedempt"><T t={video.bijschrift} /></figcaption> : null}
    </figure>
  )
}

/** Een cijfer als moment: groot getal links, wat het is rechts. */
export function Cijfer({ getal, wat, uitleg }: { getal: string; wat: Tekst; uitleg: Tekst }) {
  const taal = useTaal()
  return (
    <section aria-label={`${getal} ${kies(wat, taal)}`} className="w-sectie">
      <div className="grid grid-cols-1 items-end gap-x-8 border-t border-lijn pt-3.5 md:grid-cols-12">
        <p aria-hidden="true" className="syne m-0 text-[clamp(88px,11vw,168px)] leading-[.85] tracking-[-.06em] tabular-nums md:col-span-7" data-zie>
          {getal}
        </p>
        <div className="mt-4 md:col-span-5 md:mt-0" data-zie style={volg(1)}>
          <p className="lbl m-0"><T t={wat} /></p>
          <p className="mt-2 mb-0 text-gedempt"><T t={uitleg} /></p>
        </div>
      </div>
    </section>
  )
}

/** Slot: kop, tekst en de weg naar een kennismaking als tekstlink. */
export function Slot({ kop, alineas, knop }: { kop: Tekst; alineas: readonly Tekst[]; knop: Tekst }) {
  return (
    <section aria-labelledby="slot-kop" className="w-sectie">
      <div className="w-kopregel wk-lijn" data-zie>
        <p className="lbl m-0"><T t={{ nl: "Tot slot", en: "In closing" }} /></p>
      </div>
      <h2 id="slot-kop" className="w-titel syne max-w-[16ch]" data-zie>
        <T t={kop} />
      </h2>
      <Lees className="mt-[clamp(32px,4vw,56px)]">
        <Alineas teksten={alineas} />
        <Link href="/kennismaken" className="knop mt-4 border-0 bg-oranje text-antraciet">
          <T t={knop} /> <Pijl richting="ne" />
        </Link>
      </Lees>
    </section>
  )
}

/** Het volgende project, groot en met zijn beeld. */
export function Volgende({ hier }: { hier: string }) {
  const p = volgende(hier)
  const taal = useTaal()
  return (
    <section aria-label={taal === "en" ? "Next project" : "Volgend project"} className="w-sectie">
      <div className="w-kopregel wk-lijn" data-zie>
        <p className="lbl m-0"><T t={{ nl: "Volgend project", en: "Next project" }} /></p>
      </div>
      <Link href={p.href} className="wk-volgende group grid grid-cols-1 items-end gap-x-8 gap-y-6 no-underline md:grid-cols-12" data-zie>
        <span className="syne min-w-0 text-[clamp(30px,3.2vw,48px)] leading-[1.05] tracking-[-.035em] [overflow-wrap:anywhere] md:col-span-7">
          <span className="w-lijnlink"><T t={p.naam} /></span> <span className="wk-pijl inline-block"><Pijl richting="e" /></span>
        </span>
        <Doorkijk foto={p.foto} sizes="(min-width: 768px) 40vw, 100vw" className="aspect-[4/3] w-full md:col-span-5" eigen={false} />
      </Link>
    </section>
  )
}

/**
 * Voor en na in één beeld (eigenaar, 13 dec 2026: "Tijdlijn plus voor/na").
 * Het na-beeld ligt over het voor-beeld en wordt afgesneden waar de
 * schuif staat. De schuif is een gewone <input type="range"> over het hele
 * beeld (onzichtbaar, maar sleepbaar en met pijltjes te bedienen); de
 * scheidslijn is het enige dat erop getekend wordt. Geen tekst op de foto:
 * Voor en Na staan eronder.
 */
export function VoorNa({ voor, na }: { voor: FotoData; na: FotoData }) {
  const [stand, zet] = useState(50)
  const taal = useTaal()
  return (
    <figure className="m-0" data-zie>
      <div className="wk-beeld wk-schuif relative" style={{ aspectRatio: `${na.width} / ${na.height}` }}>
        <Foto foto={voor} sizes="(min-width: 1440px) 1328px, 100vw" className="absolute inset-0 h-full w-full" />
        <div className="absolute inset-0" style={{ clipPath: `inset(0 0 0 ${stand}%)` }}>
          <Foto foto={na} sizes="(min-width: 1440px) 1328px, 100vw" className="h-full w-full" />
        </div>
        <span aria-hidden className="pointer-events-none absolute inset-y-0 w-[2px] -translate-x-1/2 bg-gebroken-wit shadow-[0_0_0_1px_rgba(0,0,0,.25)]" style={{ left: `${stand}%` }}>
          <span className="absolute top-1/2 left-1/2 grid size-[44px] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-gebroken-wit text-antraciet shadow-[0_2px_8px_rgba(0,0,0,.25)]">
            <svg width="20" height="12" viewBox="0 0 20 12" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M6 1 1 6l5 5M14 1l5 5-5 5" /></svg>
          </span>
        </span>
        <input
          type="range"
          min={0}
          max={100}
          value={stand}
          onChange={(e) => zet(Number(e.target.value))}
          aria-label={taal === "en" ? "Slide between before and after" : "Schuif tussen voor en na"}
          className="absolute inset-0 m-0 h-full w-full cursor-ew-resize opacity-0"
        />
      </div>
      <figcaption className="mt-3 flex justify-between gap-4 text-[14px] text-gedempt">
        <span><span className="lbl"><T t={{ nl: "Voor", en: "Before" }} /></span> {voor.bijschrift ? <T t={voor.en?.bijschrift ? { nl: voor.bijschrift, en: voor.en.bijschrift } : voor.bijschrift} /> : null}</span>
        <span className="text-right"><span className="lbl"><T t={{ nl: "Na", en: "After" }} /></span> {na.bijschrift ? <T t={na.en?.bijschrift ? { nl: na.bijschrift, en: na.en.bijschrift } : na.bijschrift} /> : null}</span>
      </figcaption>
    </figure>
  )
}

export type Moment = { wanneer?: Tekst; wat: Tekst; uitleg?: Tekst; foto?: FotoData }

/**
 * De werkzaamheden als tijdlijn: elk moment met (als die er is) de datum en
 * de foto van dat moment. Een lijn links houdt het bij elkaar; geen nummers.
 */
export function Tijdlijn({ momenten }: { momenten: Moment[] }) {
  return (
    <ol className="wk-tijdlijn relative m-0 list-none border-l border-lijn p-0 pl-[clamp(20px,3vw,40px)]">
      {momenten.map((m, i) => (
        <li key={i} data-zie style={volg(i % 2)} className="relative grid grid-cols-1 items-start gap-x-8 gap-y-4 pb-[clamp(40px,6vw,88px)] last:pb-0 md:grid-cols-12">
          <span aria-hidden className="wk-stip absolute top-[6px] left-[calc(-1*clamp(20px,3vw,40px)-6px)] size-[11px] rounded-full border border-lijn bg-grond" />
          <div className="md:col-span-5">
            {m.wanneer ? <p className="lbl m-0 mb-2 text-gedempt"><T t={m.wanneer} /></p> : null}
            <p className="syne m-0 text-[clamp(20px,2.3vw,32px)] leading-[1.2] tracking-[-.02em]"><T t={m.wat} /></p>
            {m.uitleg ? <p className="m-0 mt-3 max-w-[48ch] text-gedempt"><T t={m.uitleg} /></p> : null}
          </div>
          {m.foto ? (
            <div className={`md:col-span-7 ${m.foto.height > m.foto.width ? "max-w-[420px]" : ""}`}>
              <Figuur foto={m.foto} sizes="(min-width: 768px) 55vw, 100vw" />
            </div>
          ) : null}
        </li>
      ))}
    </ol>
  )
}
