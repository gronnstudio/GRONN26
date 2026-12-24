import type { Metadata } from "next"
import { Agenda, Deel, Kop } from "@/components/crm/schil/delen"
import { DossierLade } from "@/components/crm/schil/dossier"
import { KlantTabel } from "@/components/crm/schil/klanttabel"
import { leesKlanten } from "@/lib/beheer/klanten"
import { isOnderhoud, onderhoudsbeurten } from "@/lib/crm/agenda"
import { klantrij } from "@/lib/crm/dossier"
import { plusDagen, vandaagNL } from "@/lib/crm/overzicht"

// De vaste onderhoudsklanten (tag onderhoud) en hun beurten in maart en oktober.
export const metadata: Metadata = { title: "Onderhoud" }
export const dynamic = "force-dynamic"

export default async function Onderhoud({ searchParams }: { searchParams: Promise<{ dossier?: string }> }) {
  const [{ dossier }, klanten] = await Promise.all([searchParams, leesKlanten()])
  const nu = vandaagNL()
  const lijst = klanten.filter(isOnderhoud)
  return (
    <main className="nc">
      <Kop titel="Onderhoud" sub={lijst.length ? `${lijst.length} ${lijst.length === 1 ? "vaste klant" : "vaste klanten"}, twee beurten per jaar` : "Nog geen vaste klanten"} />
      <div className="stapel">
        <Deel titel="Vaste klanten">
          <KlantTabel rijen={lijst.map((k) => klantrij(k, nu))} nu={nu} leeg="Hier staat nog niemand. Zet bij een klant de tag onderhoud, dan komt hij hier en in de agenda." />
        </Deel>
        {lijst.length > 0 && <Deel titel="Komende beurten"><Agenda regels={onderhoudsbeurten(klanten, nu, plusDagen(nu, 365))} nu={nu} leeg="Geen beurten gepland." /></Deel>}
      </div>
      <DossierLade id={dossier} klanten={klanten} nu={nu} />
    </main>
  )
}
