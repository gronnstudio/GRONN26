import type { Metadata } from "next"
import Link from "next/link"
import { redirect } from "next/navigation"
import { GreunRegel } from "@/components/crm/greun/greun"
import { Agenda, Deel, hoofd, kort } from "@/components/crm/schil/delen"
import { Doe, Venster } from "@/components/crm/schil/venster"
import { geplandeUren, hoortBij, leesKlanten } from "@/lib/beheer/klanten"
import { leesStand } from "@/lib/beheer/stand"
import { leesTeksten } from "@/lib/beheer/teksten"
import { leesUren } from "@/lib/beheer/uren"
import { LOPEND, geldOverzicht, plusDagen, vandaagNL } from "@/lib/crm/overzicht"
import { agendaVan, dagtaken, eersteStap, type Dagtaak } from "@/lib/crm/werkdag"
import { euro } from "@/lib/format"
import { aanvraagKlaar, aanvraagNaarKlant } from "./acties"
import { stapGedaan, stukHerinnerd, zetFase, zetStap } from "./klanten/acties"
import { offerteGevraagd, stapMorgen } from "./werk-acties"

// Vandaag: één ding groot, de rest eronder. Alles komt uit de klantkaarten en de agenda.
export const metadata: Metadata = { title: "Vandaag" }
export const dynamic = "force-dynamic"

// De oude tabbladen van het dashboard (?tab=) zijn eigen onderdelen geworden.
const OUD: Record<string, string> = { klanten: "/dashboard/aanvragen", geld: "/dashboard/geld", social: "/dashboard/social", links: "/dashboard/links" }

const wanneer = (t: Dagtaak) => (t.soort === "offerte" ? "Geen antwoord" : t.soort === "stil" ? "Stil" : t.laat > 0 ? `${t.laat} ${t.laat === 1 ? "dag" : "dagen"} te laat` : t.soort === "aanvraag" ? "Nieuw" : "Vandaag")

/** Wat je met een taak kunt doen. `groot` is de taak bovenaan, met alle knoppen erbij. */
function Knoppen({ t, groot = false }: { t: Dagtaak; groot?: boolean }) {
  const bel = groot && t.telefoon && <a href={`tel:${t.telefoon.replace(/[^\d+]/g, "")}`} className="knop vol">Bel {t.telefoon}</a>
  const id = t.klantId ?? ""
  return (
    <>
      {bel}
      {t.bericht && <a href={t.bericht.href} className={groot && !bel ? "knop vol" : "knop"} {...(t.bericht.href.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})}>{t.bericht.label}<span className="weg-uit-beeld"> voor {t.naam}</span></a>}
      {t.soort === "stil" && (
        <Venster knop="Stap erbij" className={groot && !bel ? "knop vol" : "knop"} titel={`Volgende stap voor ${t.naam}`} uitleg="Op die dag staat hij vanzelf weer hier." actie={zetStap.bind(null, id)}>
          <label className="heel">Wat ga je doen?<input name="volgende" required maxLength={300} /></label>
          <label className="heel">Wanneer<input name="opvolgen" type="date" required defaultValue={plusDagen(vandaagNL(), 1)} /></label>
        </Venster>
      )}
      {t.soort === "stil" && groot && <Doe actie={zetFase.bind(null, id, "Verloren")} klaar="Staat op verloren">Gaat niet door</Doe>}
      {t.soort === "stap" && <Doe actie={stapGedaan.bind(null, id)} klaar="Gedaan, staat bij de klant">Gedaan</Doe>}
      {t.soort === "offerte" && <Doe actie={offerteGevraagd.bind(null, id, 7)} klaar="Gedaan, over een week weer">Gedaan</Doe>}
      {t.soort === "aanvraag" && <Doe actie={aanvraagNaarKlant.bind(null, t.doel!)} className={groot && !bel && !t.bericht ? "knop vol" : "knop"}>Maak klant</Doe>}
      {t.soort === "factuur" && groot && <Link href={t.href} className="knop vol">Herinnering maken</Link>}
      {t.soort === "factuur" && <Doe actie={stukHerinnerd.bind(null, id, t.doel!, true)} klaar="Genoteerd als herinnerd">{groot ? "Al herinnerd" : "Herinnerd"}</Doe>}
      {groot && t.soort === "stap" && <Doe actie={stapMorgen.bind(null, id)} klaar="Staat morgen weer klaar">Morgen</Doe>}
      {groot && t.soort === "offerte" && <Doe actie={offerteGevraagd.bind(null, id, 1)} klaar="Staat morgen weer klaar">Morgen</Doe>}
      {groot && t.soort === "aanvraag" && <Doe actie={aanvraagKlaar.bind(null, t.doel!, true)} klaar="Aanvraag afgehandeld">Wordt niets</Doe>}
      {groot && t.klantId && <Link href={`/dashboard/klanten/${t.klantId}`} className="knop">Bekijk klant</Link>}
      {groot && t.soort === "agenda" && <Link href={t.href} className="knop vol">Bekijk</Link>}
    </>
  )
}

