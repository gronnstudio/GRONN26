import type { Metadata } from "next"
import Link from "next/link"
import { Concept } from "@/components/crm/schil/concept"
import { Chips, Deel, Kop, hoofd, kort } from "@/components/crm/schil/delen"
import { leesInkoop } from "@/lib/beheer/inkoop"
import { leesKlanten } from "@/lib/beheer/klanten"
import { leesStand } from "@/lib/beheer/stand"
import { leesTeksten } from "@/lib/beheer/teksten"
import { leesUren } from "@/lib/beheer/uren"
import { vandaagNL } from "@/lib/crm/overzicht"
import { conceptenVan, dagtaken, klantlijn } from "@/lib/crm/werkdag"

// Berichten die op goedkeuring wachten, en alles wat er bij klanten gebeurde op één tijdlijn.
export const metadata: Metadata = { title: "Drafts en log" }
export const dynamic = "force-dynamic"

const FILTERS = { Alles: "", Gesprekken: "Gesprek", Geld: "Geld", Uren: "Uren" } as const
const EERST = 40

export default async function Log({ searchParams }: { searchParams: Promise<{ toon?: string; alles?: string }> }) {
  const [{ toon, alles }, klanten, stand, teksten, uren, inkoop] = await Promise.all([searchParams, leesKlanten(), leesStand(), leesTeksten(), leesUren(), leesInkoop()])
  const nu = vandaagNL()
  const filter = (Object.keys(FILTERS) as (keyof typeof FILTERS)[]).find((f) => f === toon) ?? "Alles"
  const concepten = conceptenVan(klanten, dagtaken(klanten, stand, nu, teksten.review))
  const lijn = klanten
    .flatMap((k) => klantlijn(k, uren, inkoop).map((r) => ({ ...r, k })))
    .filter((r) => !FILTERS[filter] || r.soort === FILTERS[filter])
    .sort((a, b) => b.datum.localeCompare(a.datum))
  return (
    <main className="nc">
      <Kop titel="Drafts en log" sub={concepten.length ? `${concepten.length} ${concepten.length === 1 ? "bericht wacht" : "berichten wachten"} op je goedkeuring` : "Er ligt geen bericht klaar"} />
      <div className="twee gelijk">
        <Deel titel="Concepten ter goedkeuring">
          <p className="dim klein">Er gaat niets vanzelf weg. Een eigen bericht schrijf je in het dossier van een klant.</p>
          <ul className="lijst concepten">
            {concepten.map((c) => <Concept key={c.id + c.tekst} c={c} />)}
            {!concepten.length && <li className="leeg">Er ligt geen bericht klaar.</li>}
          </ul>
        </Deel>
        <Deel titel="Wat er gebeurde">
          <Chips label="Wat je ziet" keuzes={Object.keys(FILTERS)} nu={filter} href={(f) => (f === "Alles" ? "/dashboard/log" : `/dashboard/log?toon=${f}`)} />
          <ul className="lijst log">
            {(alles ? lijn : lijn.slice(0, EERST)).map((r) => (
              <li key={`${r.k.id}-${r.id}`}>
                <span className="dim klein">{hoofd(kort(r.datum, nu))}</span>
                <p><Link href={`/dashboard/klanten/${r.k.id}`}><b>{r.k.naam}</b></Link><br /><span className="dim">{r.wie}: </span>{r.tekst}</p>
                <b>{r.rechts}</b>
              </li>
            ))}
            {!lijn.length && <li className="leeg" style={{ display: "block" }}>Hier staat nog niets.</li>}
          </ul>
          {!alles && lijn.length > EERST && <Link href={`/dashboard/log?toon=${filter}&alles=1`} scroll={false} className="link">Toon alle {lijn.length}</Link>}
        </Deel>
      </div>
    </main>
  )
}
