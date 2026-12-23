import type { Metadata } from "next"
import Link from "next/link"
import { Kop, Tabel, hoofd, kort } from "@/components/crm/schil/delen"
import { leesKlanten } from "@/lib/beheer/klanten"
import { reken } from "@/lib/crm/calculatie"
import { vandaagNL } from "@/lib/crm/overzicht"
import { euro } from "@/lib/format"

export const metadata: Metadata = { title: "Calculaties" }
export const dynamic = "force-dynamic"

export default async function Calculaties() {
  const nu = vandaagNL()
  const rijen = (await leesKlanten())
    .flatMap((k) => k.calculaties.map((c) => ({ k, c, v: c.versies.at(-1) })))
    .sort((a, b) => (b.v?.datum ?? b.c.aangemaakt).localeCompare(a.v?.datum ?? a.c.aangemaakt))
  return (
    <main className="nc">
      <Kop titel="Calculaties" sub="Alles wat je hebt uitgerekend, de laatste bovenaan">
        <Link href="/dashboard/prijs" className="knop vol">Calculatie maken</Link>
      </Kop>
      <Tabel
        kop={["Calculatie", "Klant", "Bewaard", "Je houdt over", "Marge", "Met btw"]}
        rechts={[3, 4, 5]}
        leeg="Nog geen calculatie. Begin met Calculatie maken, of vanuit de opname van een tuin."
        rijen={rijen.map(({ k, c, v }) => {
          const tuin = k.tuinen.find((t) => t.id === c.tuinId)?.naam
          return {
            id: `${k.id}-${c.id}`,
            cellen: [
              <Link key="c" href={`/dashboard/klanten/${k.id}/calculatie/${c.id}`}>{c.titel}{tuin && <small>{tuin}</small>}</Link>,
              <Link key="k" href={`/dashboard/klanten/${k.id}`}>{k.naam}</Link>,
              v ? <span key="d" className="dag">{hoofd(kort(v.datum, nu))}</span> : null,
              v ? <span key="w" className={v.winst < 0 ? "rood" : undefined}>{euro(v.winst / 100)}</span> : null,
              v ? `${(reken(v).marge / 100).toLocaleString("nl-NL", { maximumFractionDigits: 1 })}%` : null,
              v ? euro(v.totaal / 100) : null,
            ],
          }
        })}
      />
      <p className="dim klein" style={{ marginTop: 14 }}>Wat je overhoudt is de prijs zonder btw min de inkoop. Je eigen uren zitten er dus in.</p>
    </main>
  )
}
