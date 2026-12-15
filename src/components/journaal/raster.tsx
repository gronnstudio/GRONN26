"use client"

import { useState } from "react"
import Link from "next/link"
import { Foto } from "@/components/foto"
import { T } from "@/components/taal"
import type { Foto as FotoData } from "@/lib/data/vijverrenovatie"

export type Kaart = { slug: string; titel: string; rubriek: string; datum: string; datumTekst: string; beeld: FotoData }

// Alle stukken als rustige kaarten, zoals het nieuws op Uncode "Creative
// Architect" (Nick, 13 dec 2026: "journaal pagina heeft teveel opsmuk"): foto,
// thema met datum, titel. Filteren op thema met gewone knoppen.
export function JournaalRaster({ kaarten, themas }: { kaarten: Kaart[]; themas: string[] }) {
  const [thema, setThema] = useState<string>("Alles")
  const zichtbaar = thema === "Alles" ? kaarten : kaarten.filter((k) => k.rubriek === thema)

  return (
    <>
      <div role="group" aria-label="Filter op thema" className="ca-filter">
        {["Alles", ...themas].map((t) => (
          <button key={t} type="button" aria-pressed={thema === t} onClick={() => setThema(t)}>{t}</button>
        ))}
      </div>
      <ul className="ca-stukken" aria-live="polite">
        {zichtbaar.map((k) => (
          <li key={k.slug} className="ca-stuk">
            <Link href={`/journaal/${k.slug}`} transitionTypes={["schuif"]}>
              <Foto foto={k.beeld} sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="ca-stuk-foto" />
              <p className="ca-stuk-soort">{k.rubriek} · <time dateTime={k.datum}>{k.datumTekst}</time></p>
              <h3 className="ca-stuk-titel">{k.titel}</h3>
            </Link>
          </li>
        ))}
      </ul>
      <p className="sr-only"><T t={{ nl: `${zichtbaar.length} stukken`, en: `${zichtbaar.length} pieces` }} /></p>
    </>
  )
}
