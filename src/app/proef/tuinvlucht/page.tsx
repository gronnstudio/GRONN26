import type { Metadata } from "next"
import { LETTERS } from "@/components/scroll-reis/letters"
import { ScrollReis } from "@/components/scroll-reis/scroll-reis"

// Proefpagina (Nick, 23 dec 2026): dezelfde opzet als /proef/scroll-reis, maar met één doorlopende
// cameravlucht door een echt 3D-model van de tuin (Blender). Geen index zolang het een proef is.
export const metadata: Metadata = {
  title: "Vijveraanleg en tuinontwerp in Stein en omgeving",
  description: "Loop mee van een kale, verwaarloosde tuin naar een levende vijvertuin. GRØNN ontwerpt, legt aan en onderhoudt vijvers en tuinen in Stein en omgeving.",
  robots: { index: false, follow: false },
}

export default function Pagina() {
  return (
    <div data-links className={LETTERS}>
      <ScrollReis vlucht />
    </div>
  )
}
