import { revalidatePath } from "next/cache"
import { wijzigSamenwerkingen } from "@/lib/beheer/samenwerkingen"
import { claudeMag } from "@/lib/crm/claude-sleutel"
import { bijwerken, schoon } from "@/lib/crm/samenwerking"

// Claude zet hier een samenwerking neer of werkt hem bij. Alleen met CRM_CLAUDE_TOKEN.
// Vinkjes en eigen punten van Nick blijven staan; weghalen kan hier niet.

export const dynamic = "force-dynamic"

export async function POST(req: Request) {
  if (!claudeMag(req)) return Response.json({ fout: "Geen toegang" }, { status: 401 })
  const nieuw = schoon(await req.json().catch(() => null))
  if (!nieuw) return Response.json({ fout: "Geef minstens id (kleine letters) en naam" }, { status: 400 })
  const na = await wijzigSamenwerkingen((l) => (l.some((s) => s.id === nieuw.id) ? l.map((s) => (s.id === nieuw.id ? bijwerken(s, nieuw) : s)) : [...l, nieuw]))
  revalidatePath("/dashboard", "layout")
  const s = na.find((x) => x.id === nieuw.id)!
  return Response.json({ id: s.id, punten: s.punten.length, bestanden: s.bestanden.length, afspraken: s.afspraken.length })
}
