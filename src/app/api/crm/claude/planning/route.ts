import { revalidatePath } from "next/cache"
import { inTePlannen, zetGepland } from "@/lib/beheer/studio"
import { claudeMag } from "@/lib/crm/claude-sleutel"

// Claude haalt hier op wat Nick in de Studio op Inplannen zette, zet het in Metricool en meldt
// terug hoe het ging. Alleen met CRM_CLAUDE_TOKEN; er staat niets van klanten in.

export const dynamic = "force-dynamic"
const nee = () => Response.json({ fout: "Geen toegang" }, { status: 401 })

export async function GET(req: Request) {
  if (!claudeMag(req)) return nee()
  return Response.json(await inTePlannen(new URL(req.url).origin))
}

export async function POST(req: Request) {
  if (!claudeMag(req)) return nee()
  const b = (await req.json().catch(() => null)) as { id?: unknown; om?: unknown; stand?: unknown; melding?: unknown; link?: unknown } | null
  if (typeof b?.id !== "string" || typeof b.om !== "string" || (b.stand !== "klaar" && b.stand !== "fout")) return Response.json({ fout: "Geef id, om en stand (klaar of fout)" }, { status: 400 })
  const link = typeof b.link === "string" && /^https:\/\/([a-z0-9-]+\.)*metricool\.com\//.test(b.link) ? b.link.slice(0, 500) : undefined
  const gelukt = await zetGepland(b.id, b.om, b.stand, typeof b.melding === "string" ? b.melding.trim().slice(0, 300) : "", link)
  if (!gelukt) return Response.json({ fout: "Deze post wacht niet (meer) op dit moment" }, { status: 409 })
  revalidatePath("/dashboard", "layout")
  return Response.json({ gelukt: true })
}
