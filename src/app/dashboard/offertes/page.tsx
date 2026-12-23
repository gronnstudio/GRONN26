import type { Metadata } from "next"
import { Documenten } from "@/components/crm/schil/documenten"

export const metadata: Metadata = { title: "Offertes" }
export const dynamic = "force-dynamic"

export default async function Offertes({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; jaar?: string }> }) {
  return <Documenten soort="Offerte" filter={await searchParams} />
}
