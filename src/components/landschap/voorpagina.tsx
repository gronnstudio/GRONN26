import type { CSSProperties } from "react"
import Link from "next/link"
import { CirkelLink } from "./cirkel-link"
import { ViewTransition } from "react"
import { T } from "@/components/taal"
import { Pijl } from "@/components/pijl"
import { TelLink } from "@/components/handoff/klant"
import { WERK } from "@/components/werk/projecten"
import type { L } from "@/lib/i18n"
import { Beeld } from "./beeld"
import { Seizoenen, WoordVoorWoord } from "./seizoenen"
import { Galerij } from "./galerij"
import { LabSticky } from "@/components/architect/lab"
import { Opkomst } from "./opkomst"
import {
  PAD_BORDERS, NICK, NICK_WERK, TERRAS_PERGOLA, POEL, ZITMUUR,
  VIJVER_SFEER, VIJVERRENOVATIE, VIJVERRENOVATIE_OVERZICHT,
} from "./beelden"
import { ProefKeuze, WerkHorizontaal, WerkCollage, DienstenRegels, DienstenWoorden, type Route } from "./voorpagina-proef"
import "./landschap.css"
import "./vergelijk.css"

// Korter sinds 13 dec 2026 ("hoger niveau zonder gimmicks", Nick koos alle
// vijf voorstellen): standpunt, "Zelf doen" (staat in Shop) en de werkwijze
// (staat op Studio) zijn van de voorpagina af.
//
// De voorpagina volgens de visuele bouwbrief "Van landschap naar detail" (Nick,
// 21 nov 2026): één doorlopende wandeling in zeven momenten (opening,
// standpunt, werk, routes, werkwijze, studio, contact), met de beelden 05, 08
// en 09 als verdieping binnen standpunt en routes. Het contactmoment is het
// gedeelde slot onderaan elke pagina (voet.tsx). Copy uit de brief; de
// werkwijze is de bestaande, door Nick vastgestelde (14 nov 2026).

const ROUTES: { href: string; naam: L; zin: L; tags: L[] }[] = [
  { href: "/werk#tuinen", naam: { nl: "Ontwerp & advies", en: "Design & advice" }, zin: { nl: "Eerst helder krijgen wat past bij je tuin, je gebruik en je wensen.", en: "First getting clear on what suits your garden, how you use it and what you want." }, tags: [{ nl: "Tuinontwerp", en: "Garden design" }, { nl: "Beplantingsplan", en: "Planting plan" }, { nl: "Vijverscan", en: "Pond scan" }] },
  { href: "/werk#tuinen", naam: { nl: "Tuinen & renovatie", en: "Gardens & renovation" }, zin: { nl: "Een bestaande buitenruimte opnieuw inrichten, van plan tot uitvoering.", en: "Redesigning an existing outdoor space, from plan to build." }, tags: [{ nl: "Aanleg", en: "Build" }, { nl: "Renovatie", en: "Renovation" }, { nl: "Bestrating", en: "Paving" }, { nl: "Onderhoud", en: "Maintenance" }] },
  { href: "/werk#vijvers", naam: { nl: "Vijvers & water", en: "Ponds & water" }, zin: { nl: "Aandacht voor aanleg, renovatie en het samenspel van water, planten en techniek.", en: "Building, renovation and the interplay of water, plants and technology." }, tags: [{ nl: "Nieuwe vijver", en: "New pond" }, { nl: "Renovatie", en: "Renovation" }, { nl: "Filtering", en: "Filtration" }, { nl: "Onderhoud", en: "Maintenance" }] },
  { href: "/tuinen/borderpakketten", naam: { nl: "Zelf aan de slag", en: "Do it yourself" }, zin: { nl: "Een duidelijk plan en gerichte hulp als je zelf wilt aanleggen.", en: "A clear plan and focused help if you want to build it yourself." }, tags: [{ nl: "Borderpakketten", en: "Border kits" }, { nl: "Plan op papier", en: "Plan on paper" }, { nl: "Materialen", en: "Materials" }] },
]

// Korte namen voor de grote letters van sectie 4, met een sfeerbeeld per dienst
const KORT: L[] = [{ nl: "Ontwerp", en: "Design" }, { nl: "Tuinen", en: "Gardens" }, { nl: "Vijvers", en: "Ponds" }, { nl: "Zelf doen", en: "DIY" }]
const ROUTES_PROEF: Route[] = ROUTES.map((r, i) => ({ ...r, kort: KORT[i], beeld: [TERRAS_PERGOLA, PAD_BORDERS, POEL, ZITMUUR][i] }))

