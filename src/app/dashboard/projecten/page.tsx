import type { Metadata } from "next"
import Link from "next/link"
import { STAPPEN } from "@/lib/crm/klant"
import { Bord } from "@/components/crm/schil/bord"
import { Chips, Kop, Tabel } from "@/components/crm/schil/delen"
import { Dubbelen } from "@/components/crm/schil/dubbel"
import { leesInkoop } from "@/lib/beheer/inkoop"
import { geld, hoortBij, leesKlanten } from "@/lib/beheer/klanten"
import { leesUren } from "@/lib/beheer/uren"
import { inkoopVan } from "@/lib/crm/inkoop"
import { waardeVan } from "@/lib/crm/overzicht"
import { euro } from "@/lib/format"

// Elke klant heeft één project: het werk en de fase staan al op de klantkaart.
export const metadata: Metadata = { title: "Projecten" }
export const dynamic = "force-dynamic"

export default async function Projecten({ searchParams }: { searchParams: Promise<{ toon?: string }> }) {
  const [{ toon }, klanten, uren, inkoop] = await Promise.all([searchParams, leesKlanten(), leesUren(), leesInkoop()])
  const lijst = toon === "Lijst"
  const bezig = klanten.filter((k) => k.fase !== "Verloren").sort((a, b) => a.naam.localeCompare(b.naam, "nl"))
  return (
    <main className="nc">
      <Kop titel="Projecten" sub={lijst ? "Van aanvraag tot opgeleverd." : "Sleep een kaart naar de volgende fase, of open hem."}>
        <Chips label="Weergave" keuzes={["Bord", "Lijst"]} nu={lijst ? "Lijst" : "Bord"} href={(k) => (k === "Bord" ? "/dashboard/projecten" : "/dashboard/projecten?toon=Lijst")} />
      </Kop>
      <Dubbelen klanten={klanten} inkoop={inkoop} />
      {lijst ? (
        <Tabel
          kop={["Klant", "Fase", "Uren", "Inkoop", "Gefactureerd", "Waarde"]}
          rechts={[2, 3, 4, 5]}
          leeg="Nog geen projecten."
          rijen={[...bezig].sort((a, b) => STAPPEN.indexOf(a.fase) - STAPPEN.indexOf(b.fase)).map((k) => {
            const u = uren.filter((r) => hoortBij(k, r.klant)).reduce((t, r) => t + r.uren, 0)
            const i = inkoopVan(inkoop, k.id) / 100
            const g = geld(k).gefactureerd
            const w = waardeVan(k)
            return {
              id: k.id,
              cellen: [<Link key="n" href={`/dashboard/projecten/${k.id}`}>{k.naam}{k.wat && <small>{k.wat}</small>}</Link>, k.fase, u ? `${u.toLocaleString("nl-NL")} uur` : null, i ? euro(i) : null, g ? euro(g) : null, w ? euro(w) : null],
            }
          })}
        />
      ) : (
        <Bord fasen={[...STAPPEN]} kaarten={bezig.map((k) => ({ id: k.id, naam: k.naam, wat: k.wat, waarde: waardeVan(k) ?? 0, fase: k.fase }))} />
      )}
    </main>
  )
}
