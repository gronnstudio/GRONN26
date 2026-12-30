import { deelMag } from "@/lib/crm/deel-link"
import { mediaAntwoord } from "@/lib/crm/media-antwoord"

// Bedoelde privélink voor Metricool: één bestand, ondertekend en tijdelijk (src/lib/crm/deel-link.ts).

export const dynamic = "force-dynamic"
export const maxDuration = 300

export async function GET(req: Request, { params }: { params: Promise<{ tot: string; teken: string; pad: string[] }> }) {
  const { tot, teken, pad } = await params
  const heel = pad.map(decodeURIComponent).join("/")
  if (!deelMag(heel, Number(tot), teken)) return new Response("Deze link werkt niet meer", { status: 403 })
  const uit = await mediaAntwoord(heel, req.headers.get("range"), "private, no-store")
  uit.headers.set("X-Robots-Tag", "noindex")
  return uit
}
