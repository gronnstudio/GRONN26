import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { Opening } from "@/components/wereld/opening"
import { opslagAan } from "@/lib/beheer/stand"
import { rol } from "@/lib/crm/toegang"
import { mollieAan } from "@/lib/mollie"
import { BonFormulier } from "../formulier"

export const metadata: Metadata = { title: "Proefbetaling", robots: { index: false, follow: false } }

// Betalen uitproberen met een echte betaling van € 1 (Nick, 28 dec 2026). Alleen voor de eigenaar; acties.ts
// controleert dat nog eens, want een server action is ook zonder deze pagina aan te roepen.
export default async function Proef() {
  if ((await rol()) !== "eigenaar") redirect("/api/inloggen?terug=/tuinen/cadeaubon/proef")
  return (
    <>
      <Opening
        label="Shop · proef"
        titel="Proefbetaling"
        zin="Een echte cadeaubon van € 1, om te zien of betalen werkt. Alleen jij kunt deze pagina openen."
      />
      <div className="wrap mt-[clamp(48px,6vw,96px)]">
        <BonFormulier online={mollieAan() && opslagAan()} proef />
      </div>
    </>
  )
}
