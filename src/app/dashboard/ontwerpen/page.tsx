import type { Metadata } from "next"
import { Chips, Kop } from "@/components/crm/schil/delen"
import { OntwerpErbij, Ontwerplijst } from "@/components/crm/schil/ontwerpen"
import { leesKlanten } from "@/lib/beheer/klanten"
import { ontwerpenVan } from "@/lib/crm/ontwerpen"

// Alle tekeningen, PDF's en moodboards van alle klanten bij elkaar. Bij de klant zelf staan dezelfde.
export const metadata: Metadata = { title: "Ontwerpen" }
export const dynamic = "force-dynamic"

const SOORTEN = { Alles: "", Ontwerpen: "Ontwerp", Moodboards: "Moodboard" } as const

export default async function Ontwerpen({ searchParams }: { searchParams: Promise<{ soort?: string; nieuw?: string }> }) {
  const [{ soort, nieuw }, klanten] = await Promise.all([searchParams, leesKlanten()])
  const nu = (Object.keys(SOORTEN) as (keyof typeof SOORTEN)[]).find((s) => s === soort) ?? "Alles"
  const alle = ontwerpenVan(klanten)
  const keuzes = klanten.map((k) => ({ id: k.id, naam: k.naam })).sort((a, b) => a.naam.localeCompare(b.naam, "nl"))
  const n = new Set(alle.map((o) => o.klant.id)).size

  return (
    <main className="nc">
      <Kop titel="Ontwerpen" sub={alle.length ? `${alle.length} ${alle.length === 1 ? "stuk" : "stuks"} bij ${n} ${n === 1 ? "klant" : "klanten"}` : undefined}>
        <OntwerpErbij key={nieuw} klanten={keuzes} begin={!!nieuw} />
      </Kop>
      {alle.length > 0 && <div style={{ marginTop: 22 }}><Chips label="Soort" keuzes={Object.keys(SOORTEN)} nu={nu} href={(s) => `/dashboard/ontwerpen${s === "Alles" ? "" : `?soort=${s}`}`} /></div>}
      <Ontwerplijst metKlant rijen={alle.filter((o) => !SOORTEN[nu] || o.soort === SOORTEN[nu])} klanten={keuzes} leeg={alle.length ? "Hier staat nog niets." : "Nog geen ontwerpen. Zet er een tekening, een PDF of een link bij en kies de klant."} />
    </main>
  )
}
