import type { Metadata } from "next"
import { Kop } from "@/components/crm/schil/delen"
import { Klantontwerpen, OntwerpErbij } from "@/components/crm/schil/ontwerpen"
import { leesKlanten } from "@/lib/beheer/klanten"
import { ontwerpenVan } from "@/lib/crm/ontwerpen"

// Van elke klant het nieuwste ontwerp. Oudere versies en moodboards staan bij de klant zelf (Nick, 30 dec 2026).
export const metadata: Metadata = { title: "Ontwerpen" }
export const dynamic = "force-dynamic"

export default async function Ontwerpen({ searchParams }: { searchParams: Promise<{ nieuw?: string }> }) {
  const [{ nieuw }, klanten] = await Promise.all([searchParams, leesKlanten()])
  const keuzes = klanten.map((k) => ({ id: k.id, naam: k.naam })).sort((a, b) => a.naam.localeCompare(b.naam, "nl"))
  return (
    <main className="nc">
      <Kop titel="Ontwerpen" sub="Van elke klant het nieuwste">
        <OntwerpErbij key={nieuw} klanten={keuzes} begin={!!nieuw} />
      </Kop>
      <Klantontwerpen rijen={ontwerpenVan(klanten)} />
    </main>
  )
}
