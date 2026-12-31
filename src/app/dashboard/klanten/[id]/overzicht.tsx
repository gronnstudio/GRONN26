import Link from "next/link"
import { notFound } from "next/navigation"
import { Chips, Deel, Feiten, Kop, hoofd, kort } from "@/components/crm/schil/delen"
import { NietVergeten } from "@/components/crm/schil/brein"
import { DossierAanpassen } from "@/components/crm/schil/dossier"
import { OntwerpBeeld } from "@/components/crm/schil/ontwerpen"
import { Stukkenlijst } from "@/components/crm/schil/stukken"
import { Doe, Venster } from "@/components/crm/schil/venster"
import { leesInkoop } from "@/lib/beheer/inkoop"
import { geld, leesKlanten } from "@/lib/beheer/klanten"
import { moodboardVan, zonderMoodboardlink } from "@/lib/crm/klant"
import { leesSamenwerkingen } from "@/lib/beheer/samenwerkingen"
import { leesUren } from "@/lib/beheer/uren"
import { contactKnoppen, plusDagen, vandaagNL, waardeVan } from "@/lib/crm/overzicht"
import { dienstVan, kmVan, letOp, seizoenVan } from "@/lib/crm/dossier"
import { ontwerpenVan } from "@/lib/crm/ontwerpen"
import { klantlijn } from "@/lib/crm/werkdag"
import { euro } from "@/lib/format"
import { nieuweNotitie, stapGedaan, zetStap } from "../acties"
import { gesprek, stapMorgen } from "../../werk-acties"

// Eén klant op één pagina: wat er nu moet, alles wat er gebeurde, en rechts de klus en de gegevens.
// Tuinen, calculaties, stukken en het hele formulier blijven op de bestaande tabbladen.

const FILTERS = { Alles: "", Gesprekken: "Gesprek", Geld: "Geld", Uren: "Uren" } as const
/** Zoveel regels eerst, zodat de gegevens op de telefoon niet onder een lange lijst verdwijnen. */
const EERST = 12

