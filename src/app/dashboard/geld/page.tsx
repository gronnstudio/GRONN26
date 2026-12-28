import type { Metadata } from "next"
import Link from "next/link"
import { Deel, Feiten, Kop, Tabel, hoofd, kort } from "@/components/crm/schil/delen"
import { Inkooplijst } from "@/components/crm/schil/inkooplijst"
import { Stand, StukActies, padVan } from "@/components/crm/schil/stukken"
import { Venster } from "@/components/crm/schil/venster"
import { leesInkoop } from "@/lib/beheer/inkoop"
import { leesKlanten } from "@/lib/beheer/klanten"
import { RECONSTRUCTIE, leesUren, weekTotaal } from "@/lib/beheer/uren"
import { documentRijen, somEuro } from "@/lib/crm/documenten"
import { metBtw, teBetalen } from "@/lib/crm/inkoop"
import { toonNummer } from "@/lib/crm/nummer"
import { geldOverzicht, jaarOverzicht, vandaagNL } from "@/lib/crm/overzicht"
import { euro } from "@/lib/format"
import { lijstBetalingen } from "@/lib/mollie"
import { koppelMollie } from "./acties"

// Geld in één oogopslag: wat je nog krijgt, wat je zelf nog moet betalen en hoe het jaar loopt.
export const metadata: Metadata = { title: "Geld" }
export const dynamic = "force-dynamic"

const STATUS: Record<string, string> = { paid: "Betaald", open: "Open", pending: "Bezig", authorized: "Goedgekeurd", canceled: "Geannuleerd", expired: "Verlopen", failed: "Mislukt" }
const uur = (n: number) => n.toLocaleString("nl-NL", { maximumFractionDigits: 1 })
const maandNaam = (m: string) => hoofd(new Date(`${m}-15T12:00Z`).toLocaleDateString("nl-NL", { month: "long" }))

