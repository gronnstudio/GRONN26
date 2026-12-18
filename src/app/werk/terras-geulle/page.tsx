import type { Metadata } from "next"
import { T, type Tekst } from "@/components/taal"
import { Opening } from "@/components/wereld/opening"
import { Oplichten } from "@/components/wereld/oplichten"
import { Citaat, Fiche, Figuur, Kopregel, Lees, Slot, Tijdlijn, Volgende, VoorNa } from "@/components/werk/delen"
import { Fotostrip } from "@/components/werk/fotostrip"
import { Galerij } from "@/components/werk/diashow"
import "@/components/werk/werk.css"
import { ProjectKort } from "@/components/werk/kort"
import { TERRAS, TERRAS_CITAAT, TERRAS_FOTOS, TERRAS_SLOT, TERRAS_TIJDLIJN } from "@/lib/data/terras-geulle"

// WF-030: het terras in Geulle. Korter dan de vijver, zelfde systeem: opening
// met T01 die groeit, fiche, tekst, acht stappen, paar, citaat, slotbeeld,
// en het bosgroene Kennismaken-vlak zoals op de voorpagina.

const TITEL = TERRAS.seoTitel.replace(/ — GRØNN Studio$/, "")
const HELD = TERRAS_FOTOS.hoofd
// De titel uit de data, in regels voor de reuzenkop.
const REUSTITEL = {
  nl: "Een terras\nvan 24 m²,\ngelegd in\ntwee dagen.",
  en: "A patio\nof 24 m²,\nlaid in\ntwo days.",
}
const EN = TERRAS.en
const nlEn = (nl: string, en: string) => ({ nl, en })

// Grootte en prijs bij het werk (Nick, 6 dec 2026). Leeg = de regel staat er niet.
const INVESTERING: string | null = null // bijv. "6.500", als "rond € 6.500"

const F = TERRAS_FOTOS
const DIAS = [F.hoofd, F.voorNa[0], F.tijdens[0], F.avond, F.tijdens[1], F.voorNa[1], F.reeks[0], F.reeks[1], F.slot].map((foto) => ({ foto }))

export const metadata: Metadata = {
  title: TITEL,
  description: TERRAS.omschrijving,
  alternates: { canonical: "/werk/terras-geulle" },
  openGraph: {
    type: "article",
    title: TERRAS.seoTitel,
    description: TERRAS.omschrijving,
    url: "/werk/terras-geulle",
    images: [{ url: HELD.src, width: HELD.width, height: HELD.height, alt: HELD.alt }],
  },
}

export default function TerrasGeulle() {
  return (
    <Galerij dias={DIAS}>
    <article>
      <div className="wk-opening wk-opening-terras">
        <Opening
          label={nlEn("Terras Geulle", "Patio Geulle")}
          titel={REUSTITEL}
          zin={<T t={nlEn(TERRAS.ondertitel, EN.ondertitel)} />}
          foto={HELD}
          morph="project-terras-geulle"
        />
      </div>

      <div className="wrap">
        <Fiche
          kolommen="sm:grid-cols-4"
          regels={[
            [nlEn("Type", "Type"), nlEn(TERRAS.categorie, EN.categorie)],
            [nlEn("Plaats", "Location"), "Geulle"],
            [nlEn("Wanneer", "When"), nlEn(TERRAS.wanneer, EN.wanneer)],
            [nlEn("Status", "Status"), nlEn(TERRAS.status, EN.status)],
            [nlEn("Oppervlak", "Area"), "24 m²"],
            [nlEn("Tegels", "Tiles"), "60 × 60 × 4 cm"],
            [nlEn("Leggen", "Laying"), nlEn("circa 8 uur", "about 8 hours")],
            [nlEn("Alles samen", "All in all"), nlEn("2 dagen", "2 days")],
            ...(INVESTERING ? [[nlEn("Investering", "Investment"), nlEn(`rond € ${INVESTERING}`, `around €${INVESTERING.replace(/\./g, ",")}`)] as [Tekst, Tekst]] : []),
          ]}
        />
        <ProjectKort href="/werk/terras-geulle" />

        <section aria-labelledby="inleiding-kop" className="w-sectie">
          <span id="inleiding-kop" className="sr-only"><T t={nlEn("Inleiding", "Introduction")} /></span>
          {TERRAS.intro.map((t, i) => (
            <Oplichten key={t.slice(0, 40)} tekst={nlEn(t, EN.intro[i])} className="m-0 mb-[1em]" />
          ))}
          <Lees className="mt-[clamp(24px,3vw,40px)]">
            <p className="lbl m-0 mt-6 text-gedempt">{TERRAS.auteur}</p>
          </Lees>
        </section>

        <section aria-labelledby="voor-na-kop" className="w-sectie">
          <Kopregel id="voor-na-kop" links={<T t={nlEn("Voor en na", "Before and after")} />} />
          <VoorNa voor={TERRAS_FOTOS.voorNa[0]} na={TERRAS_FOTOS.voorNa[1]} />
        </section>

        <section aria-labelledby="werk-stappen" className="w-sectie">
          <Kopregel id="werk-stappen" links={<T t={nlEn("Zo ging het", "How it went")} />} rechts={<T t={nlEn("Augustus 2026", "August 2026")} />} />
          <Tijdlijn momenten={TERRAS_TIJDLIJN} />
        </section>
      </div>

      <Fotostrip label="Foto's van het terras" fotos={[TERRAS_FOTOS.tijdens[0], TERRAS_FOTOS.reeks[0], TERRAS_FOTOS.avond, TERRAS_FOTOS.reeks[1], TERRAS_FOTOS.hoofd]} />

      <div className="wrap">

        <Citaat tekst={TERRAS_CITAAT.tekst} bron={TERRAS_CITAAT.bron} />

        <Lees className="w-sectie">
          <div data-zie>
            <Figuur foto={TERRAS_FOTOS.slot} sizes="(min-width: 768px) 50vw, 100vw" />
          </div>
        </Lees>

        <Slot kop={TERRAS_SLOT.kop} alineas={TERRAS_SLOT.alineas} knop={nlEn(TERRAS.contactknop, EN.contactknop)} />
        <Volgende hier="/werk/terras-geulle" />
      </div>
    </article>
    </Galerij>
  )
}
