import type { Metadata } from "next"
import { LETTERS } from "@/components/scroll-reis/letters"
import { ScrollReis } from "@/components/scroll-reis/scroll-reis"

// Proefpagina (Nick, 22 dec 2026): zijn opzet "scroll-website voor gronn.studio", naast de
// 3D-voorpagina om te vergelijken. Eigen kleuren en letters, dus los van het menu en de voet van
// de site (data-links). Niet in de sitemap en niet in zoekmachines zolang het een proef is.
export const metadata: Metadata = {
  title: "Vijveraanleg en tuinontwerp in Stein en omgeving",
  description: "Loop mee van een kale, verwaarloosde tuin naar een levende vijvertuin. GRØNN ontwerpt, legt aan en onderhoudt vijvers en tuinen in Stein en omgeving.",
  robots: { index: false, follow: false },
}

export default function Pagina() {
  return (
    <div data-links className={LETTERS}>
      <ScrollReis />
    </div>
  )
}
