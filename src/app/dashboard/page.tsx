import type { Metadata } from "next"
import { cookies } from "next/headers"
import Link from "next/link"
import { redirect } from "next/navigation"
import { GreunRegel } from "@/components/crm/greun/greun"
import { Concept } from "@/components/crm/schil/concept"
import { Agenda, Deel, Kop, hoofd, kort } from "@/components/crm/schil/delen"
import { Doe, Venster } from "@/components/crm/schil/venster"
import { leesInkoop } from "@/lib/beheer/inkoop"
import { DIENSTEN, leesKlanten } from "@/lib/beheer/klanten"
import { VOLGERS } from "@/lib/beheer/instagram-cijfers"
import { leesStand } from "@/lib/beheer/stand"
import { actief, leesStudio, volgendeStap } from "@/lib/beheer/studio"
import { leesTeksten } from "@/lib/beheer/teksten"
import { leesUren, weekVan } from "@/lib/beheer/uren"
import { isOnderhoud, metTijd } from "@/lib/crm/agenda"
import { telefoonAgenda } from "@/lib/crm/telefoon-agenda"
import { PLEKKEN, gekozenSeizoen, plekVanKlant, seizoenen, urenIn } from "@/lib/crm/dossier"
import { ontwerpenVan } from "@/lib/crm/ontwerpen"
import { LOPEND, geldOverzicht, geldPerMaand, plusDagen, vandaagNL, waardeVan } from "@/lib/crm/overzicht"
import { agendaVan, bundelFacturen, conceptenVan, dagtaken, type Dagtaak } from "@/lib/crm/werkdag"
import { aanvraagKlaar, aanvraagNaarKlant } from "./acties"
import { stapGedaan, stukHerinnerd, zetFase, zetStap } from "./klanten/acties"
import { alGefactureerd, offerteGevraagd, planKlus, stapMorgen } from "./werk-acties"

// Het overzicht naar Nicks Master UI Prompt (24 dec 2026): wat op hem wacht, wat klaarligt om te
// versturen, en hoe het werk ervoor staat. Elk getal wordt uitgerekend uit de klantkaarten.
export const metadata: Metadata = { title: "Overzicht" }
export const dynamic = "force-dynamic"

// De oude tabbladen van het dashboard (?tab=) zijn eigen onderdelen geworden.
const OUD: Record<string, string> = { klanten: "/dashboard/aanvragen", geld: "/dashboard/geld", social: "/dashboard/social", links: "/dashboard/links" }

const wanneer = (t: Dagtaak) => (t.soort === "offerte" ? "Geen antwoord" : t.soort === "stil" ? "Stil" : t.soort === "klaar" ? "Klus klaar" : t.soort === "plannen" ? "Akkoord" : t.laat > 0 ? `${t.laat} ${t.laat === 1 ? "dag" : "dagen"} te laat` : t.soort === "aanvraag" ? "Nieuw" : "Vandaag")
/** Hele euro's: hier gaat het om de grote lijn, de centen staan bij de offerte. */
const euro = (n: number) => `€\u00a0${Math.round(n).toLocaleString("nl-NL")}`
const uur = (n: number) => `${n.toLocaleString("nl-NL", { maximumFractionDigits: 1 })} uur`
function Knoppen({ t }: { t: Dagtaak }) {
  const id = t.klantId ?? ""
  return (
    <>
      {t.telefoon && <a href={`tel:${t.telefoon.replace(/[^\d+]/g, "")}`} className="knop">Bel<span className="weg-uit-beeld"> {t.naam}</span></a>}
      {t.soort === "stil" && (
        <Venster knop="Stap erbij" titel={`Volgende stap voor ${t.naam}`} uitleg="Op die dag staat hij vanzelf weer hier." actie={zetStap.bind(null, id)}>
          <label className="heel">Wat ga je doen?<input name="volgende" required maxLength={300} /></label>
          <label className="heel">Wanneer<input name="opvolgen" type="date" required defaultValue={plusDagen(vandaagNL(), 1)} /></label>
        </Venster>
      )}
      {t.soort === "stil" && <Doe actie={zetFase.bind(null, id, "Verloren")} klaar="Staat op verloren" className="link">Gaat niet door</Doe>}
      {t.soort === "stap" && <Doe actie={stapGedaan.bind(null, id)} klaar="Gedaan, staat bij de klant">Gedaan</Doe>}
      {t.soort === "stap" && <Doe actie={stapMorgen.bind(null, id)} klaar="Staat morgen weer klaar" className="link">Morgen</Doe>}
      {t.soort === "offerte" && <Doe actie={offerteGevraagd.bind(null, id, 7)} klaar="Gedaan, over een week weer">Gedaan</Doe>}
      {t.soort === "offerte" && <Doe actie={offerteGevraagd.bind(null, id, 1)} klaar="Staat morgen weer klaar" className="link">Morgen</Doe>}
      {t.soort === "aanvraag" && <Doe actie={aanvraagNaarKlant.bind(null, t.doel!)}>Maak klant</Doe>}
      {t.soort === "aanvraag" && <Doe actie={aanvraagKlaar.bind(null, t.doel!, true)} klaar="Aanvraag afgehandeld" className="link">Wordt niets</Doe>}
      {t.soort === "klaar" && <Link href={t.href} className="knop">Factuur maken</Link>}
      {t.soort === "klaar" && <Doe actie={alGefactureerd.bind(null, id)} klaar="Van de lijst. De offerte staat in het archief" className="link">Al gefactureerd</Doe>}
      {t.soort === "plannen" && (
        <Venster knop="Dag kiezen" titel={`Klus van ${t.naam} inplannen`} uitleg="Hij komt in je agenda en de klant staat op Gepland." actie={planKlus.bind(null, id)}>
          <label className="heel">Eerste werkdag<input name="datum" type="date" required defaultValue={plusDagen(vandaagNL(), 7)} /></label>
        </Venster>
      )}
      {t.soort === "plannen" && <Doe actie={zetFase.bind(null, id, "Gepland")} klaar="Staat op gepland" className="link">Is al gepland</Doe>}
      {t.soort === "factuur" && <Link href={t.href} className="knop">Herinnering maken</Link>}
      {t.soort === "factuur" && t.doel && <Doe actie={stukHerinnerd.bind(null, id, t.doel!, true)} klaar="Genoteerd als herinnerd" className="link">Al herinnerd</Doe>}
    </>
  )
}

