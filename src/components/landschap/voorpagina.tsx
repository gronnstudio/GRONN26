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
import { Seizoenen } from "./seizoenen"
import { Galerij } from "./galerij"
import { LabSticky } from "@/components/architect/lab"
import { Opkomst } from "./opkomst"
import { Merken } from "./merken"
import {
  PAD_BORDERS, NICK, NICK_WERK,
  VIJVER_SFEER, VIJVERRENOVATIE,
} from "./beelden"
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

      {/* Herken je dit? Drie losse kaartjes met wat mensen vaak zeggen (Quadro, Nick
          16 dec 2026). Geen reviews en geen namen: situaties, geen citaten van klanten. */}
      <section className="ls-raster ls-sectie hk" aria-labelledby="hk-kop">
        <h2 id="hk-kop" className="ls-h1 vg-kop hk-kop ls-op">
          <T t={{ nl: "Herken je dit?", en: "Sound familiar?" }} /> <span className="vg-grijs"><T t={{ nl: "Daar maak ik een plan van.", en: "I turn it into a plan." }} /></span>
        </h2>
        <ul className="hk-kaarten">
          {HERKEN.map(([zin, uitleg], i) => (
            <li key={zin.nl} className="hk-kaart ls-op" style={{ "--i": i } as CSSProperties}>
              <p className="ls-h3"><T t={zin} /></p>
              <p className="ls-body"><T t={uitleg} /></p>
            </li>
          ))}
        </ul>
      </section>

      {/* 03 · Werk (beeld 06): alleen eigen werk, met toestemming */}
      <section className="ls-sectie ls-werk" aria-labelledby="ls-werk">
        <Galerij
          kop={
            <div className="ls-raster ls-sectiekop ls-op">
              <div>
                <h2 id="ls-werk" className="ls-h1 vg-kop"><T t={{ nl: "Van eerste idee", en: "From first idea" }} /> <span className="vg-grijs"><T t={{ nl: "naar buiten.", en: "to outside." }} /></span></h2>
              </div>
              <CirkelLink href="/werk" voor={{ nl: "Bekijk alle", en: "See all" }} woord={{ nl: "projecten", en: "projects" }} />
            </div>
          }
        >
          {/* Nieuwste eerst, hooguit vijf (eigenaar, 13 dec 2026); een nieuw project
              in WERK staat hier vanzelf. De beelden laden pas als ze in beeld komen. */}
          {[...WERK].reverse().slice(0, 5).map((p) => {
            const staand = p.foto.height > p.foto.width
            return (
              // Firma (16 dec 2026): elk project een paneel met de foto en het verhaal
              // naast elkaar; geen tekst over de eigen foto.
              <Link key={p.href} href={p.href} className={`ls-werkkaart ls-galerij-kaart ls-wpaneel ${staand ? "ls-wpaneel-staand" : ""}`} transitionTypes={["schuif"]}>
                <ViewTransition name={p.morph} share="morph" default="none">
                  <Beeld beeld={{ ...p.foto, soort: "project", brandpunt: p.brandpunt }} sizes={staand ? "(min-width: 1024px) 26vw, 86vw" : "(min-width: 1024px) 44vw, 86vw"} className="ls-werkbeeld" decoratief />
                </ViewTransition>
                <span className="ls-wpaneel-tekst">
                  <span className="ls-label"><T t={p.type} /> · {p.plaats}</span>
                  <span className="ls-h3 ls-werknaam"><T t={p.titel} /></span>
                  <span className="ls-body ls-wpaneel-zin"><T t={p.kort.keuze} /></span>
                  <span className="ca-link ls-wpaneel-link"><T t={{ nl: "Bekijk het project", en: "View the project" }} /> <Pijl richting="e" /></span>
                </span>
              </Link>
            )
          })}
          <Link href="/werk" className="ls-galerij-eind" transitionTypes={["schuif"]}>
            <span className="ls-h2"><T t={{ nl: "Al het werk", en: "All work" }} /></span>
            <Pijl richting="e" />
          </Link>
        </Galerij>
        <p className="ls-raster ls-annotatie ls-werk-noot"><T t={{ nl: "Uitsluitend eigen projectfotografie, met toestemming van de klant.", en: "Only my own project photography, with the client's permission." }} /></p>
      </section>

      {/* 04 · Routes (beeld 07) */}
      <section className="ls-raster ls-sectie ls-routes ar-inv ls-blok-donker" aria-labelledby="ls-routes">
        <div className="ls-routes-kop ls-op">
          <p className="ls-label"><T t={{ nl: "Aanbod", en: "Services" }} /></p>
          <h2 id="ls-routes" className="ls-h1 vg-kop"><T t={{ nl: "Wat heeft jouw", en: "What does your" }} /> <span className="vg-grijs"><T t={{ nl: "buitenruimte nodig?", en: "outdoor space need?" }} /></span></h2>
          <Beeld beeld={PAD_BORDERS} sizes="(min-width: 1024px) 34vw, 100vw" className="ls-routes-beeld" />
        </div>
        {/* Een lijst die per regel openklapt (Fabrica, Nick 16 dec 2026: "WOW!") */}
        <div className="ls-routes-lijst">
          {ROUTES.map((r, i) => (
            <details key={r.naam.nl} name="route" className="ls-dienst ls-op" open={i === 0}>
              <summary className="ls-dienst-kop">
                <span className="ls-h3"><T t={r.naam} /></span>
                <span className="ls-dienst-plus" aria-hidden />
              </summary>
              <div className="ls-dienst-inhoud">
                <p className="ls-body"><T t={r.zin} /></p>
                <ul className="ls-dienst-tags">
                  {r.tags.map((t) => <li key={t.nl}><T t={t} /></li>)}
                </ul>
                <Link href={r.href} className="ca-link" transitionTypes={["schuif"]}>
                  <T t={{ nl: "Bekijk", en: "View" }} /> <T t={r.naam} /> <Pijl richting="e" />
                </Link>
              </div>
            </details>
          ))}
        </div>
      </section>

      {/* Zonder en met GRØNN naast elkaar (Kora "Before / After", Nouva; Nick 16 dec
          2026). Alleen wat klopt voor elke klus. */}
      <section className="ls-raster ls-sectie vg" aria-labelledby="vg-kop">
        <h2 id="vg-kop" className="ls-h1 vg-kop ls-op">
          <T t={{ nl: "Wat verandert er", en: "What changes" }} /> <span className="vg-grijs"><T t={{ nl: "als je met mij werkt.", en: "when you work with me." }} /></span>
        </h2>
        <div className="vg-kolom ls-op">
          <p className="ls-label"><T t={{ nl: "Los geregeld", en: "Arranged separately" }} /></p>
          <ul>{VERGELIJK.map(([zonder]) => <li key={zonder.nl}><Kruis /><T t={zonder} /></li>)}</ul>
        </div>
        <div className="vg-kolom vg-met ls-op">
          <p className="ls-label"><T t={{ nl: "Met GRØNN", en: "With GRØNN" }} /></p>
          <ul>{VERGELIJK.map(([, met]) => <li key={met.nl}><Vink /><T t={met} /></li>)}</ul>
        </div>
      </section>

      {/* Eén sticky beeld-tekstsectie die een ontwerpkeuze uitlegt (Nicks prompt,
          15 dec 2026), met een eigen foto en alleen feiten uit de projecttekst. */}
      <LabSticky
        beeld={VIJVERRENOVATIE}
        label={{ nl: "Een ontwerpkeuze", en: "A design choice" }}
        kop={{ nl: "Twee vijvers, één watersysteem.", en: "Two ponds, one water system." }}
        alineas={[
          { nl: "In Elsloo lagen twee vijvers, een waterval en een beekloop. Ik heb ze verbonden tot één systeem, zodat het water rond kan lopen.", en: "In Elsloo there were two ponds, a waterfall and a stream. I connected them into one system, so the water can circulate." },
          { nl: "Bijna elk onderdeel heeft invloed op de rest: van de route van een ondergrondse leiding tot de plek van een plantmand.", en: "Almost every part affects the rest: from the route of an underground pipe to the spot for a planting basket." },
          { nl: "Circa 5.000 liter water, met techniek, beplanting en een natuurlijke afwerking.", en: "About 5,000 litres of water, with technology, planting and a natural finish." },
        ]}
      >
        <CirkelLink href="/werk/vijverrenovatie" transitionTypes={["schuif"]} voor={{ nl: "Bekijk het", en: "View the" }} woord={{ nl: "project", en: "project" }} />
      </LabSticky>

      {/* 06 · Studio (beeld 10): Nick zelf, geen gegenereerde vervanger */}
      <section className="ls-raster ls-sectie ls-studio" aria-labelledby="ls-studio">
        <div className="ls-studio-tekst ls-op">
          <p className="ls-label">Studio</p>
          <h2 id="ls-studio" className="ls-h1 vg-kop"><T t={{ nl: "Van ontwerp tot uitvoering:", en: "From design to build:" }} /> <span className="vg-grijs"><T t={{ nl: "één aanspreekpunt.", en: "one point of contact." }} /></span></h2>
          <p className="ls-body ls-lees ls-inkleur">
            <T t={{ nl: "Ik ben Nick Peters, ontwerper en hovenier achter GRØNN Studio. Ik kijk naar het geheel en werk het buiten uit: van water en beplanting tot de aansluiting van materialen.", en: "I'm Nick Peters, the designer and gardener behind GRØNN Studio. I look at the whole and work it out on site: from water and planting to how the materials meet." }} />
          </p>
          <CirkelLink href="/over" transitionTypes={["schuif"]} voor={{ nl: "Meer over", en: "More about" }} woord={{ nl: "mij", en: "me" }} />
        </div>
        <Beeld beeld={NICK} sizes="(min-width: 1024px) 30vw, 100vw" className="ls-studio-portret ls-op" />
        <Beeld beeld={NICK_WERK} sizes="(min-width: 1024px) 18vw, 50vw" className="ls-studio-werk ls-op" />
      </section>

      {/* Merken waar ik mee werk (29 nov 2026) */}
      <Merken />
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
