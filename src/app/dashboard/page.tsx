import type { Metadata } from "next"
import { cookies } from "next/headers"
import Link from "next/link"
import { redirect } from "next/navigation"
import { GreunRegel } from "@/components/crm/greun/greun"
import { Concept } from "@/components/crm/schil/concept"
import { Agenda, Deel, Kop, hoofd } from "@/components/crm/schil/delen"
import { DossierLade } from "@/components/crm/schil/dossier"
import { KlantTabel } from "@/components/crm/schil/klanttabel"
import { Doe, Venster } from "@/components/crm/schil/venster"
import { DIENSTEN, isOpen, leesKlanten } from "@/lib/beheer/klanten"
import { leesStand } from "@/lib/beheer/stand"
import { leesTeksten } from "@/lib/beheer/teksten"
import { isOnderhoud, onderhoudsbeurten } from "@/lib/crm/agenda"
import { PLEKKEN, STRAAL, gekozenSeizoen, klantrij, kmVan, plekVanKlant, seizoenen, teVerrekenen, urenIn } from "@/lib/crm/dossier"
import { geldOverzicht, plusDagen, vandaagNL } from "@/lib/crm/overzicht"
import { agendaVan, conceptenVan, dagtaken, type Dagtaak } from "@/lib/crm/werkdag"
import { aanvraagKlaar, aanvraagNaarKlant } from "./acties"
import { stapGedaan, stukHerinnerd, zetFase, zetStap } from "./klanten/acties"
import { offerteGevraagd, stapMorgen } from "./werk-acties"

// Het overzicht naar Nicks Master UI Prompt (24 dec 2026): wat op hem wacht, wat klaarligt om te
// versturen, en hoe het werk ervoor staat. Elk getal wordt uitgerekend uit de klantkaarten.
export const metadata: Metadata = { title: "Overzicht" }
export const dynamic = "force-dynamic"

// De oude tabbladen van het dashboard (?tab=) zijn eigen onderdelen geworden.
const OUD: Record<string, string> = { klanten: "/dashboard/aanvragen", geld: "/dashboard/geld", social: "/dashboard/social", links: "/dashboard/links" }

const wanneer = (t: Dagtaak) => (t.soort === "offerte" ? "Geen antwoord" : t.soort === "stil" ? "Stil" : t.laat > 0 ? `${t.laat} ${t.laat === 1 ? "dag" : "dagen"} te laat` : t.soort === "aanvraag" ? "Nieuw" : "Vandaag")
/** Hele euro's: hier gaat het om de grote lijn, de centen staan bij de offerte. */
const euro = (n: number) => `€\u00a0${Math.round(n).toLocaleString("nl-NL")}`
const uur = (n: number) => `${n.toLocaleString("nl-NL", { maximumFractionDigits: 1 })} uur`
/** De afstandslijn loopt tot hier; wie verder woont staat op het eind. */
const VERST = 50

function Knoppen({ t }: { t: Dagtaak }) {
  const id = t.klantId ?? ""
  return (
    <>
      {t.telefoon && <a href={`tel:${t.telefoon.replace(/[^\d+]/g, "")}`} className="knop">Bel<span className="weg-uit-beeld"> {t.naam}</span></a>}
      {t.bericht && <a href={`#bericht-${t.id}`} className="knop">Bericht<span className="weg-uit-beeld"> voor {t.naam} nakijken</span></a>}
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
      {t.soort === "factuur" && <Link href={t.href} className="knop">Herinnering maken</Link>}
      {t.soort === "factuur" && <Doe actie={stukHerinnerd.bind(null, id, t.doel!, true)} klaar="Genoteerd als herinnerd" className="link">Al herinnerd</Doe>}
    </>
  )
}

