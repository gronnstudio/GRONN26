import { revalidatePath } from "next/cache"
import { leesKlanten, wijzigKlanten } from "@/lib/beheer/klanten"
import { claudeMag } from "@/lib/crm/claude-sleutel"
import { ONTWERP_TYPES } from "@/lib/crm/klant"
import { ontwerpBestand } from "@/lib/crm/ontwerpen"
import { bewaarBestand, opslagAan, verwijderBestand } from "@/lib/crm/opslag"
import { vandaagNL } from "@/lib/crm/overzicht"

// Claude zet een gemaakt ontwerp bij een klant (Nick, 30 dec 2026: "kunnen die ook in dashboard worden
// opgenomen?"). Het bestand is de body, met ?klant=<id>&naam=<naam>&datum=<jjjj-mm-dd>. Alleen erbij
// zetten: wijzigen en weghalen doet Nick zelf. Staat de naam er al bij die klant, dan gebeurt er niets.

export const dynamic = "force-dynamic"

const mis = (fout: string, status = 400) => Response.json({ fout }, { status })
/** Vercel laat hooguit 4,5 MB per verzoek door. */
const MAX = 4_500_000

export async function POST(req: Request) {
  if (!claudeMag(req)) return mis("Geen toegang", 401)
  if (!opslagAan()) return mis("Opslag staat uit", 503)
  const v = new URL(req.url).searchParams
  const klantId = v.get("klant") ?? ""
  const naam = (v.get("naam") ?? "").trim().slice(0, 80)
  const datum = v.get("datum") || vandaagNL()
  if (!naam) return mis("Geef een naam")
  if (!/^\d{4}-\d{2}-\d{2}$/.test(datum) || Number.isNaN(Date.parse(datum))) return mis("Datum als jjjj-mm-dd")
  const type = req.headers.get("content-type") ?? ""
  const ext = ONTWERP_TYPES[type as keyof typeof ONTWERP_TYPES]
  if (!ext) return mis("Alleen PDF, JPG, PNG of WebP")
  const klant = (await leesKlanten()).find((k) => k.id === klantId)
  if (!klant) return mis("Klant niet gevonden", 404)
  const al = klant.ontwerpen.find((o) => o.naam === naam)
  if (al) return Response.json({ id: al.id, bestond: true })
  const inhoud = Buffer.from(await req.arrayBuffer())
  if (!inhoud.length || inhoud.length > MAX) return mis("Leeg of te groot (hooguit 4,5 MB)")

  const id = crypto.randomUUID()
  await bewaarBestand(ontwerpBestand(id, ext), inhoud, type)
  let staat = id
  await wijzigKlanten((lijst) => {
    staat = lijst.find((k) => k.id === klantId)?.ontwerpen.find((o) => o.naam === naam)?.id ?? id
    return staat === id ? lijst.map((k) => (k.id === klantId ? { ...k, ontwerpen: [{ id, naam, datum, ext }, ...k.ontwerpen] } : k)) : lijst
  })
  if (staat !== id) await verwijderBestand(ontwerpBestand(id, ext))
  revalidatePath("/dashboard", "layout")
  return Response.json({ id: staat })
}
