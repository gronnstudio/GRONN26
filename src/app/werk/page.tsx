import type { Metadata } from "next"
import Link from "next/link"
import { ViewTransition } from "react"
import { T } from "@/components/taal"
import { Pijl } from "@/components/pijl"
import { CirkelWoord } from "@/components/landschap/cirkel-link"
import { Opening } from "@/components/wereld/opening"
import { WERK } from "@/components/werk/projecten"
import { Beeld } from "@/components/landschap/beeld"
import { Opkomst } from "@/components/landschap/opkomst"
import { MAANPOORT, VIJVER_TERRAS, type Beeld as BeeldData, VIJVER_SFEER } from "@/components/landschap/beelden"
import "@/components/landschap/landschap.css"
import { VIJVER_PAGINAS } from "@/lib/data/vijver-paginas"
import type { L } from "@/lib/i18n"

const BESCHRIJVING =
  "Vijvers en natuurlijke tuinen in Stein en omgeving, en het werk dat ik maakte: een vijverrenovatie in Elsloo, een terras in Geulle en een parkeerplaats in Beek."

export const metadata: Metadata = {
  title: "Werk: vijvers en tuinen",
  description: BESCHRIJVING,
  alternates: { canonical: "/werk" },
  openGraph: {
    title: "Werk · GRØNN Studio",
    description: BESCHRIJVING,
    url: "/werk",
    images: [{ url: "/projecten/vijverrenovatie/F01.jpg", width: 2000, height: 1500 }],
  },
}

// Eén pagina Werk (eigenaar, 13 dec 2026: Vijvers, Tuinen en Werk hadden weinig
// meerwaarde als drie pagina's). Bovenaan wat ik doe, vijvers en tuinen, elk met
// één beeld, één zin en de belangrijkste pagina's; daaronder alle projecten.
// Geen prijzen hier: die staan alleen op /prijzen.
type Blok = { id: string; naam: L; zin: L; beeld: BeeldData; links: { href: string; naam: L }[] }

const BLOKKEN: Blok[] = [
  {
    id: "vijvers",
    naam: { nl: "Vijvers", en: "Ponds" },
    zin: {
      nl: "Ik bekijk de vijver als geheel: water, techniek en beplanting. Aanleggen, renoveren of stromend water.",
      en: "I look at the pond as a whole: water, technology and planting. Building, renovating or moving water.",
    },
    beeld: VIJVER_TERRAS,
    links: [
      ...VIJVER_PAGINAS.map((p) => ({ href: `/vijvers/${p.slug}`, naam: p.label })),
      { href: "/prijzen#vijvers", naam: { nl: "Wat het kost", en: "What it costs" } },
    ],
  },
  {
    id: "tuinen",
    naam: { nl: "Tuinen", en: "Gardens" },
    zin: {
      nl: "Natuurlijke tuinen, van eerste blik tot aanleg. Eerst kijken, dan keuzes maken, met planten die hier thuishoren.",
      en: "Natural gardens, from first look to build. First look, then make choices, with plants that belong here.",
    },
    beeld: MAANPOORT,
    links: [
      { href: "/tuinen/borderpakketten", naam: { nl: "Borderpakketten", en: "Border packages" } },
      { href: "/tuinen/materialen", naam: { nl: "Materialen", en: "Materials" } },
      { href: "/tuinen/cadeaubon", naam: { nl: "Cadeaubon", en: "Gift card" } },
      { href: "/prijzen#tuinen", naam: { nl: "Wat het kost", en: "What it costs" } },
    ],
  },
]

export default function WerkPagina() {
  return (
    <div className="ls">
      <Opkomst />
      <Opening
        vol={VIJVER_SFEER}
        label={{ nl: "Werk", en: "Work" }}
        titel={{ nl: "Vijvers, tuinen en wat ik maakte.", en: "Ponds, gardens and what I made." }}
        zin={<T t={{ nl: "Ik maak en onderhoud vijvers en natuurlijke tuinen voor huiseigenaren in Stein en omgeving. Hieronder wat ik doe, en het werk zelf.", en: "I build and maintain ponds and natural gardens for homeowners in and around Stein. Below: what I do, and the work itself." }} />}
      />

      <section className="ls-raster ls-sectie" aria-label="Wat ik doe">
        <div className="ls-wat">
          {BLOKKEN.map((b) => (
            <article key={b.id} id={b.id} className="ls-wat-blok ls-op" aria-labelledby={`wat-${b.id}`}>
              <Beeld beeld={b.beeld} sizes="(min-width: 768px) 50vw, 100vw" className="ls-wat-beeld" />
              <h2 id={`wat-${b.id}`} className="ls-h2"><T t={b.naam} /></h2>
              <p className="ls-body ls-lees"><T t={b.zin} /></p>
              <ul className="ls-lijnlijst">
                {b.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} transitionTypes={["schuif"]}><T t={l.naam} /> <Pijl richting="e" /></Link>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>

      <section id="projecten" className="ls-raster ls-sectie ls-wat-projecten" aria-labelledby="werk-projecten">
        <div className="ls-sectiekop ls-op">
          <div>
            <p className="ls-label"><T t={{ nl: "Projecten", en: "Projects" }} /></p>
            <h2 id="werk-projecten" className="ls-h1"><T t={{ nl: "Van eerste idee naar buiten.", en: "From first idea to outside." }} /></h2>
          </div>
        </div>
      </section>

      {WERK.map((p, i) => {
        const beeld: BeeldData = { ...p.foto, soort: "project", brandpunt: p.brandpunt }
        return (
          <section key={p.href} className="ls-raster ls-sectie" aria-labelledby={`werk-${i}`}>
            <Link href={p.href} className={`ls-werkkaart ls-werkpagina ${i % 2 ? "ls-werkpagina-rechts" : ""} ls-op`} transitionTypes={["schuif"]}>
              <ViewTransition name={p.morph} share="morph" default="none">
                <Beeld beeld={beeld} sizes="(min-width: 1024px) 66vw, 100vw" className="ls-werkbeeld" decoratief />
              </ViewTransition>
              <span className="ls-werkpagina-tekst">
                <span className="ls-label"><T t={p.type} />{p.plaats !== "—" ? ` · ${p.plaats}` : ""} · {p.jaar}</span>
                <span id={`werk-${i}`} className="ls-h3 ls-werknaam"><T t={p.titel} /></span>
                <CirkelWoord voor={{ nl: "Bekijk het", en: "View the" }} woord={{ nl: "project", en: "project" }} />
              </span>
            </Link>
          </section>
        )
      })}

      <section className="ls-raster ls-sectie" aria-label="Noot">
        <p className="ls-annotatie ls-werk-noot">
          <T t={{ nl: "Uitsluitend eigen projectfotografie, met toestemming van de klant. Er komen projecten bij zodra ze af zijn.", en: "Only my own project photography, with the client's permission. More projects follow as they are finished." }} />
        </p>
      </section>
    </div>
  )
}
