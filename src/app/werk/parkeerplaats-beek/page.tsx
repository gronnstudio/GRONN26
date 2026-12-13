import type { CSSProperties } from "react"
import type { Metadata } from "next"
import { T } from "@/components/taal"
import { Opening } from "@/components/wereld/opening"
import { Oplichten } from "@/components/wereld/oplichten"
import { Alineas, Clip, Fiche, FotoReeks, Kopregel, Lees, Paar, Slot, Volgende } from "@/components/werk/delen"
import "@/components/werk/werk.css"
import { BEEK, BEEK_FOTOS, BEEK_HERGEBRUIK, BEEK_SLOT, BEEK_STAPPEN, BEEK_VIDEOS } from "@/lib/data/parkeerplaats-beek"

// De parkeerplaats in Beek, in het sjabloon van het terras in Geulle: opening
// met P01 die groeit, fiche, tekst, stappen, paar, clips, overzicht, slot.

const TITEL = BEEK.seoTitel.replace(/ — GRØNN Studio$/, "")
const HELD = BEEK_FOTOS.hoofd
const REUSTITEL = {
  nl: "Een parkeer-\nplaats van\n77 m² in\nhalfsteens.",
  en: "A parking\narea of\n77 m² in\nstretcher bond.",
}
const EN = BEEK.en
const nlEn = (nl: string, en: string) => ({ nl, en })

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
          kolommen="sm:grid-cols-4 md:grid-cols-4 xl:grid-cols-8"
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

        <section aria-labelledby="inleiding-kop" className="w-sectie">
          <span id="inleiding-kop" className="sr-only"><T t={nlEn("Inleiding", "Introduction")} /></span>
          {BEEK.intro.map((t, i) => (
            <Oplichten key={t.slice(0, 40)} tekst={nlEn(t, EN.intro[i])} className="m-0 mb-[1em]" />
          ))}
        </section>

        <section aria-labelledby="werk-stappen" className="w-sectie">
          <Kopregel id="werk-stappen" links={<T t={nlEn("De werkzaamheden", "The work")} />}
            rechts={<T t={nlEn(`${BEEK_STAPPEN.length} stappen`, `${BEEK_STAPPEN.length} steps`)} />} />
          <ol className="m-0 list-none p-0">
            {BEEK_STAPPEN.map((s, i) => (
              <li
                key={s.nl}
                data-zie
                style={{ "--i": i % 2 } as CSSProperties}
                className="block border-t border-lijn py-[18px] last:border-b md:py-[26px]"
              >
                <span className="syne text-[clamp(20px,2.3vw,32px)] leading-[1.2] tracking-[-.02em]"><T t={s} /></span>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="werk-kop" className="w-sectie">
          <span id="werk-kop" className="sr-only"><T t={nlEn("Aan het werk", "At work")} /></span>
          <Paar fotos={BEEK_FOTOS.reeks} />
        </section>

        <section aria-labelledby="clips-kop" className="w-sectie">
          <Kopregel id="clips-kop" links={<T t={nlEn("Klinker voor klinker", "Paver by paver")} />} />
          <div className="grid grid-cols-2 items-start gap-3 md:max-w-[752px] md:gap-8">
            {BEEK_VIDEOS.map((v) => <Clip key={v.src} video={v} />)}
          </div>
        </section>

        <section aria-labelledby="overzicht-kop" className="w-sectie">
          <span id="overzicht-kop" className="sr-only"><T t={nlEn("Overzicht", "Overview")} /></span>
          <FotoReeks fotos={BEEK_FOTOS.overzicht} />
        </section>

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
  )
}