export default async function Overzicht({ searchParams }: { searchParams: Promise<{ tab?: string; dossier?: string }> }) {
  const { tab, dossier } = await searchParams
  if (tab && OUD[tab]) redirect(OUD[tab])

  const [klanten, stand, teksten, koek] = await Promise.all([leesKlanten(), leesStand(), leesTeksten(), cookies()])
  const nu = vandaagNL()
  const seizoen = gekozenSeizoen(seizoenen(nu), koek.get("crm-seizoen")?.value)
  const taken = dagtaken(klanten, stand, nu, teksten.review)
  const concepten = conceptenVan(klanten, taken)
  const agenda = agendaVan(klanten, stand, plusDagen(nu, 1), plusDagen(nu, 60)).slice(0, 5)
  const geld = geldOverzicht(klanten, nu)
  const nieuw = stand.aanvragen.filter((a) => !a.klaar).length

  const perPlek = PLEKKEN.map((p) => ({ ...p, n: klanten.filter((k) => plekVanKlant(k) === p.naam).length + (p.naam === "Kennismaken" ? nieuw : 0) }))
  const meest = Math.max(1, ...perPlek.map((p) => p.n))
  const verrekenen = klanten.filter((k) => k.fase !== "Verloren" && teVerrekenen(k) > 0)
  const beurt = onderhoudsbeurten(klanten, nu, plusDagen(nu, 365))[0]
  const cijfers: [string, string, string, string][] = [
    ["Open aanvragen", String(perPlek[0].n), nieuw ? `${nieuw} nog niet bekeken` : "Allemaal bekeken", "/dashboard/aanvragen"],
    ["Doorlichtingen te verrekenen", String(verrekenen.length), verrekenen.length ? `${euro(verrekenen.reduce((t, k) => t + teVerrekenen(k), 0))} gaat nog van offertes af` : "Niets te verrekenen", "/dashboard/doorlichtingen"],
    ["Vaste offertes, incl. btw", euro(geld.offertesOpenSom), `${geld.offertesOpen.length} ${geld.offertesOpen.length === 1 ? "wacht" : "wachten"} op antwoord`, "/dashboard/offertes"],
    ["Actief onderhoud", String(klanten.filter(isOnderhoud).length), beurt ? `Volgende ronde ${new Date(`${beurt.datum}T12:00Z`).toLocaleDateString("nl-NL", { day: "numeric", month: "long" })}` : "Nog geen vaste klanten", "/dashboard/onderhoud"],
  ]

  const uren = urenIn(klanten, seizoen)
  const actief = klanten.filter((k) => isOpen(k.fase) || isOnderhoud(k)).map((k) => ({ id: k.id, naam: k.naam, km: kmVan(k) }))
  const ver = actief.filter((k) => k.km !== undefined && k.km > STRAAL)
  const zonder = actief.filter((k) => k.km === undefined).length

  return (
    <main className="nc">
      <Kop
        titel={taken.length ? `${taken.length} ${taken.length === 1 ? "ding wacht" : "dingen wachten"} op mij` : "Vandaag is rustig"}
        sub={hoofd(new Date(`${nu}T12:00Z`).toLocaleDateString("nl-NL", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }))}
      />
      <GreunRegel />

      <ul className="kpi">
        {cijfers.map(([naam, getal, uitleg, href]) => (
          <li key={naam}><Link href={href}><b>{naam}</b><span className="cijfer">{getal}</span><span className="dim klein">{uitleg}</span></Link></li>
        ))}
      </ul>

      <div className="twee gelijk">
        <Deel titel="Wacht op mij">
          <ul className="lijst wachtrij">
            {taken.map((t) => (
              <li key={t.id}>
                <div>
                  <Link href={t.href}><b>{t.kop}</b></Link>
                  <p><span className={`klein ${t.laat > 0 && t.soort !== "offerte" ? "rood" : "dim"}`}>{wanneer(t)}.</span> {hoofd(t.wat)}</p>
                </div>
                <div className="rij"><Knoppen t={t} /></div>
              </li>
            ))}
            {!taken.length && <li className="leeg">Niemand wacht op je. Zet bij een klant een volgende stap met een datum, dan staat hij hier op die dag.</li>}
          </ul>
        </Deel>
        <Deel titel="Concepten ter goedkeuring" rechts={<Link href="/dashboard/log" className="link">Drafts en log</Link>}>
          <p className="dim klein">Er gaat niets vanzelf weg. Keur een bericht goed, dan kun je het kopiëren of openen.</p>
          <ul className="lijst concepten">
            {concepten.map((c) => <Concept key={c.id + c.tekst} c={c} />)}
            {!concepten.length && <li className="leeg">Er ligt geen bericht klaar.</li>}
          </ul>
        </Deel>
      </div>

      <div className="twee gelijk">
        <Deel titel="Waar iedereen staat">
          <ul className="balken">
            {perPlek.map((p) => (
              <li key={p.naam}><Link href={p.href}><span>{p.naam}</span><i><i style={{ width: `${(p.n / meest) * 100}%` }} /></i><b>{p.n}</b></Link></li>
            ))}
          </ul>
        </Deel>
        <Deel titel={`Ruimte in ${seizoen.toLowerCase()}`} rechts={<Link href="/dashboard/instellingen#ruimte" className="link">Uren instellen</Link>}>
          <ul className="balken">
            {DIENSTEN.map((d) => {
              const heb = teksten.capaciteit[d]
              return (
                <li key={d}><span>{d}</span><i data-vol={(heb > 0 && uren[d] > heb) || undefined}><i style={{ width: `${heb ? Math.min(100, (uren[d] / heb) * 100) : 0}%` }} /></i><b>{uur(uren[d])}{heb > 0 && ` van ${heb}`}</b></li>
              )
            })}
          </ul>
          <p className="dim klein">Alleen afgesproken werk met een dienst en een seizoen telt mee.{!DIENSTEN.some((d) => teksten.capaciteit[d]) && " Vul in hoeveel uur je per seizoen hebt, dan zie je wat er nog past."}</p>
        </Deel>
      </div>

      <div className="twee gelijk">
        <Deel titel={`Binnen ${STRAAL} km van Stein`}>
          <div className="afstand" aria-hidden>
            {actief.map((k) => k.km !== undefined && <i key={k.id} title={`${k.naam}, ${k.km} km`} data-ver={k.km > STRAAL || undefined} style={{ left: `${(Math.min(k.km, VERST) / VERST) * 100}%` }} />)}
            <u style={{ left: `${(STRAAL / VERST) * 100}%` }} />
            {[0, 15, STRAAL, VERST].map((n) => <span key={n} style={{ left: `${(n / VERST) * 100}%` }}>{n} km</span>)}
          </div>
          <p>{ver.length ? <span className="rood">Buiten de {STRAAL} km: {ver.map((k) => `${k.naam} (${k.km} km)`).join(", ")}.</span> : actief.length > zonder ? "Al het werk ligt binnen je gebied." : "Nog geen klus met een bekende afstand."}{zonder > 0 && <span className="dim"> Bij {zonder} {zonder === 1 ? "klant" : "klanten"} is de afstand nog niet bekend.</span>}</p>
        </Deel>
        <Deel titel="Binnenkort" rechts={<Link href="/dashboard/planning" className="link">Hele agenda</Link>}>
          <Agenda regels={agenda} nu={nu} leeg="Nog niets gepland." />
        </Deel>
      </div>

      <div className="stapel">
        <Deel titel="Klanten" rechts={<Link href="/dashboard/klanten?nieuw=1" className="link">Klant erbij</Link>}>
          <KlantTabel rijen={klanten.filter((k) => k.fase !== "Verloren").map((k) => klantrij(k, nu)).sort((a, b) => Number(b.open) - Number(a.open) || a.naam.localeCompare(b.naam, "nl"))} nu={nu} leeg="Hier staat nog niemand. Zet je eerste aanvraag erin met de knop bovenaan." />
        </Deel>
      </div>
      <DossierLade id={dossier} klanten={klanten} nu={nu} />
    </main>
  )
}
