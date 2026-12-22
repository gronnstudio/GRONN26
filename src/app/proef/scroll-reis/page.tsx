import type { Metadata } from "next"
import localFont from "next/font/local"
import { ScrollReis } from "@/components/scroll-reis/scroll-reis"

// Proefpagina (Nick, 22 dec 2026): zijn opzet "scroll-website voor gronn.studio", naast de
// 3D-voorpagina om te vergelijken. Eigen kleuren en letters, dus los van het menu en de voet van
// de site (data-links). Niet in de sitemap en niet in zoekmachines zolang het een proef is.
export const metadata: Metadata = {
  title: "Vijveraanleg en tuinontwerp in Stein en omgeving",
  description: "Loop mee van een kale, verwaarloosde tuin naar een levende vijvertuin. GRØNN ontwerpt, legt aan en onderhoudt vijvers en tuinen in Stein en omgeving.",
  robots: { index: false, follow: false },
}

const fraunces = localFont({
  src: [
    { path: "../../../fonts/fraunces-latin-wght-normal.woff2", weight: "100 900", style: "normal" },
    { path: "../../../fonts/fraunces-latin-wght-italic.woff2", weight: "100 900", style: "italic" },
  ],
  variable: "--sr-serif",
})
const inter = localFont({ src: "../../../fonts/inter-latin-wght-normal.woff2", weight: "100 900", variable: "--sr-sans" })

export default function Pagina() {
  return (
    <div data-links className={`${fraunces.variable} ${inter.variable}`}>
      <ScrollReis />
    </div>
  )
}
