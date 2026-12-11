import { icsBestand, leesCode } from "@/lib/afspraak"

// Het agendabestand bij een kennismaking. Op de iPhone opent Safari meteen "Voeg toe aan agenda",
// op Android opent de agenda-app het bestand. Alleen met een geldige code uit het dashboard.
export const dynamic = "force-dynamic"

export async function GET(_req: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params
  const afspraak = leesCode(code)
  if (!afspraak) return new Response("Niet gevonden", { status: 404 })
  return new Response(icsBestand(afspraak, code), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'inline; filename="kennismaking-gronn.ics"',
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex",
    },
  })
}