const HERKEN: [L, L][] = [
  [{ nl: "“Mijn vijver wordt elke zomer groen.”", en: "“My pond turns green every summer.”" }, { nl: "Dan kijk ik naar het hele watersysteem: pomp, filter, planten en zon.", en: "Then I look at the whole water system: pump, filter, plants and sun." }],
  [{ nl: "“Ik weet niet waar ik moet beginnen.”", en: "“I don't know where to start.”" }, { nl: "We lopen samen door de tuin en ik zet de keuzes op papier, met een vaste prijs.", en: "We walk through the garden together and I put the choices on paper, with a fixed price." }],
  [{ nl: "“Ik wil een tuin die minder werk is.”", en: "“I want a garden that's less work.”" }, { nl: "Beplanting die past bij grond en zon, zodat de tuin zichzelf grotendeels draagt.", en: "Planting that suits the soil and sun, so the garden largely looks after itself." }],
]

const VERGELIJK: [L, L][] = [
  [{ nl: "Ontwerp, aanleg en onderhoud bij drie partijen.", en: "Design, build and maintenance with three parties." }, { nl: "Eén aanspreekpunt, van ontwerp tot onderhoud.", en: "One point of contact, from design to maintenance." }],
  [{ nl: "Een prijs die onderweg nog oploopt.", en: "A price that keeps rising along the way." }, { nl: "Een vaste prijs vooraf, met wat er wel en niet in zit.", en: "A fixed price up front, with what is and isn't included." }],
  [{ nl: "Planten gekozen op het etiket.", en: "Plants chosen by their label." }, { nl: "Beplanting gekozen op zon, grond en water.", en: "Planting chosen for sun, soil and water." }],
  [{ nl: "Een vijver die elk voorjaar groen wordt.", en: "A pond that turns green every spring." }, { nl: "Een vijver als watersysteem, met planten en filtering.", en: "A pond as a water system, with plants and filtration." }],
  [{ nl: "Na de oplevering sta je er alleen voor.", en: "After handover you're on your own." }, { nl: "Onderhoud erna, als je dat wilt.", en: "Maintenance afterwards, if you want it." }],
]

function Vink() {
  return <svg className="vg-teken" viewBox="0 0 20 20" width="20" height="20" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="m5 10.5 3.2 3L15 6.5" /></svg>
}
function Kruis() {
  return <svg className="vg-teken" viewBox="0 0 20 20" width="20" height="20" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="m6 6 8 8M14 6l-8 8" /></svg>
}

export const STAPPEN: [L, L][] = [
  [{ nl: "Kennismaken", en: "Get in touch" }, { nl: "Stuur een foto via WhatsApp of bel. Binnen een dag hoor je of ik kan helpen.", en: "Send a photo via WhatsApp or call. Within a day you'll know whether I can help." }],
  [{ nl: "Bezoek", en: "Visit" }, { nl: "Ik kom kijken, meet op en test bodem of water. Leidt het tot werk, dan verreken ik het bezoek.", en: "I come and look, measure up and test soil or water. If it leads to work, the visit is deducted." }],
  [{ nl: "Plan en vaste prijs", en: "Plan and fixed price" }, { nl: "Een plan op papier en een prijs die vaststaat, met wat er wel en niet in zit.", en: "A plan on paper and a price that's fixed, with what is and isn't included." }],
  [{ nl: "Aanleg", en: "Build" }, { nl: "Ik doe het werk zelf, van grondwerk tot de laatste plant.", en: "I do the work myself, from groundwork to the last plant." }],
  [{ nl: "Oplevering en nazorg", en: "Handover and aftercare" }, { nl: "We lopen samen alles na. Daarna onderhoud ik het als je wilt, zodat het blijft werken.", en: "We check everything together. After that I maintain it if you like, so it keeps working." }],
]


