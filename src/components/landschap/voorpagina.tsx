import type { CSSProperties } from "react"
import Link from "next/link"
import { T } from "@/components/taal"
import { Pijl } from "@/components/pijl"
import { TelLink } from "@/components/handoff/klant"
import type { L } from "@/lib/i18n"
import { NaReis } from "./na-reis"
import { Reis } from "./reis"
import "./landschap.css"

// Sinds 22 dec 2026 is de voorpagina één 3D-reis (reis.tsx). De tekst is de bestaande copy.
// Daarna schuift een vel met het werk en de diensten over de avondtuin (na-reis.tsx).
//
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

const ROUTES: { href: string; naam: L; zin: L; tags: L[]; beeld: string }[] = [
  { href: "/werk#tuinen", naam: { nl: "Ontwerp & advies", en: "Design & advice" }, zin: { nl: "Eerst helder krijgen wat past bij je tuin, je gebruik en je wensen.", en: "First getting clear on what suits your garden, how you use it and what you want." }, tags: [{ nl: "Tuinontwerp", en: "Garden design" }, { nl: "Beplantingsplan", en: "Planting plan" }, { nl: "Vijverscan", en: "Pond scan" }], beeld: "/reis/b6.webp" },
  { href: "/werk#tuinen", naam: { nl: "Tuinen & renovatie", en: "Gardens & renovation" }, zin: { nl: "Een bestaande buitenruimte opnieuw inrichten, van plan tot uitvoering.", en: "Redesigning an existing outdoor space, from plan to build." }, tags: [{ nl: "Aanleg", en: "Build" }, { nl: "Renovatie", en: "Renovation" }, { nl: "Bestrating", en: "Paving" }, { nl: "Onderhoud", en: "Maintenance" }], beeld: "/reis/b14.webp" },
  { href: "/werk#vijvers", naam: { nl: "Vijvers & water", en: "Ponds & water" }, zin: { nl: "Aandacht voor aanleg, renovatie en het samenspel van water, planten en techniek.", en: "Building, renovation and the interplay of water, plants and technology." }, tags: [{ nl: "Nieuwe vijver", en: "New pond" }, { nl: "Renovatie", en: "Renovation" }, { nl: "Filtering", en: "Filtration" }, { nl: "Onderhoud", en: "Maintenance" }], beeld: "/reis/b10.webp" },
  { href: "/tuinen/borderpakketten", naam: { nl: "Zelf aan de slag", en: "Do it yourself" }, zin: { nl: "Een duidelijk plan en gerichte hulp als je zelf wilt aanleggen.", en: "A clear plan and focused help if you want to build it yourself." }, tags: [{ nl: "Borderpakketten", en: "Border kits" }, { nl: "Plan op papier", en: "Plan on paper" }, { nl: "Materialen", en: "Materials" }], beeld: "/reis/b13.webp" },
]

export const STAPPEN: [L, L][] = [
  [{ nl: "Kennismaken", en: "Get in touch" }, { nl: "Stuur een foto via WhatsApp of bel. Binnen een dag hoor je of ik kan helpen.", en: "Send a photo via WhatsApp or call. Within a day you'll know whether I can help." }],
  [{ nl: "Bezoek", en: "Visit" }, { nl: "Ik kom kijken, meet op en test bodem of water. Leidt het tot werk, dan verreken ik het bezoek.", en: "I come and look, measure up and test soil or water. If it leads to work, the visit is deducted." }],
  [{ nl: "Plan en vaste prijs", en: "Plan and fixed price" }, { nl: "Een plan op papier en een prijs die vaststaat, met wat er wel en niet in zit.", en: "A plan on paper and a price that's fixed, with what is and isn't included." }],
  [{ nl: "Aanleg", en: "Build" }, { nl: "Ik doe het werk zelf, van grondwerk tot de laatste plant.", en: "I do the work myself, from groundwork to the last plant." }],
  [{ nl: "Oplevering en nazorg", en: "Handover and aftercare" }, { nl: "We lopen samen alles na. Daarna onderhoud ik het als je wilt, zodat het blijft werken.", en: "We check everything together. After that I maintain it if you like, so it keeps working." }],
]


export function LandschapVoorpagina() {
  const [ontwerp, tuinen, vijvers, zelf] = ROUTES
  const dienst = (r: (typeof ROUTES)[number]) => (
    <>
      <h2 className="ls-display"><T t={r.naam} /></h2>
      <p className="ls-body"><T t={r.zin} /></p>
    </>
  )
  const start = (plek: string) => (
    <TelLink href="/start-een-project" gebeurtenis="cta_project" plek={plek} className="ls-knop ls-knop-actie">
      <T t={{ nl: "Start een project", en: "Start a project" }} /> <Pijl richting="ne" />
    </TelLink>
  )
  const naar = (href: string, t: L) => <Link href={href} className="ls-knop ls-knop-lijn"><T t={t} /></Link>
  return (
    <div className="ls ls-thuis">
      <Reis
        hoofdstukken={[
          // tekening
          <div key="opening">
            <p className="ls-label"><T t={{ nl: "Ontwerp, aanleg en onderhoud", en: "Design, build and care" }} /></p>
            <h1 id="ls-titel" className="ls-display"><T t={{ nl: "Natuurlijke tuinen en vijvers in Zuid-Limburg.", en: "Natural gardens and ponds in South Limburg." }} /></h1>
            {start("opening")}
          </div>,
          // de tuin is af
          <h2 key="tuin" className="ls-display"><T t={{ nl: "Een tuin die met je meegroeit.", en: "A garden that grows with you." }} /></h2>,
          // laag over het water
          <div key="vijvers">{dienst(vijvers)}{naar(vijvers.href, { nl: "Bekijk vijvers", en: "See ponds" })}</div>,
          // onder water
          <div key="natuur">
            <h2 className="ls-display"><T t={{ nl: "Werk mét de natuur, niet ertegenin.", en: "Work with nature, not against it." }} /></h2>
            <p className="ls-body"><T t={{ nl: "Beplanting die past bij grond en zon, en een vijver die zichzelf in balans houdt.", en: "Planting that suits soil and sun, and a pond that keeps itself in balance." }} /></p>
          </div>,
          // tuinpad
          <div key="tuinen">{dienst(tuinen)}{naar(tuinen.href, { nl: "Bekijk tuinen", en: "See gardens" })}</div>,
          // ontwerptafel
          <div key="ontwerp">
            <h2 className="ls-display"><T t={ontwerp.naam} /></h2>
            <ol className="rs-stappen">{STAPPEN.map(([kop]) => <li key={kop.nl}><T t={kop} /></li>)}</ol>
            {naar("/studio#werkwijze", { nl: "Zo werk ik", en: "How I work" })}
          </div>,
          // avond
          <div key="kennismaken">
            <h2 className="ls-display"><T t={STAPPEN[0][0]} /></h2>
            <p className="ls-body"><T t={STAPPEN[0][1]} /></p>
            {start("reis")}
          </div>,
        ]}
      />
      <NaReis diensten={[vijvers, tuinen, ontwerp, zelf]} />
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
