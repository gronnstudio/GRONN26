import type { Metadata } from "next"
import Link from "next/link"
import { STAPPEN } from "@/lib/crm/klant"
import { Kop, Tabel } from "@/components/crm/schil/delen"
import { leesInkoop } from "@/lib/beheer/inkoop"
import { geld, hoortBij, leesKlanten } from "@/lib/beheer/klanten"
import { leesUren } from "@/lib/beheer/uren"
import { inkoopVan } from "@/lib/crm/inkoop"
import { waardeVan } from "@/lib/crm/overzicht"
import { euro } from "@/lib/format"

// Elke klant heeft één project: het werk en de fase staan al op de klantkaart. Het bord is sinds
// 30 dec 2026 een eigen blad: /dashboard/pipeline.
export const metadata: Metadata = { title: "Projecten" }
export const dynamic = "force-dynamic"

export default async function Projecten() {
  const [klanten, uren, inkoop] = await Promise.all([leesKlanten(), leesUren(), leesInkoop()])
  const bezig = klanten.filter((k) => k.fase !== "Verloren").sort((a, b) => a.naam.localeCompare(b.naam, "nl"))
  return (
    <main className="nc">
      <Kop titel="Projecten" sub="Uren, inkoop en geld per klus.">
        <Link href="/dashboard/pipeline" className="knop">Naar de pipeline</Link>
      </Kop>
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
    </main>
  )
}
