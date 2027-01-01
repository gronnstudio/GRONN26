import { revalidatePath } from "next/cache"
import { MAX_BEELDEN, STIL, mediaPad } from "@/lib/beheer/montage"
import { nieuweId } from "@/lib/beheer/stand"
import { wijzigStudio } from "@/lib/beheer/studio"
import { claudeMag } from "@/lib/crm/claude-sleutel"
import { bewaarBestand, lijstBestanden, opslagAan } from "@/lib/crm/opslag"

// Claude zet een kant-en-klare carrousel in de Studio (Nick, 1 jan 2027: "Zet een carousel in studio
// met de vier afbeeldingen en caption!"). Eerst elk beeld (JPG als body, geeft een pad terug), dan
// { idee, opening, caption, beelden: [pad, …] } als JSON. Alleen erbij zetten: inplannen en weghalen
// doet Nick zelf. Staat er al een post met deze opening, dan gebeurt er niets.

export const dynamic = "force-dynamic"

const mis = (fout: string, status = 400) => Response.json({ fout }, { status })
/** Vercel laat hooguit 4,5 MB per verzoek door. */
const MAX = 4_500_000

export async function POST(req: Request) {
  if (!claudeMag(req)) return mis("Geen toegang", 401)
  if (!opslagAan()) return mis("Opslag staat uit", 503)

  if (req.headers.get("content-type") === "image/jpeg") {
    const inhoud = Buffer.from(await req.arrayBuffer())
    if (!inhoud.length || inhoud.length > MAX) return mis("Leeg of te groot (hooguit 4,5 MB)")
    const pad = `media/claude-${crypto.randomUUID()}.jpg`
    await bewaarBestand(pad, inhoud, "image/jpeg")
    return Response.json({ pad })
  }

  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null
  const tekst = (k: string, n: number) => (typeof b?.[k] === "string" ? b[k].replace(/\r\n/g, "\n").trim().slice(0, n) : "")
  const idee = tekst("idee", 1000)
  const hook = tekst("opening", 200)
  const caption = tekst("caption", 2200)
  const beelden = Array.isArray(b?.beelden) ? b.beelden.map(String) : []
  if (!idee || !hook || !caption) return mis("Geef idee, opening en caption")
  const bekend = new Set((await lijstBestanden("media/")).map((x) => x.pad))
  if (!beelden.length || beelden.length > MAX_BEELDEN || !beelden.every((p) => mediaPad(p) && bekend.has(p))) return mis("Geef de paden van de beelden die je net opstuurde")

  const nieuw = nieuweId()
  let id = nieuw
  await wijzigStudio((s) => {
    id = s.posts.find((p) => p.hook === hook)?.id ?? nieuw
    if (id !== nieuw) return
    s.posts.unshift({
      id, vorm: "Carrousel", fase: "Monteren", idee, hook, hooks: [hook], script: "", opnames: "", caption, datum: "",
      // De tekst staat al op de beelden, dus de montage zet er niets meer overheen.
      montage: { beelden: beelden.map((pad) => ({ id: nieuweId(), soort: "foto", pad, van: 0, tot: STIL, tekst: "" })), geluid: true, klaar: beelden },
    })
  })
  revalidatePath("/dashboard", "layout")
  return Response.json(id === nieuw ? { id } : { id, bestond: true })
}