export function LandschapVoorpagina() {
  return (
    <div className="ls ls-thuis">
      <Opkomst />

      {/* 01 · Opening */}
      <Seizoenen
        vervolg={
          // Sectie 2. Herken je dit? in glas over het doorlopende zomerbeeld (Kora + Quadro).
          // Geen reviews en geen namen: situaties, geen citaten van klanten.
          // Sectie 2 (Nick, 16 dec 2026, Kora + Quadro): vanuit winter een grote zin die
          // woord voor woord inkleurt, daarna komen de drie vragen als kaarten binnen.
          <section className="hk hk-glas" aria-labelledby="hk-kop">
            <h2 id="hk-kop" className="hk-zin">
              <WoordVoorWoord t={{ nl: "Een goede tuin wordt elk jaar mooier. Daar begint mijn ontwerp.", en: "A good garden gets better every year. That's where my design starts." }} />
            </h2>
            <p className="ls-label hk-label"><T t={{ nl: "Herken je dit?", en: "Sound familiar?" }} /></p>
            <ul className="hk-kaarten">
              {HERKEN.map(([zin, uitleg], i) => (
                <li key={zin.nl} className="hk-kaart" style={{ "--i": i } as CSSProperties}>
                  <p className="ls-h3"><T t={zin} /></p>
                  <p className="ls-body"><T t={uitleg} /></p>
                </li>
              ))}
            </ul>
          </section>
        }
        over={
          <>
            <p className="ls-hero-merk" lang="en">Designing Living Ecosystems</p>
            {/* kop, intro en knoppen uit Nicks prompt (15 dec 2026) */}
            <h1 id="ls-titel" className="ls-display"><T t={{ nl: "Natuurlijke tuinen en vijvers in Zuid-Limburg.", en: "Natural gardens and ponds in South Limburg." }} /></h1>
            <div className="sz-acties">
              <TelLink href="/start-een-project" gebeurtenis="cta_project" plek="opening" className="ls-knop ls-knop-actie">
                <T t={{ nl: "Start een project", en: "Start a project" }} /> <Pijl richting="ne" />
              </TelLink>
              {/* Nick zelf naast de knop (Fabrica, 16 dec 2026): wie je spreekt */}
              <Link href="/over" className="sz-nick" transitionTypes={["schuif"]}>
                <Beeld beeld={NICK} sizes="48px" className="sz-nick-foto" decoratief />
                <span><strong>Nick Peters</strong><span><T t={{ nl: "Ontwerper en hovenier", en: "Designer and gardener" }} /></span></span>
              </Link>
            </div>
          </>
        }
      >
        <div className="ls-raster ls-hero-tekst">
          <p className="ls-body ls-hero-zin ls-inkleur">
            <T t={{ nl: "GRØNN Studio ontwerpt en realiseert tuinen en vijvers in Stein en omgeving. Met oog voor hoe water loopt, hoe planten groeien en hoe jij de tuin gebruikt.", en: "GRØNN Studio designs and builds gardens and ponds in and around Stein. With an eye for how water runs, how plants grow and how you use the garden." }} />
          </p>
          <CirkelLink href="/werk" voor={{ nl: "Bekijk het", en: "See the" }} woord={{ nl: "werk", en: "work" }} />
        </div>
      </Seizoenen>

      {/* Nieuwe voorpagina, per sectie (Nick, 16 dec 2026: "stukje bij beetje en na
          goedkeuren tussen delen bouwen we een nieuwe"). Sectie 1 de opening (akkoord
          21:02), sectie 2 Herken je dit? in glas over het zomerbeeld (in Seizoenen), sectie 3 Werk als panelen, sectie 4 Diensten. Volgende pas na zijn akkoord. */}

      {/* Sectie 3 en 4 opnieuw, gedurfder (Nick 21:35: "te saai"); twee varianten elk,
          tijdelijk te wisselen met ?s3=a|b en ?s4=a|b */}
      <ProefKeuze />
      <WerkHorizontaal />
      <WerkCollage extra={[VIJVERRENOVATIE_OVERZICHT, VIJVERRENOVATIE]} />
      <DienstenRegels routes={ROUTES_PROEF} />
      <DienstenWoorden routes={ROUTES_PROEF} />

      {/* De merkenstrook komt later als eigen sectie terug (Nick, 16 dec 2026) */}
    </div>
  )
}

/** De werkwijze in vijf stappen; ook op Studio. */
export function LandschapWerkwijze() {
  return (
    <section id="werkwijze" className="ls-raster ls-sectie ls-werkwijze ar-inv ls-blok-donker" aria-labelledby="ls-werkwijze">
      <div className="ls-werkwijze-kop ls-op">
        <p className="ls-label"><T t={{ nl: "Zo werk ik", en: "How I work" }} /></p>
        <h2 id="ls-werkwijze" className="ls-h1"><T t={{ nl: "Eerst kijken. Dan keuzes maken.", en: "First look. Then make choices." }} /></h2>
      </div>
      <ol className="ls-stappen">
        {STAPPEN.map(([kop, zin], i) => (
          <li key={kop.nl} className="ls-op" style={{ "--i": i } as CSSProperties}>
            <div>
              <h3 className="ls-h3"><T t={kop} /></h3>
              <p className="ls-body"><T t={zin} /></p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}