export default async function Geld() {
  const [klanten, uren, mollie, inkoop] = await Promise.all([leesKlanten(), leesUren(), lijstBetalingen(), leesInkoop()])
  const nu = vandaagNL()
  const jaar = nu.slice(0, 4)
  const g = geldOverzicht(klanten, nu)
  const krijgen = documentRijen(klanten, "Factuur", nu).filter((r) => r.status !== "Betaald").sort((a, b) => a.stuk.datum.localeCompare(b.stuk.datum))
  const wachten = documentRijen(klanten, "Offerte", nu).filter((r) => r.status === "Open" && !r.stuk.archief)
  const betalen = teBetalen(inkoop)
  const dezeMaand = inkoop.filter((i) => i.datum.startsWith(nu.slice(0, 7)))
  const maanden = jaarOverzicht(klanten, [...RECONSTRUCTIE.map((r) => ({ datum: r.maandag, uren: weekTotaal(r) })), ...uren], jaar)
    .filter((m) => m.maand <= nu.slice(0, 7))
    .filter((m, i, l) => l.slice(0, i + 1).some((x) => x.gefactureerd || x.uren)) // lege maanden vóór de start weg
  const som = maanden.reduce((t, m) => ({ fact: t.fact + m.gefactureerd, binnen: t.binnen + m.ontvangen, uren: t.uren + m.uren }), { fact: 0, binnen: 0, uren: 0 })

  const gekoppeld = new Map(klanten.flatMap((k) => k.stukken.filter((x) => x.mollie).map((x) => [x.mollie!, k] as const)))
  const los = (mollie ?? []).filter((b) => b.status === "paid" && !gekoppeld.has(b.id))
  const doelen = klanten.flatMap((k) => [
    ...k.stukken.filter((x) => x.soort === "Factuur" && !x.rond).map((x) => ({ waarde: `${k.id}|${x.id}`, naam: `${k.naam}, factuur ${toonNummer(x.nummer)}, ${euro(x.bedrag)}` })),
    { waarde: `${k.id}|`, naam: `${k.naam}, zonder factuur` },
  ])

  return (
    <main className="nc">
      <Kop titel={krijgen.length ? `Je krijgt nog ${euro(somEuro(krijgen))}` : "Alles is betaald"} sub={g.teLaat.length ? <span className="rood">Daarvan is {euro(g.teLaatSom)} te laat.</span> : krijgen.length ? "Niets is te laat." : "Er staat geen factuur meer open."}>
        <a href="https://account.digiboox.app" target="_blank" rel="noreferrer" className="knop">DigiBoox</a>
        <a href="https://my.mollie.com/dashboard" target="_blank" rel="noreferrer" className="knop">Mollie</a>
      </Kop>

      <div className="twee dicht">
        <div>
          {los.length > 0 && (
            <Deel titel={los.length === 1 ? "Een betaling zonder klant" : `${los.length} betalingen zonder klant`}>
              <ul className="lijst">
                {los.map((b) => (
                  <li key={b.id} className="regel">
                    <span><b>{euro(b.bedrag)}{b.naam && ` van ${b.naam}`}</b><span className="dim">{b.omschrijving}</span></span>
                    <span className="dim klein wanneer">{hoofd(kort(b.betaald ?? b.datum, nu))}</span>
                    <Venster knop="Bij welke klant?" titel={`${euro(b.bedrag)} koppelen`} uitleg={b.omschrijving} bewaar="Koppelen" klaar="Gekoppeld" actie={koppelMollie.bind(null, b.id)}>
                      <label className="heel">Klant en factuur<select name="doel" required defaultValue=""><option value="" disabled>Kies</option>{doelen.map((d) => <option key={d.waarde} value={d.waarde}>{d.naam}</option>)}</select></label>
                    </Venster>
                  </li>
                ))}
              </ul>
            </Deel>
          )}
          <Deel titel="Nog te krijgen" rechts={<Link href="/dashboard/facturen" className="link">Alle facturen</Link>}>
            <Tabel
              kop={["Klant", "Factuur", "Stand", "Met btw", ""]}
              rechts={[3, 4]}
              leeg="Alle facturen zijn betaald."
              rijen={krijgen.map((r) => ({
                id: r.stuk.id,
                cellen: [
                  <Link key="k" href={`/dashboard/klanten/${r.klant.id}`}>{r.klant.naam}</Link>,
                  padVan(r.stuk) ? <a key="f" href={padVan(r.stuk)}>{toonNummer(r.stuk.nummer)}</a> : toonNummer(r.stuk.nummer),
                  <span key="s"><Stand s={r.stuk} nu={nu} /></span>,
                  euro(r.stuk.bedrag),
                  <StukActies key="a" klant={r.klant} s={r.stuk} nu={nu} vast={false} />,
                ],
              }))}
            />
          </Deel>
          <Deel titel="Zelf te betalen" rechts={<Link href="/dashboard/inkoop" className="link">Alle inkoop</Link>}>
            <Inkooplijst lijst={betalen} namen={new Map(klanten.map((k) => [k.id, k.naam]))} nu={nu} leeg="Je hebt niets meer te betalen." />
          </Deel>
          <Deel titel={`Hoe ${jaar} loopt`}>
            <Tabel
              kop={["Maand", "Gefactureerd", "Betaald", "Uren", "Per uur"]}
              rechts={[1, 2, 3, 4]}
              leeg="Nog geen facturen of uren dit jaar."
              rijen={[
                ...maanden.map((m) => ({
                  id: m.maand,
                  cellen: [maandNaam(m.maand), m.gefactureerd ? euro(m.gefactureerd) : null, m.gefactureerd ? <span key="b" className={m.ontvangen < m.gefactureerd ? "rood" : undefined}>{euro(m.ontvangen)}</span> : null, m.uren ? uur(m.uren) : null, m.perUur ? euro(m.perUur) : null],
                })),
                ...(maanden.length ? [{ id: "samen", cellen: ["Samen", ...[euro(Math.round(som.fact * 100) / 100), euro(Math.round(som.binnen * 100) / 100), uur(som.uren), som.uren && som.fact ? euro(Math.round(som.fact / 1.21 / som.uren)) : null].map((w, i) => <b key={i}>{w}</b>)] }] : []),
              ]}
            />
            <p className="dim klein" style={{ marginTop: 10 }}>Per uur is wat je factureerde zonder 21% btw, gedeeld door je uren. Materiaal zit er nog in.</p>
          </Deel>
        </div>
        <aside>
          <Deel titel="Deze maand">
            <Feiten
              lijst={[
                ["Gefactureerd, met btw", euro(g.dezeMaand)],
                ["Daarvan betaald", euro(g.betaaldDezeMaand)],
                ["Inkoop, zonder btw", euro(dezeMaand.reduce((t, i) => t + i.bedrag, 0) / 100)],
                ["Btw die je terugvraagt", euro(dezeMaand.reduce((t, i) => t + metBtw(i) - i.bedrag, 0) / 100)],
              ]}
            />
          </Deel>
          <Deel titel="Offertes die wachten" rechts={<Link href="/dashboard/offertes" className="link">Alle offertes</Link>}>
            {wachten.length ? (
              <ul className="lijst">
                {wachten.map((r) => (
                  <li key={r.stuk.id}><Link href={`/dashboard/klanten/${r.klant.id}?tab=stukken`} className="kort"><span>{r.klant.naam}<br /><span className="dim klein">{hoofd(kort(r.stuk.datum, nu))}</span></span><span>{euro(r.stuk.bedrag)}</span></Link></li>
                ))}
              </ul>
            ) : (
              <p className="leeg">Er wacht geen offerte op antwoord.</p>
            )}
          </Deel>
          <Deel titel="Betalingen in Mollie">
            {mollie?.length ? (
              <ul className="lijst">
                {mollie.slice(0, 10).map((b) => {
                  const k = gekoppeld.get(b.id)
                  return (
                    <li key={b.id} className="kort">
                      <span>{k ? <Link href={`/dashboard/klanten/${k.id}?tab=stukken`}>{k.naam}</Link> : b.omschrijving}<br /><span className="dim klein">{STATUS[b.status] ?? b.status}, {kort(b.betaald ?? b.datum, nu)}</span></span>
                      <span>{euro(b.bedrag)}</span>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <p className="leeg">{mollie ? "Nog geen betalingen." : "Mollie geeft nu geen antwoord."}</p>
            )}
          </Deel>
        </aside>
      </div>
    </main>
  )
}
