import type { Metadata } from "next"
import Link from "next/link"
import { KleurKeuze } from "@/components/beheer/kleur"
import { Deel, Kop } from "@/components/crm/schil/delen"

export const metadata: Metadata = { title: "Instellingen" }

export default function Instellingen() {
  return (
    <main className="nc">
      <Kop titel="Instellingen" />
      <div style={{ maxWidth: 560 }}>
        <div style={{ marginTop: 26 }}>
          <Deel titel="Licht of donker"><div style={{ marginTop: 12, maxWidth: 320 }}><KleurKeuze /></div></Deel>
        </div>
        <div className="rij" style={{ marginTop: 40 }}>
          <Link href="/" className="knop">Naar de website</Link>
          <a href="/api/uitloggen" className="knop">Uitloggen</a>
        </div>
      </div>
    </main>
  )
}
