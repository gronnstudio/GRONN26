import type { Metadata } from "next"
import { T } from "@/components/taal"
import { Opening } from "@/components/wereld/opening"
import { Oplichten } from "@/components/wereld/oplichten"
import { Alineas, Fiche, FotoReeks, Kopregel, Lees, Slot, Tijdlijn, Volgende } from "@/components/werk/delen"
import { Fotostrip } from "@/components/werk/fotostrip"
import { Galerij } from "@/components/werk/diashow"
import "@/components/werk/werk.css"
import { ProjectKort } from "@/components/werk/kort"
import { BEEK, BEEK_FOTOS, BEEK_HERGEBRUIK, BEEK_SLOT, BEEK_TIJDLIJN, BEEK_VIDEOS } from "@/lib/data/parkeerplaats-beek"

// De parkeerplaats in Beek, in het sjabloon van het terras in Geulle: opening
// met P01 die groeit, fiche, tekst, resultaat, stappen, fotostrip met clips, hergebruik, slot.

const TITEL = BEEK.seoTitel.replace(/ — GRØNN Studio$/, "")
const HELD = BEEK_FOTOS.hoofd
const REUSTITEL = {
  nl: "Een parkeer-\nplaats van\n77 m² in\nhalfsteens.",
  en: "A parking\narea of\n77 m² in\nstretcher bond.",
}
const EN = BEEK.en
const nlEn = (nl: string, en: string) => ({ nl, en })

const F = BEEK_FOTOS
const [OVERZICHT, BORDER, KLINKERS, HOEK, OPZIJ] = F.resultaat
const DIAS = [
  ...[F.hoofd, OVERZICHT, KLINKERS, HOEK, F.reeks[0], F.reeks[1], F.overzicht[0], F.overzicht[1], BORDER, OPZIJ].map((foto) => ({ foto })),
  ...BEEK_VIDEOS.map((video) => ({ video })),
  { foto: F.hergebruik },
]

export const metadata: Metadata = {
  title: TITEL,
  description: BEEK.omschrijving,
  alternates: { canonical: "/werk/parkeerplaats-beek" },
  openGraph: {
    type: "article",
    title: BEEK.seoTitel,
    description: BEEK.omschrijving,
    url: "/werk/parkeerplaats-beek",
    images: [{ url: HELD.src, width: HELD.width, height: HELD.height, alt: HELD.alt }],
  },
}

export default function ParkeerplaatsBeek() {
  return (
    <Galerij dias={DIAS}>
    <article>
      <div className="wk-opening">
        <Opening
          label={nlEn("Parkeerplaats Beek", "Parking area Beek")}
          titel={REUSTITEL}
          zin={<T t={nlEn(BEEK.ondertitel, EN.ondertitel)} />}
          foto={HELD}
          morph="project-parkeerplaats-beek"
        />
      </div>

      <div className="wrap">
        <Fiche
          kolommen="sm:grid-cols-4"
          regels={[
            [nlEn("Type", "Type"), nlEn(BEEK.categorie, EN.categorie)],
            [nlEn("Plaats", "Location"), "Beek"],
            [nlEn("Wanneer", "When"), nlEn(BEEK.wanneer, EN.wanneer)],
            [nlEn("Status", "Status"), nlEn(BEEK.status, EN.status)],
            [nlEn("Oppervlak", "Area"), nlEn("circa 77 m²", "about 77 m²")],
            [nlEn("Klinkers", "Pavers"), nlEn("Betonklinkers", "Concrete pavers")],
            [nlEn("Verband", "Pattern"), nlEn("Halfsteensverband", "Stretcher bond")],
            [nlEn("Kleur", "Colour"), nlEn("Rood en grijs, antraciet rand", "Red and grey, anthracite border")],
          ]}
        />
        <ProjectKort href="/werk/parkeerplaats-beek" />

        <section aria-labelledby="inleiding-kop" className="w-sectie">
          <span id="inleiding-kop" className="sr-only"><T t={nlEn("Inleiding", "Introduction")} /></span>
          {BEEK.intro.map((t, i) => (
            <Oplichten key={t.slice(0, 40)} tekst={nlEn(t, EN.intro[i])} className="m-0 mb-[1em]" />
          ))}
        </section>

        <section aria-labelledby="resultaat-kop" className="w-sectie">
          <Kopregel id="resultaat-kop" links={<T t={nlEn("Het resultaat", "The result")} />} />
          <FotoReeks fotos={[OVERZICHT]} />
          <div className="mt-3 md:mt-8">
            <FotoReeks fotos={[KLINKERS, HOEK]} />
          </div>
        </section>

        <section aria-labelledby="werk-stappen" className="w-sectie">
          <Kopregel id="werk-stappen" links={<T t={nlEn("Zo ging het", "How it went")} />} rechts={<T t={nlEn("Oktober – december 2026", "October – December 2026")} />} />
          <Tijdlijn momenten={BEEK_TIJDLIJN} />
        </section>
      </div>

      <Fotostrip label="Foto's van de parkeerplaats" fotos={[BEEK_FOTOS.overzicht[1], BEEK_VIDEOS[0], BEEK_FOTOS.reeks[0], BEEK_FOTOS.overzicht[0], BEEK_VIDEOS[1], BEEK_FOTOS.reeks[1], OPZIJ]} />

      <div className="wrap">
        <section aria-labelledby="hergebruik-kop" className="w-sectie">
          <Kopregel id="hergebruik-kop" links={<T t={nlEn("Hergebruik", "Reuse")} />} />
          <h2 className="w-titel syne max-w-[16ch]" data-zie><T t={BEEK_HERGEBRUIK.kop} /></h2>
          <Lees className="mt-[clamp(32px,4vw,56px)]">
            <Alineas teksten={BEEK_HERGEBRUIK.alineas} />
          </Lees>
          <div className="mt-[clamp(32px,4vw,56px)]">
            <FotoReeks fotos={[BEEK_FOTOS.hergebruik]} />
          </div>
        </section>

        <Slot kop={BEEK_SLOT.kop} alineas={BEEK_SLOT.alineas} knop={nlEn(BEEK.contactknop, EN.contactknop)} />
        <Volgende hier="/werk/parkeerplaats-beek" />
      </div>
    </article>
    </Galerij>
  )
}
