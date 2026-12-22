import { del, list } from "@vercel/blob"
import { NextResponse, type NextRequest } from "next/server"
import { leesStand, nieuweId, opslagAan, schrijfStand } from "@/lib/beheer/stand"
import { bewaarBestand, leesBestand, leesJson } from "@/lib/crm/opslag"
import { KOEKJE, isEigenaar } from "@/lib/eigenaar"

// Het moodboard van /moodboard (Nick, 22 dec 2026). De bezoeker maakt het in
// zijn eigen browser; pas bij versturen komt het hier als één JPG binnen. Die
// staat privé in Blob en hoort bij een aanvraag in het dashboard. GET is alleen
// voor de ingelogde eigenaar.

const MAX_BYTES = 4_000_000 // Vercel neemt hooguit 4,5 MB per verzoek aan
const PER_UUR = 6
const pogingen = new Map<string, number[]>() // per serverinstantie, zoals bij de vijverfoto

function teVaak(ip: string) {
  const nu = Date.now()
  const recent = (pogingen.get(ip) ?? []).filter((t) => nu - t < 3_600_000)
  recent.push(nu)
  pogingen.set(ip, recent)
  return recent.length > PER_UUR
}

const kort = (v: FormDataEntryValue | null | undefined, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "")

/** Na 30 dagen weg, behalve als de aanvraag een klant werd (privacyverklaring): dan staat de link op de klantkaart. */
async function ruimOp() {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return
  const grens = Date.now() - 30 * 24 * 60 * 60 * 1000
  const { blobs } = await list({ prefix: "moodboards/", limit: 1000 })
  const oud = blobs.filter((b) => new Date(b.uploadedAt).getTime() < grens)
  if (!oud.length) return
  const klanten = await leesJson<unknown[] | null>("dashboard/klanten.json", () => null)
  if (!klanten?.length) return // niet te lezen: dan niets weggooien
  const dossiers = JSON.stringify(klanten)
  const weg = oud.filter((b) => !dossiers.includes(b.pathname.slice("moodboards/".length, -".jpg".length)))
  if (weg.length) await del(weg.map((b) => b.url))
}

export async function POST(request: NextRequest) {
  const data = await request.formData().catch(() => null)
  if (!data) return NextResponse.json({ fout: "leeg" }, { status: 400 })
  if (kort(data.get("website"), 10)) return NextResponse.json({ ok: true, id: null })
  const naam = kort(data.get("naam"), 80)
  const contact = kort(data.get("contact"), 160)
  const toelichting = kort(data.get("toelichting"), 1200)
  const bord = data.get("bord")
  if (!naam || !contact) return NextResponse.json({ fout: "gegevens" }, { status: 400 })
  if (!(bord instanceof File) || bord.size === 0 || bord.size > MAX_BYTES) return NextResponse.json({ fout: "bord" }, { status: 400 })
  const jpg = Buffer.from(await bord.arrayBuffer())
  if (jpg[0] !== 0xff || jpg[1] !== 0xd8 || jpg[2] !== 0xff) return NextResponse.json({ fout: "bord" }, { status: 400 })
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "onbekend"
  if (teVaak(ip)) return NextResponse.json({ fout: "te-vaak" }, { status: 429 })
  if (!opslagAan()) return NextResponse.json({ fout: "opslag" }, { status: 503 })

  const id = nieuweId()
  const link = `https://gronn.studio/api/moodboard?id=${id}`
  try {
    await bewaarBestand(`moodboards/${id}.jpg`, jpg, "image/jpeg")
    const s = await leesStand()
    s.aanvragen.unshift({
      id: nieuweId(),
      datum: new Date().toISOString(),
      naam,
      contact,
      wat: ["Moodboard", toelichting, `Bekijken: ${link}`].filter(Boolean).join("\n"),
      bron: "Formulier",
      moodboard: id,
    })
    await schrijfStand(s)
  } catch {
    return NextResponse.json({ fout: "opslag" }, { status: 502 })
  }
  await ruimOp().catch(() => {})
  return NextResponse.json({ ok: true, id })
}

export async function GET(request: NextRequest) {
  if (!(await isEigenaar(request.cookies.get(KOEKJE)?.value))) return new NextResponse("Niet ingelogd", { status: 401 })
  const id = request.nextUrl.searchParams.get("id") ?? ""
  if (!/^[0-9a-f-]{36}$/.test(id)) return new NextResponse("Niet gevonden", { status: 404 })
  const stroom = await leesBestand(`moodboards/${id}.jpg`)
  if (!stroom) return new NextResponse("Niet gevonden", { status: 404 })
  return new NextResponse(stroom, { headers: { "Content-Type": "image/jpeg", "Cache-Control": "private, no-store" } })
}
