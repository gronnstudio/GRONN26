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
import { ArchBlok } from "@/components/architect/architect"
import { LabTekst } from "@/components/architect/lab"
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
      // Tuinontwerp vindbaar boven de shopproducten (Nicks prompt, 15 dec 2026)
      { href: "/prijzen#garden-design", naam: { nl: "Tuinontwerp", en: "Garden design" } },
      { href: "/tuinen/borderpakketten", naam: { nl: "Borderpakketten", en: "Border packages" } },
      { href: "/tuinen/materialen", naam: { nl: "Materialen", en: "Materials" } },
      { href: "/tuinen/cadeaubon", naam: { nl: "Cadeaubon", en: "Gift card" } },
      { href: "/prijzen#tuinen", naam: { nl: "Wat het kost", en: "What it costs" } },
    ],
  },
]

// In de architect-lijn van de hele site (Nick, 15 dec 2026: "De hele website
// 1 lijn!"): opening, één grote zin, Vijvers en Tuinen als blokken (label en
// uitspraak links, beeld en rijen rechts, licht en donker), en de projecten
// klein en om en om met veel lege ruimte, zoals het verhaal op Studio.
export default function WerkPagina() {
  return (
    <div className="ls">
      <Opkomst />
      <Opening
        vol={VIJVER_SFEER}
        label={{ nl: "Werk", en: "Work" }}
        titel={{ nl: "Vijvers, tuinen en wat ik maakte.", en: "Ponds, gardens and what I made." }}
        zin={<T t={{ nl: "Vijvers en natuurlijke tuinen in Stein en omgeving", en: "Ponds and natural gardens in and around Stein" }} />}
      />
      <LabTekst alineas={[{ nl: "Ik maak en onderhoud vijvers en natuurlijke tuinen voor huiseigenaren in Stein en omgeving. Hieronder wat ik doe, en het werk zelf.", en: "I build and maintain ponds and natural gardens for homeowners in and around Stein. Below: what I do, and the work itself." }]} />

      {BLOKKEN.map((b, i) => (
        <ArchBlok key={b.id} id={b.id} donker={i === 1} label={{ nl: "Wat ik doe", en: "What I do" }} kop={b.naam} zin={b.zin}>
          <Beeld beeld={b.beeld} sizes="(min-width: 1024px) 40vw, 100vw" className="ca-blok-beeld" />
          <ul className="ls-lijnlijst">
            {b.links.map((l) => (
              <li key={l.href}>
                <Link href={l.href} transitionTypes={["schuif"]}><T t={l.naam} /> <Pijl richting="e" /></Link>
              </li>
            ))}
          </ul>
        </ArchBlok>
      ))}

      <section id="projecten" className="ls-raster lab-verhaal lab-projecten" aria-labelledby="werk-projecten">
        <div className="lab-projecten-kop">
          <p className="ls-label"><span aria-hidden="true" className="ca-punt" /> <T t={{ nl: "Projecten", en: "Projects" }} /></p>
          <h2 id="werk-projecten" className="ls-h2"><T t={{ nl: "Van eerste idee naar buiten.", en: "From first idea to outside." }} /></h2>
        </div>
        {WERK.map((p, i) => {
          const beeld: BeeldData = { ...p.foto, soort: "project", brandpunt: p.brandpunt }
          return (
            <Link key={p.href} href={p.href} className={`ls-werkkaart lab-stuk ${i % 2 ? "lab-stuk-r" : "lab-stuk-l"}`} transitionTypes={["schuif"]} aria-labelledby={`werk-${i}`}>
              <span className="lab-stuk-fig">
                <ViewTransition name={p.morph} share="morph" default="none">
                  <Beeld beeld={beeld} sizes="(min-width: 1024px) 26vw, 56vw" className="lab-stuk-foto" decoratief />
                </ViewTransition>
              </span>
              <span className="lab-stuk-zin">
                <span className="ls-label"><T t={p.type} />{p.plaats !== "—" ? ` · ${p.plaats}` : ""} · {p.jaar}</span>
                <span id={`werk-${i}`} className="ls-h3 lab-project-naam"><T t={p.titel} /></span>
                {/* beginsituatie, keuze en wat er gemaakt is (Nicks prompt, 15 dec 2026) */}
                <span className="lab-kort">
                  {([["Begin", "Start", p.kort.begin], ["Keuze", "Choice", p.kort.keuze], ["Gemaakt", "Made", p.kort.gemaakt]] as const).map(([nl, en, t]) => (
                    <span key={nl} className="lab-kort-regel"><span className="ls-label"><T t={{ nl, en }} /></span><span><T t={t} /></span></span>
                  ))}
                </span>
                <CirkelWoord voor={{ nl: "Bekijk het", en: "View the" }} woord={{ nl: "project", en: "project" }} />
              </span>
            </Link>
          )
        })}
        <p className="ls-annotatie lab-projecten-noot">
          <T t={{ nl: "Uitsluitend eigen projectfotografie, met toestemming van de klant. Er komen projecten bij zodra ze af zijn.", en: "Only my own project photography, with the client's permission. More projects follow as they are finished." }} />
        </p>
      </section>
    </div>
  )
}
