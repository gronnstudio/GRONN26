import { T } from "@/components/taal"
import type { Metadata } from "next"
import Link from "next/link"
import { Foto } from "@/components/foto"
import { STUKKEN, THEMAS, beeldVan, datumTekst } from "@/lib/data/blog"
import { JournaalRaster } from "@/components/journaal/raster"
import { Pijl } from "@/components/pijl"
import { ArchBlok, ArchOpening } from "@/components/architect/architect"
import { BEPLANTING } from "@/components/landschap/beelden"
import { Opkomst } from "@/components/landschap/opkomst"
import "@/components/landschap/landschap.css"

export const metadata: Metadata = {
  title: "Journaal",
  description: "Praktische stukken over vijvers en natuurlijke tuinen bij het seizoen, uit Stein en omgeving.",
  alternates: { canonical: "/journaal" },
}

// Het Journaal in de lijn van Uncode "Creative Architect" (Nick, 13 dec 2026:
// "teveel opsmuk"): dezelfde opening als Prijzen en Studio, het nieuwste stuk
// groot met foto, daaronder alle stukken als rustige kaarten met filter.
export default function JournaalPagina() {
  const [nieuw, ...rest] = STUKKEN
  return (
    <div className="ls">
      <Opkomst />
      <ArchOpening
        beeld={BEPLANTING}
        titel={{ nl: "Journaal", en: "Journal" }}
        zin={<T t={{ nl: "Wat ik zie in vijvers en tuinen, en wat jij nu kunt doen", en: "What I see in ponds and gardens, and what you can do now" }} />}
      />

      {nieuw ? (
        <section className="ls-raster ca-blok ca-nieuw" aria-labelledby="journaal-nieuw">
          <Link href={`/journaal/${nieuw.slug}`} transitionTypes={["schuif"]}>
            <Foto foto={beeldVan(nieuw)} priority sizes="(min-width: 1024px) 60vw, 100vw" className="ca-nieuw-foto" />
            <div className="ca-nieuw-tekst">
              <p className="ca-label"><span aria-hidden="true" className="ca-punt" /> <T t={{ nl: "Nieuw", en: "New" }} /> · {nieuw.rubriek}</p>
              <h2 id="journaal-nieuw" className="ca-nieuw-titel">{nieuw.titel}</h2>
              <p className="ca-nieuw-zin">{nieuw.beschrijving}</p>
              <p className="ca-link"><T t={{ nl: "Lees verder", en: "Read more" }} /> <Pijl richting="e" /></p>
            </div>
          </Link>
        </section>
      ) : null}

      <ArchBlok id="alle-stukken" breed label={{ nl: "Lezen", en: "Reading" }} kop={{ nl: "Alle stukken", en: "All pieces" }} zin={{ nl: "Over vijvers, tuinen en het seizoen, met foto’s van mijn eigen werk.", en: "On ponds, gardens and the season, with photos of my own work." }}>
        <JournaalRaster
          themas={[...THEMAS]}
          kaarten={rest.map((s) => ({ slug: s.slug, titel: s.titel, rubriek: s.rubriek, datum: s.datum, datumTekst: datumTekst(s.datum), beeld: beeldVan(s) }))}
        />
      </ArchBlok>
    </div>
  )
}
