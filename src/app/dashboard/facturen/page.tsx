import type { Metadata } from "next"
import { Documenten } from "@/components/crm/schil/documenten"

export const metadata: Metadata = { title: "Facturen" }
export const dynamic = "force-dynamic"

export default async function Facturen({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; jaar?: string }> }) {
  return <Documenten soort="Factuur" filter={await searchParams} />
}
