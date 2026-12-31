import { revalidatePath } from "next/cache"
import { wijzigPapierwinkel } from "@/lib/beheer/papierwinkel"
import { claudeMag } from "@/lib/crm/claude-sleutel"
import { bijwerken, schoon } from "@/lib/crm/papierwinkel"

// Claude zet hier de hele lijst documenten neer. Alleen met CRM_CLAUDE_TOKEN.
// Wat Nick er zelf bij zette blijft staan; een lege lijst wordt geweigerd.

export const dynamic = "force-dynamic"

export async function POST(req: Request) {
  if (!claudeMag(req)) return Response.json({ fout: "Geen toegang" }, { status: 401 })
  const nieuw = schoon(await req.json().catch(() => null))
  if (!nieuw.some((r) => r.stukken.length)) return Response.json({ fout: "Geef rubrieken met een naam en stukken met titel, tekst en href" }, { status: 400 })
  const na = await wijzigPapierwinkel((oud) => bijwerken(oud, nieuw))
  revalidatePath("/dashboard/papierwinkel")
  return Response.json({ rubrieken: na.length, stukken: na.flatMap((r) => r.stukken).length })
}