export default async function Overzicht({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab } = await searchParams
  if (tab && OUD[tab]) redirect(OUD[tab])

  const [klanten, stand, teksten, studio, inkoop, uren, koek] = await Promise.all([leesKlanten(), leesStand(), leesTeksten(), leesStudio(), leesInkoop(), leesUren(), cookies()])
  const nu = vandaagNL()
  const seizoen = gekozenSeizoen(seizoenen(nu), koek.get("crm-seizoen")?.value)
  const alle = dagtaken(klanten, stand, nu, teksten.review)
  const taken = bundelFacturen(alle)
  // Elk bericht staat onder zijn taak. Wat Nick zelf schreef zonder taak erbij, is een eigen regel.
  const over = conceptenVan(klanten, alle)
  const lijst = taken.map((t) => {
    const i = over.findIndex((c) => c.id === `bericht-${t.id}` || (!t.bericht && c.bewaard && c.klantId === t.klantId))
    return { t, c: i < 0 ? undefined : over.splice(i, 1)[0] }
  })
  const aantal = lijst.length + over.length
  const maanden = geldPerMaand(klanten, inkoop, nu)
  const hoogst = Math.max(1, ...maanden.flatMap((m) => [m.gefactureerd, m.inkoop]))
  // Ook wat er op zijn telefoon staat; dat blijft op het scherm en gaat niet naar Greun.
  const telefoon = (await telefoonAgenda(nu, plusDagen(nu, 60))).punten.map((p) => ({ id: p.id, datum: p.datum, wat: metTijd(p), href: "/dashboard/planning" }))
  const agendaTot = (van: string, tot: string) => [...agendaVan(klanten, stand, van, tot), ...telefoon.filter((p) => p.datum >= van && p.datum <= tot)].sort((a, b) => a.datum.localeCompare(b.datum) || a.wat.localeCompare(b.wat))
  const agenda = agendaTot(plusDagen(nu, 1), plusDagen(nu, 60)).slice(0, 5)
  const geld = geldOverzicht(klanten, nu)
  const nieuw = stand.aanvragen.filter((a) => !a.klaar).length

  const perPlek = PLEKKEN.map((p) => ({ ...p, n: klanten.filter((k) => plekVanKlant(k) === p.naam).length + (p.naam === "Kennismaken" ? nieuw : 0) }))
  const meest = Math.max(1, ...perPlek.map((p) => p.n))
  const volgers = VOLGERS.at(-1)!
  const erbij = volgers.aantal - (VOLGERS.findLast((v) => v.datum <= plusDagen(volgers.datum, -28)) ?? VOLGERS[0]).aantal
  // Het hele bedrijf in één blik (Nick, 30 dec 2026: "ik wil in overzicht een overzicht van alles"): elk onderdeel één tegel.
  const lopend = klanten.filter((k) => LOPEND.includes(k.fase))
  const vast = klanten.filter(isOnderhoud).length
  const week = agendaTot(nu, plusDagen(nu, 7))
  const ontwerpen = ontwerpenVan(klanten)
  const maand = maanden.find((m) => m.maand === nu.slice(0, 7))
  const gewerkt = uren.filter((r) => weekVan(r.datum).maandag === weekVan(nu).maandag).reduce((t, r) => t + r.uren, 0)
  const verkocht = [...stand.bestellingen, ...stand.bonnen, ...stand.gidsen].filter((x) => x.status === "betaald")
  const klaarzetten = stand.bestellingen.filter((x) => x.status === "betaald" && !x.klaar).length + stand.bonnen.filter((x) => x.status === "betaald" && x.adres && !x.verstuurd).length
  const doet = actief(studio.posts, nu)
  const inPlanning = doet.filter((p) => p.fase === "Ingepland").length
  const cijfers: [string, string, string, string][] = [
    ["Aanvragen", String(perPlek[0].n), nieuw ? `${nieuw} nog niet bekeken` : "Allemaal bekeken", "/dashboard/aanvragen"],
    ["Offertes open", euro(geld.offertesOpenSom), `${geld.offertesOpen.length} ${geld.offertesOpen.length === 1 ? "wacht" : "wachten"} op antwoord`, "/dashboard/offertes"],
    ["Projecten", String(lopend.length), lopend.length ? `Samen ${euro(lopend.reduce((t, k) => t + (waardeVan(k) ?? 0), 0))}` : "Niets loopt nu", "/dashboard/projecten"],
    ["Komende week", String(week.length), week[0] ? `${hoofd(kort(week[0].datum, nu)).replace(/ \d{4}$/, "")}: ${week[0].wat}` : "Niets in je agenda", "/dashboard/planning"],
    ["Ontwerpen", String(ontwerpen.length), ontwerpen[0] ? `Laatste: ${ontwerpen[0].klant.naam}` : "Nog geen tekeningen", "/dashboard/ontwerpen"],
    ["Onderhoud", String(vast), vast === 1 ? "Vaste klant" : "Vaste klanten", "/dashboard/onderhoud"],
    ["Nog te ontvangen", euro(geld.teOntvangenSom), geld.teLaat.length ? `${euro(geld.teLaatSom)} is te laat` : "Niets te laat", "/dashboard/geld"],
    ["Deze maand", euro(maand?.gefactureerd ?? 0), `${euro(maand?.over ?? 0)} over na inkoop`, "/dashboard/facturen"],
    ["Uren deze week", gewerkt.toLocaleString("nl-NL", { maximumFractionDigits: 1 }), gewerkt ? "Ingevuld" : "Nog niets ingevuld", "/dashboard/uren"],
    ["Studio", String(doet.filter((p) => p.fase !== "Geplaatst").length - inPlanning), `Posts in de maak, ${inPlanning} ingepland`, "/dashboard/studio"],
    ["Volgers", String(volgers.aantal), `${erbij} erbij in vier weken`, "/dashboard/instagram"],
    ["Winkel", euro(verkocht.reduce((t, x) => t + x.bedrag, 0)), klaarzetten ? `${klaarzetten} nog klaarzetten` : verkocht.length ? "Alles is geregeld" : "Nog niets verkocht", "/dashboard/aanvragen"],
  ]
  const stap = volgendeStap(doet, nu)
  const posts = doet.filter((p) => p.fase !== "Geplaatst" && p.datum >= nu && p.datum <= plusDagen(nu, 7)).sort((a, b) => a.datum.localeCompare(b.datum))

  const ruimte = urenIn(klanten, seizoen)

  return (
    <main className="nc">
      <Kop
        titel={aantal ? `${aantal} ${aantal === 1 ? "ding wacht" : "dingen wachten"} op mij` : "Vandaag is rustig"}
        sub={hoofd(new Date(`${nu}T12:00Z`).toLocaleDateString("nl-NL", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }))}
      />
      <GreunRegel />

      <ul className="kpi alles">
        {cijfers.map(([naam, getal, uitleg, href]) => (
          <li key={naam}><Link href={href}><b>{naam}</b><span className="cijfer">{getal}</span><span className="dim klein">{uitleg}</span></Link></li>
        ))}
      </ul>

      <div className="twee gelijk">
        <div>
          <Deel titel="Wacht op mij">
            <ul className="lijst wachtrij">
              {lijst.map(({ t, c }) => (
                <li key={t.id}>
                  <div>
                    <Link href={t.href}><b>{t.kop}</b></Link>
                    <p><span className={`klein ${t.laat > 0 && t.soort !== "offerte" ? "rood" : "dim"}`}>{wanneer(t)}.</span> {hoofd(t.wat)}</p>
                  </div>
                  {c && <Concept key={c.id + c.tekst} c={c} bij />}
                  <div className="rij"><Knoppen t={t} /></div>
                </li>
              ))}
              {over.map((c) => (
                <li key={c.id + c.tekst}>
                  <div><Link href={`/dashboard/klanten/${c.klantId}`}><b>Bericht voor {c.naam}</b></Link><p className="dim klein">{c.waarom}</p></div>
                  <Concept c={c} bij />
                </li>
              ))}
              {!aantal && <li className="leeg">Niemand wacht op je. Zet bij een klant een volgende stap met een datum, dan staat hij hier op die dag.</li>}
            </ul>
          </Deel>
        </div>
        <div>
          {maanden.length > 0 && (
            <Deel titel="Geld per maand" rechts={<Link href="/dashboard/geld" className="link">Alles over geld</Link>}>
              <p className="legenda klein"><span>Gefactureerd</span><span>Inkoop</span><b>Over</b></p>
              <ul className="balken geldmaand">
                {maanden.map((m) => (
                  <li key={m.maand}>
                    <span>{hoofd(new Date(`${m.maand}-15T12:00Z`).toLocaleDateString("nl-NL", { month: "long" }))}</span>
                    <span>
                      {([["Gefactureerd", m.gefactureerd], ["Inkoop", m.inkoop]] as const).map(([naam, n]) => (
                        <span key={naam}><i><i style={{ width: `${(n / hoogst) * 100}%` }} /></i><span className="klein"><span className="weg-uit-beeld">{naam} </span>{euro(n)}</span></span>
                      ))}
                    </span>
                    <b className={m.over < 0 ? "rood" : undefined}><span className="weg-uit-beeld">Over </span>{euro(m.over)}</b>
                  </li>
                ))}
              </ul>
              <p className="dim klein">Zonder btw, op de datum van de factuur. Over is wat er na inkoop overblijft voor je uren en de rest.</p>
            </Deel>
          )}
          <Deel titel="Studio" rechts={<Link href="/dashboard/studio" className="link">Hele week</Link>}>
            <p className="stapwat"><b>{stap.wat}</b>{stap.post && <><br />{stap.post.hook || stap.post.idee}</>}</p>
            <p className="dim">{stap.waarom}</p>
            <p><Link href={stap.post ? `/dashboard/studio/${stap.post.id}` : "/dashboard/studio"} className="knop">{stap.post ? "Open deze post" : "Naar de Studio"}</Link></p>
            {posts.length > 0 && <Agenda regels={posts.map((p) => ({ id: p.id, datum: p.datum, wat: p.hook || p.idee, href: `/dashboard/studio/${p.id}` }))} nu={nu} leeg="" />}
          </Deel>
          <Deel titel="Binnenkort" rechts={<Link href="/dashboard/planning" className="link">Hele agenda</Link>}>
            <Agenda regels={agenda} nu={nu} leeg="Nog niets gepland." />
          </Deel>
          <Deel titel="Waar iedereen staat" rechts={<Link href="/dashboard/pipeline" className="link">Hele pipeline</Link>}>
            <ul className="balken">
              {perPlek.map((p) => (
                <li key={p.naam}><Link href={p.href}><span>{p.naam}</span><i><i style={{ width: `${(p.n / meest) * 100}%` }} /></i><b>{p.n}</b></Link></li>
              ))}
            </ul>
          </Deel>
          {DIENSTEN.some((d) => teksten.capaciteit[d] || ruimte[d]) && (
            <Deel titel={`Ruimte in ${seizoen.toLowerCase()}`} rechts={<Link href="/dashboard/instellingen#ruimte" className="link">Uren instellen</Link>}>
              <ul className="balken">
                {DIENSTEN.map((d) => {
                  const heb = teksten.capaciteit[d]
                  return (
                    <li key={d}><span>{d}</span><i data-vol={(heb > 0 && ruimte[d] > heb) || undefined}><i style={{ width: `${heb ? Math.min(100, (ruimte[d] / heb) * 100) : 0}%` }} /></i><b>{uur(ruimte[d])}{heb > 0 && ` van ${heb}`}</b></li>
                  )
                })}
              </ul>
              <p className="dim klein">Alleen afgesproken werk met een dienst en een seizoen telt mee.{!DIENSTEN.some((d) => teksten.capaciteit[d]) && " Vul in hoeveel uur je per seizoen hebt, dan zie je wat er nog past."}</p>
            </Deel>
          )}
        </div>
      </div>
    </main>
  )
}
