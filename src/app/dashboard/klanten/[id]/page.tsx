import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { KLANTDELEN } from "@/components/crm/schil/klantdelen"
import { leesKlanten } from "@/lib/beheer/klanten"
import { Calculaties, Gegevens, Ontwerpen, Stukken, Tuinen, Uren } from "./delen"
import Overzicht from "./overzicht"

// De klantpagina. Zonder ?tab= het overzicht; elk onderdeel heeft een eigen pagina in delen.tsx.
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params
  return { title: (await leesKlanten()).find((k) => k.id === id)?.naam ?? "Klant" }
}
export const dynamic = "force-dynamic"

const DELEN = { ontwerpen: Ontwerpen, stukken: Stukken, calculaties: Calculaties, tuinen: Tuinen, uren: Uren, gegevens: Gegevens }

export default async function Klantpagina({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string; toon?: string; alles?: string; bestond?: string }> }) {
  const [{ id }, { tab }] = await Promise.all([params, searchParams])
  const deel = KLANTDELEN.find((d) => d.id === tab)?.id
  if (!deel) return <Overzicht params={params} searchParams={searchParams} />
  const klanten = await leesKlanten()
  const k = klanten.find((x) => x.id === id)
  if (!k) notFound()
  const Deel = DELEN[deel]
  return (
    <main className="nc">
      <Deel k={k} klanten={klanten} />
    </main>
  )
}
