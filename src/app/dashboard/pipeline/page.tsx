import type { Metadata } from "next"
import Link from "next/link"
import { Bord } from "@/components/crm/schil/bord"
import { Deel, Kop, kort } from "@/components/crm/schil/delen"
import { Dubbelen } from "@/components/crm/schil/dubbel"
import { leesInkoop } from "@/lib/beheer/inkoop"
import { leesKlanten } from "@/lib/beheer/klanten"
import { leesStand } from "@/lib/beheer/stand"
import { geldOverzicht, vandaagNL } from "@/lib/crm/overzicht"
import { kolomVan, perBron, pijpcijfers, pijpkaarten } from "@/lib/crm/pijplijn"

// Alles van het eerste bericht tot betaald, nazorg en onderhoud op één blad (Nick, 30 dec 2026).
export const metadata: Metadata = { title: "Pipeline" }
export const dynamic = "force-dynamic"

const euro = (n: number) => `€\u00a0${Math.round(n).toLocaleString("nl-NL")}`

export default async function Pipeline() {
  const [klanten, stand, inkoop] = await Promise.all([leesKlanten(), leesStand(), leesInkoop()])
  const nu = vandaagNL()
  const nieuw = stand.aanvragen.filter((a) => !a.klaar).sort((a, b) => a.datum.localeCompare(b.datum))
  const c = pijpcijfers(klanten)
  const geld = geldOverzicht(klanten, nu)
  const klaar = klanten.filter((k) => k.fase === "Opgeleverd" && !kolomVan(k)).length
  const bronnen = perBron(klanten)
  const cijfers: [string, string, string, string][] = [
    ["Kan een ja worden", euro(c.onderweg), "Kennismaken tot en met offerte", "/dashboard/offertes"],
    ["Afgesproken werk", euro(c.afgesproken), "Akkoord tot en met uitvoering", "/dashboard/projecten"],
    ["Nog te ontvangen", euro(geld.teOntvangenSom), geld.teLaat.length ? `${euro(geld.teLaatSom)} is te laat` : "Niets te laat", "/dashboard/geld"],
    ["Zegt ja", c.beslist ? `${c.ja} van ${c.beslist}` : "Nog niemand", "Van iedereen die besliste", "/dashboard/klanten"],
  ]
  return (
    <main className="nc">
      <Kop titel="Pipeline" sub="Van het eerste bericht tot betaald en onderhoud. Sleep een kaart naar de volgende stap. Op je telefoon houd je hem even vast." />
      <ul className="kpi">
        {cijfers.map(([naam, getal, uitleg, href]) => (
          <li key={naam}><Link href={href}><b>{naam}</b><span className="cijfer">{getal}</span><span className="dim klein">{uitleg}</span></Link></li>
        ))}
      </ul>
      <Dubbelen klanten={klanten} inkoop={inkoop} />
      <Bord
        nieuw={nieuw.map((a) => ({ id: a.id, moodboard: a.moodboard ? `/api/moodboard?id=${a.moodboard}` : undefined, naam: a.naam, wat: a.wat.split("\n")[0].slice(0, 90) || "Geen bericht erbij", wanneer: `Binnen: ${kort(vandaagNL(new Date(a.datum)), nu)}` }))}
        kaarten={pijpkaarten(klanten).map((k) => ({ ...k, wanneer: k.dag ? kort(k.dag, nu) : "", laat: !!k.dag && k.dag < nu }))}
      />
      {klaar > 0 && <p className="dim" style={{ marginTop: 22 }}><Link href="/dashboard/projecten" className="link">{klaar} {klaar === 1 ? "klant is" : "klanten zijn"} helemaal klaar</Link>: betaald, en niets meer te doen.</p>}
      {bronnen.length > 0 && (
        <div className="stapel">
          <Deel titel="Waar klanten vandaan komen">
            <p className="dim klein">Hoeveel er ja zeiden, van iedereen die binnenkwam.</p>
            <ul className="balken">
              {bronnen.map((b) => (
                <li key={b.bron}><span>{b.bron}</span><i><i style={{ width: `${(b.n / bronnen[0].n) * 100}%` }} /></i><b>{b.ja} van {b.n}</b></li>
              ))}
            </ul>
          </Deel>
        </div>
      )}
    </main>
  )
}