export default async function Vandaag({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab } = await searchParams
  if (tab && OUD[tab]) redirect(OUD[tab])

  const [klanten, stand, uren, teksten] = await Promise.all([leesKlanten(), leesStand(), leesUren(), leesTeksten()])
  const nu = vandaagNL()
  const [eerst, ...daarna] = dagtaken(klanten, stand, nu, teksten.review)
  const lopend = klanten.filter((k) => LOPEND.includes(k.fase))
  const agenda = agendaVan(klanten, stand, nu, plusDagen(nu, 60)).slice(0, 5)
  const aanvragen = stand.aanvragen.filter((a) => !a.klaar)
  const geld = geldOverzicht(klanten, nu)

  return (
    <main className="nc">
      <section className="eerst">
        {eerst ? (
          <>
            <h1>{eerst.kop}</h1>
            <p>{eerst.laat > 0 && eerst.soort !== "offerte" && `${hoofd(wanneer(eerst))}. `}{hoofd(eerst.wat)}</p>
            <div className="rij"><Knoppen t={eerst} groot /></div>
          </>
        ) : (
          <>
            <h1>Klaar voor vandaag</h1>
            <p>Niemand wacht op je. Zet bij een klant een volgende stap met een datum, dan staat hij hier op die dag.</p>
          </>
        )}
      </section>
      <GreunRegel />

      <div className="twee">
        <div>
          <Deel titel={daarna.length ? "Daarna" : "Verder niets voor vandaag"}>
            <ul className="lijst">
              {daarna.map((t) => (
                <li key={t.id} className="regel">
                  <Link href={t.href}><b>{t.soort === "agenda" ? t.kop : t.naam}</b><span className="dim">{t.soort === "aanvraag" ? "Nieuwe aanvraag: " : ""}{t.soort === "aanvraag" ? t.wat : hoofd(t.wat)}</span></Link>
                  <span className={`klein wanneer ${t.laat > 0 && t.soort !== "offerte" ? "rood" : "dim"}`}>{wanneer(t)}</span>
                  <span className="rij"><Knoppen t={t} /></span>
                </li>
              ))}
            </ul>
          </Deel>
          <Deel titel="Klussen die lopen" rechts={<Link href="/dashboard/projecten" className="link">Alle projecten</Link>}>
            <ul className="lijst">
              {lopend.map((k) => {
                const stap = eersteStap(k)
                const gewerkt = uren.filter((r) => hoortBij(k, r.klant)).reduce((t, r) => t + r.uren, 0)
                const gepland = geplandeUren(k)
                return (
                  <li key={k.id}>
                    <Link href={`/dashboard/projecten/${k.id}`} className="kort">
                      <span><b>{k.naam}</b><br /><span className="dim">{stap ? `Nu: ${stap}` : k.wat}</span></span>
                      <span className="klein">{k.fase}{(gewerkt > 0 || gepland > 0) && <><br /><span className="dim">{gewerkt.toLocaleString("nl-NL")}{gepland > 0 && ` van ${gepland.toLocaleString("nl-NL")}`} uur</span></>}</span>
                    </Link>
                  </li>
                )
              })}
              {!lopend.length && <li className="leeg">Er loopt nu geen klus.</li>}
            </ul>
          </Deel>
        </div>
        <aside>
          <Deel titel="Agenda" rechts={<Link href="/dashboard/planning" className="link">Hele agenda</Link>}>
            <Agenda regels={agenda} nu={nu} leeg="Nog niets gepland." />
          </Deel>
          <Deel titel="Nieuwe aanvragen" rechts={<Link href="/dashboard/aanvragen" className="link">Alle aanvragen</Link>}>
            <ul className="lijst">
              {aanvragen.slice(0, 5).map((a) => (
                <li key={a.id}><Link href="/dashboard/aanvragen" className="kort"><span>{a.naam}</span><span className="dim klein">{kort(a.datum, nu)}</span></Link></li>
              ))}
              {!aanvragen.length && <li className="leeg">Geen nieuwe aanvragen.</li>}
            </ul>
          </Deel>
          <Deel titel="Nog te ontvangen" rechts={<b>{euro(geld.teOntvangenSom)}</b>}>
            <ul className="lijst">
              {geld.teOntvangen.map((s) => (
                <li key={`${s.klant.id}-${s.nummer}`}>
                  <Link href={`/dashboard/klanten/${s.klant.id}?tab=stukken`} className="kort">
                    <span>{s.klant.naam}{geld.teLaat.includes(s) && <><br /><span className="rood klein">te laat</span></>}</span>
                    <span>{euro(s.bedrag)}</span>
                  </Link>
                </li>
              ))}
              {!geld.teOntvangen.length && <li className="leeg">Alles is betaald.</li>}
            </ul>
          </Deel>
        </aside>
      </div>
    </main>
  )
}