export default async function Overzicht({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ toon?: string; alles?: string; bestond?: string }> }) {
  const [{ id }, { toon, alles, bestond }, klanten, uren, inkoop, samen] = await Promise.all([params, searchParams, leesKlanten(), leesUren(), leesInkoop(), leesSamenwerkingen()])
  const k = klanten.find((x) => x.id === id)
  if (!k) notFound()
  const nu = vandaagNL()
  const pad = `/dashboard/klanten/${k.id}`
  const oud = (tab: string) => `/dashboard/klanten/${k.id}?tab=${tab}`
  const filter = (Object.keys(FILTERS) as (keyof typeof FILTERS)[]).find((f) => f === toon) ?? "Alles"
  const lijn = klantlijn(k, uren, inkoop).filter((r) => !FILTERS[filter] || r.soort === FILTERS[filter])
  const waar = [k.adres, k.plaats].filter(Boolean).join(", ")
  const g = geld(k)
  const waarde = waardeVan(k)
  const km = kmVan(k)
  const bord = moodboardVan(k)
  const ontwerpen = ontwerpenVan([k])
  const heeftStap = !!(k.volgende || k.opvolgen)
  const stapVelden = (
    <>
      <label className="heel">Wat ga je doen?<input name="volgende" required maxLength={300} defaultValue={k.volgende} /></label>
      <label className="heel">Wanneer<input name="opvolgen" type="date" defaultValue={k.opvolgen || plusDagen(nu, 1)} /></label>
    </>
  )

  return (
    <main className="nc">
      {bestond && <p role="status" data-stil style={{ marginBottom: 18 }}>Deze klant bestond al. Je ziet de bestaande kaart.</p>}
      <Kop titel={k.naam} sub={[k.wat, k.plaats].filter(Boolean).join(", ") || k.soort}>
        {contactKnoppen(k).map((c, i) => (
          <a key={c.label} href={c.href} className={i ? "knop" : "knop vol"} {...(c.href.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})}>{c.label}</a>
        ))}
        {bord && <a href={bord} target="_blank" rel="noreferrer" className="knop">Bekijk moodboard</a>}
        <Link href={oud("gegevens")} className="knop">Wijzig</Link>
      </Kop>

      <div className="twee dicht">
        <div>
          <Deel titel="Wat nu?" rechts={<Venster key={`${k.volgende}${k.opvolgen}`} knop={heeftStap ? "Aanpassen" : "Stap erbij"} className="link" titel="Volgende stap" uitleg="Op die dag staat hij vanzelf op het overzicht." actie={zetStap.bind(null, k.id)}>{stapVelden}</Venster>}>
            <ul className="lijst">
              {heeftStap ? (
                <li className="regel">
                  <span><b>{hoofd(k.volgende || "Opvolgen")}</b></span>
                  <span className={`klein wanneer ${k.opvolgen && k.opvolgen < nu ? "rood" : "dim"}`}>{k.opvolgen ? hoofd(kort(k.opvolgen, nu)) : "Geen datum"}</span>
                  <span className="rij">
                    <Doe actie={stapGedaan.bind(null, k.id)} klaar="Gedaan">Gedaan</Doe>
                    {k.opvolgen && k.opvolgen <= nu && <Doe actie={stapMorgen.bind(null, k.id)} klaar="Staat morgen weer klaar">Morgen</Doe>}
                  </span>
                </li>
              ) : (
                <li className="leeg">Geen volgende stap. Zet er een klaar, dan vergeet je deze klant niet.</li>
              )}
            </ul>
          </Deel>

          <NietVergeten k={k} partners={samen.map((s) => s.naam)} />

          <Deel titel="Alles op een rij" rechts={<Chips label="Wat je ziet" keuzes={Object.keys(FILTERS)} nu={filter} href={(f) => (f === "Alles" ? pad : `${pad}?toon=${f}`)} />}>
            <div className="rij" style={{ marginTop: 10 }}>
              <Venster knop="Gesprek opschrijven" titel={`Gesprek met ${k.naam}`} actie={gesprek.bind(null, k.id)}>
                <label className="heel">Wat is er besproken?<textarea name="tekst" required maxLength={1000} /></label>
                <label className="heel">Volgende stap, als die er is<input name="volgende" maxLength={300} /></label>
                <label className="heel">Wanneer<input name="opvolgen" type="date" defaultValue={plusDagen(nu, 1)} /></label>
              </Venster>
              <Venster knop="Notitie" titel="Notitie" actie={nieuweNotitie.bind(null, k.id)}>
                <label className="heel">Wat wil je onthouden?<textarea name="tekst" required maxLength={1000} /></label>
              </Venster>
            </div>
            <ul className="lijst log" style={{ marginTop: 14 }}>
              {(alles ? lijn : lijn.slice(0, EERST)).map((r) => (
                <li key={r.id}>
                  <span className="dim klein">{hoofd(kort(r.datum, nu))}</span>
                  <p><span className="dim">{r.wie}: </span>{zonderMoodboardlink(r.tekst)}</p>
                  <b>{r.rechts}</b>
                </li>
              ))}
              {!lijn.length && <li className="leeg" style={{ display: "block" }}>Hier staat nog niets.</li>}
            </ul>
            {!alles && lijn.length > EERST && <Link href={`${pad}?toon=${filter}&alles=1`} scroll={false} className="link">Toon alle {lijn.length}</Link>}
          </Deel>
        </div>

        <aside>
          <Deel titel="Project" rechts={<Link href={`/dashboard/projecten/${k.id}`} className="link">Open project</Link>}>
            <Feiten lijst={[["Werk", k.wat], ["Fase", k.fase + (k.fase === "Verloren" && k.verlorenReden ? `, ${k.verlorenReden.toLowerCase()}` : "")], ["Waarde", waarde ? euro(waarde) : ""], ["Betaald", g.betaald > 0 && euro(g.betaald)], ["Nog open", g.open > 0 && <span className="rood">{euro(g.open)}</span>]]} />
          </Deel>
          <Deel titel="Dossier" rechts={<DossierAanpassen k={k} nu={nu} className="link" />}>
            <Feiten lijst={[["Dienst", dienstVan(k)], ["Seizoen", seizoenVan(k)], ["Afstand", km !== undefined && `${km} km`], ["Doorlichting", k.dossier.doorlichting > 0 && `${euro(k.dossier.doorlichting / 100)}, ${k.dossier.verreken ? "te verrekenen" : "verrekend"}`], ["Beeld", k.dossier.beeld]]} />
            {letOp(k, nu).map((x) => <p key={x} className="rood klein" style={{ marginTop: 6 }}>{x}</p>)}
          </Deel>
          <Deel titel="Ontwerpen" rechts={<Link href={oud("ontwerpen")} className="link">{ontwerpen.length ? "Alle ontwerpen" : "Ontwerp erbij"}</Link>}>
            {ontwerpen.length ? <ul className="media klein3">{ontwerpen.slice(0, 3).map((o) => <li key={o.id}><OntwerpBeeld o={o} /></li>)}</ul> : <p className="leeg">Nog geen ontwerp.</p>}
          </Deel>
          <Deel titel="Offertes en facturen" rechts={<Link href={oud("stukken")} className="link">Beheren</Link>}>
            <Stukkenlijst k={k} nu={nu} />
          </Deel>
          <Deel titel="Gegevens" rechts={<Link href={oud("gegevens")} className="link">Wijzig</Link>}>
            <Feiten
              lijst={[
                ["Telefoon", k.telefoon],
                ["E-mail", k.email],
                ["Contact", !k.telefoon && !k.email && k.contact],
                ["Adres", waar && <a href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(waar)}`} target="_blank" rel="noreferrer">{waar}</a>],
                ["Bedrijf", k.bedrijf],
                ["Soort", k.soort],
                ["Binnen via", k.bron],
                ["Tags", k.tags.join(", ")],
              ]}
            />
            {k.notities && <p style={{ marginTop: 14, whiteSpace: "pre-line" }}>{k.notities}</p>}
          </Deel>
          <Deel titel="Rekenen en opmeten">
            <ul className="lijst">
              <li><Link href={oud("tuinen")} className="kort"><span>Tuinen en opname</span><span className="dim">{k.tuinen.length || "Nog geen"}</span></Link></li>
              <li><Link href={oud("calculaties")} className="kort"><span>Calculaties</span><span className="dim">{k.calculaties.length || "Nog geen"}</span></Link></li>
              <li><Link href={oud("uren")} className="kort"><span>Uren en kosten</span><span /></Link></li>
            </ul>
          </Deel>
        </aside>
      </div>
    </main>
  )
}
