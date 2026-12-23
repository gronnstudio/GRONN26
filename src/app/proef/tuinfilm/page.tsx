import type { Metadata } from "next"
import { TuinFilm } from "@/components/tuinfilm/tuinfilm"

// Proef (Nick, 23 dec 2026): een nieuw ontwerp waarin één film van één tuin achter de hele pagina
// loopt en het scrollen de camera stuurt. Geen index zolang het een proef is.
export const metadata: Metadata = {
  title: "Natuurlijke tuinen en vijvers in Stein en omgeving",
  description: "GRØNN ontwerpt, maakt en onderhoudt natuurlijke tuinen en vijvers in Stein en omgeving, met een vaste prijs vooraf.",
  robots: { index: false, follow: false },
}

export default function Pagina() {
  return <div data-links><TuinFilm /></div>
}
