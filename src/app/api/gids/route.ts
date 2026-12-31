import { NextResponse, type NextRequest } from "next/server"
import { leesStand, wijzigStand } from "@/lib/beheer/stand"
import { GIDS_DOWNLOADS, gids } from "@/lib/data/gidsen"
import { haalBetaling } from "@/lib/mollie"
import { gidsenAan, stempel } from "@/lib/stempel"

// Download van een gekochte gids. Bewust zonder inlog: de bestel-id (een UUID)
// is de privélink, net als bij de cadeaubon. Alleen betaald, alleen de gidsen
// van die bestelling, en per gids GIDS_DOWNLOADS keer. Elk exemplaar krijgt de
// naam van de koper (src/lib/stempel.ts).
export const runtime = "nodejs"

const nee = (status: number, tekst: string) => new NextResponse(tekst, { status, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } })

export async function GET(request: NextRequest) {
  const id = request.nextUrl.searchParams.get("b") ?? ""
  const g = gids(request.nextUrl.searchParams.get("g") ?? "")
  if (!/^[0-9a-f-]{36}$/.test(id) || !g) return nee(404, "Niet gevonden.")
  const b = (await leesStand()).gidsen.find((x) => x.id === id)
  if (!b || !b.gidsen.includes(g.slug)) return nee(404, "Niet gevonden.")
  let betaald = b.status === "betaald"
  if (!betaald && b.mollie) betaald = (await haalBetaling(b.mollie))?.status === "paid"
  if (!betaald) return nee(402, "Deze bestelling is nog niet betaald.")
  if (!gidsenAan()) return nee(503, "Downloaden lukt nu even niet. App Nick op 06 18 11 80 14.")
  // Tellen en controleren in één schrijfbeurt, zodat gelijktijdige verzoeken de grens niet passeren.
  let mag = false
  await wijzigStand((s) => {
    const x = s.gidsen.find((y) => y.id === id)
    if (!x || (x.downloads?.[g.slug] ?? 0) >= GIDS_DOWNLOADS) return
    // Was de webhook nog niet binnen, dan stuurt hij de mail alsnog (mail = "wacht").
    if (x.status !== "betaald") {
      x.status = "betaald"
      x.mail ??= "wacht"
    }
    x.downloads = { ...x.downloads, [g.slug]: (x.downloads?.[g.slug] ?? 0) + 1 }
    mag = true
  })
  if (!mag) return nee(410, "Deze link is te vaak gebruikt. App Nick op 06 18 11 80 14, dan krijg je een nieuwe.")

  const pdf = await stempel(g, { naam: b.naam, email: b.email, bestelling: b.id })
  return new NextResponse(Buffer.from(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="GRONN-${g.slug}.pdf"`,
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  })
}
