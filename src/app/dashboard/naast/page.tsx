import type { Metadata } from "next"
import { Naast } from "@/components/crm/schil/naast"

// Tot drie schermen van het dashboard naast elkaar (Nick, 30 dec 2026: "in een splitview, zoals dat in Chrome ook kan").
export const metadata: Metadata = { title: "Naast elkaar" }

export default function Pagina() {
  return <Naast />
}
