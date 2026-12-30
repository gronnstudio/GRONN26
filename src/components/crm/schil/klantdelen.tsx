import Link from "next/link"
import { contactKnoppen } from "@/lib/crm/overzicht"
import type { Klant } from "@/lib/crm/klant"
import { Kop } from "./delen"

/** De onderdelen van een klant die een eigen pagina hebben; het overzicht is de voorkant. */
export const KLANTDELEN = [
  { id: "ontwerpen", naam: "Ontwerpen" },
  { id: "stukken", naam: "Offertes en facturen" },
  { id: "calculaties", naam: "Calculaties" },
  { id: "tuinen", naam: "Tuinen" },
  { id: "uren", naam: "Uren en kosten" },
  { id: "gegevens", naam: "Gegevens" },
] as const
export type Klantdeel = (typeof KLANTDELEN)[number]["id"]

/** Bovenkant van zo'n pagina: terug naar de klant, wat je hier doet, en de knoppen die daarbij horen. */
export function KlantKop({ k, deel, children }: { k: Klant; deel: Klantdeel; children?: React.ReactNode }) {
  const pad = `/dashboard/klanten/${k.id}`
  return (
    <>
      <Kop titel={KLANTDELEN.find((d) => d.id === deel)!.naam} sub={<><Link href={pad} className="link">{k.naam}</Link>{k.wat && `, ${k.wat}`}</>}>
        {children}
      </Kop>
      <nav aria-label={`Onderdelen van ${k.naam}`} className="chips" style={{ marginTop: 14 }}>
        <Link href={pad}>Overzicht</Link>
        {KLANTDELEN.map((d) => (
          <Link key={d.id} href={`${pad}?tab=${d.id}`} aria-current={d.id === deel ? "page" : undefined}>{d.naam}</Link>
        ))}
      </nav>
    </>
  )
}

export function ContactKnoppen({ k }: { k: Klant }) {
  return contactKnoppen(k).map((c, i) => (
    <a key={c.label} href={c.href} className={i ? "knop" : "knop vol"} {...(c.href.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})}>{c.label}</a>
  ))
}
