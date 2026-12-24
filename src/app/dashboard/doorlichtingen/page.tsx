import type { Metadata } from "next"
import { Deel, Kop } from "@/components/crm/schil/delen"
import { DossierLade } from "@/components/crm/schil/dossier"
import { KlantTabel } from "@/components/crm/schil/klanttabel"
import { leesKlanten } from "@/lib/beheer/klanten"
import { DOORLICHTING_PRIJS, VERREKEN_VANAF, isDoorlichting, klantrij, teVerrekenen } from "@/lib/crm/dossier"
import { vandaagNL } from "@/lib/crm/overzicht"
import { euro } from "@/lib/format"

// Wie nu een bezoek of opname heeft, en wie een betaalde doorlichting heeft die nog van de offerte af moet.
export const metadata: Metadata = { title: "Doorlichtingen" }
export const dynamic = "force-dynamic"

export default async function Doorlichtingen({ searchParams }: { searchParams: Promise<{ dossier?: string }> }) {
  const [{ dossier }, klanten] = await Promise.all([searchParams, leesKlanten()])
  const nu = vandaagNL()
  const lijst = klanten.filter(isDoorlichting)
  const som = lijst.reduce((t, k) => t + teVerrekenen(k), 0)
  return (
    <main className="nc">
      <Kop titel="Doorlichtingen" sub={som ? `${euro(som)} gaat nog van offertes af` : "Er is niets te verrekenen"} />
      <div className="stapel">
        <Deel titel="Lopend en te verrekenen">
          <p className="dim klein">Een doorlichting kost {euro(DOORLICHTING_PRIJS / 100)} en gaat van de offerte af bij een opdracht boven {euro(VERREKEN_VANAF)}. Zet in het dossier dat hij betaald is.</p>
          <KlantTabel rijen={lijst.map((k) => klantrij(k, nu))} nu={nu} leeg="Hier staat nog niemand. Zet een klant op de fase Opname, dan komt hij hier." />
        </Deel>
      </div>
      <DossierLade id={dossier} klanten={klanten} nu={nu} />
    </main>
  )
}
