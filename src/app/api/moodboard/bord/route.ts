import { randomUUID } from "node:crypto"
import { NextResponse, type NextRequest } from "next/server"
import { bewaarBestand, leesBestand, leesJson, lijstBestanden, opslagAan, verwijderBestand, wijzigJson } from "@/lib/crm/opslag"
import { schoneAntwoorden, type Antwoorden } from "@/lib/data/moodboard-vragen"

// Een moodboard online bewaren met een persoonlijke link, zonder inlog (Nick,
// 22 dec 2026). De sleutel in de link is het enige bewijs van toegang. Hij staat
// in de link achter een # en komt hier in een kop binnen, zodat hij niet in
// logboeken of statistieken belandt.
//
//   POST            nieuw bord, geeft de sleutel
//   GET             het bord, of met ?foto= één foto
//   PUT             het bord bewaren, of met ?foto= één foto
//
// Een video is een foto (het stilstaande beeld) plus een film in delen van
// hooguit 4 MB; ?foto=<id>-<nummer> is zo'n deel.
//
// Alles staat privé in Blob onder moodborden/<sleutel>/.

const DAGEN = 90 // na de laatste keer bewaren (privacyverklaring)
const MAX_STUKKEN = 60
const MAX_FOTO = 4_000_000
const MAX_VIDEOS = 5
const MAX_DELEN = 15 // 60 MB
const MAX_BESTANDEN = 220 // ook wat net van het bord af is
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/
const DEEL = /^([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})-(\d|1[0-4])$/
const map = (sleutel: string) => `moodborden/${sleutel}/`
const verlopen = (datum: string | Date) => Date.now() - new Date(datum).getTime() > DAGEN * 86_400_000

type Stuk = { id: string; soort: "foto" | "video" | "notitie"; x: number; y: number; b: number; h: number; naam?: string; tekst?: string; delen?: number }
type Bord = { versie: number; bewaard: string; stukken: Stuk[]; antwoorden?: Antwoorden }

const pogingen = new Map<string, number[]>() // per serverinstantie, zoals bij het versturen
function teVaak(request: NextRequest, wat: string, perUur: number) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "onbekend"
  const nu = Date.now()
  const recent = (pogingen.get(`${wat} ${ip}`) ?? []).filter((t) => nu - t < 3_600_000)
  recent.push(nu)
  pogingen.set(`${wat} ${ip}`, recent)
  return recent.length > perUur
}

const antwoord = (data: object, status = 200) => NextResponse.json(data, { status, headers: { "Cache-Control": "private, no-store" } })
const sleutelUit = (request: NextRequest) => {
  const s = request.headers.get("x-moodboard") ?? ""
  return UUID.test(s) ? s : null
}
const bordVan = async (sleutel: string) => {
  const bord = await leesJson<Bord | null>(`${map(sleutel)}bord.json`, () => null)
  return bord && !verlopen(bord.bewaard) ? bord : null
}

/** Alleen bekende velden met gewone waarden; iets anders maakt het hele bord ongeldig. */
function controleer(invoer: unknown): Stuk[] | null {
  if (!Array.isArray(invoer) || invoer.length > MAX_STUKKEN) return null
  const uit: Stuk[] = []
  for (const s of invoer as Record<string, unknown>[]) {
    if (!s || typeof s !== "object" || typeof s.id !== "string" || !UUID.test(s.id)) return null
    const maten = [s.x, s.y, s.b, s.h]
    if (!maten.every((m) => typeof m === "number" && Number.isFinite(m) && Math.abs(m) < 1e6)) return null
    const [x, y, b, h] = maten as number[]
    if (b <= 0 || h <= 0) return null
    if (s.soort === "foto") uit.push({ id: s.id, soort: "foto", x, y, b, h, naam: String(s.naam ?? "").slice(0, 120) })
    else if (s.soort === "video") {
      if (!Number.isInteger(s.delen) || (s.delen as number) < 1 || (s.delen as number) > MAX_DELEN) return null
      uit.push({ id: s.id, soort: "video", x, y, b, h, naam: String(s.naam ?? "").slice(0, 120), delen: s.delen as number })
    } else if (s.soort === "notitie") uit.push({ id: s.id, soort: "notitie", x, y, b, h, tekst: String(s.tekst ?? "").slice(0, 600) })
    else return null
  }
  return uit.filter((s) => s.soort === "video").length > MAX_VIDEOS ? null : uit
}

/** De bestanden achter een stuk: een foto heeft er een, een video ook zijn film. */
const bestandenVan = (s: Stuk) => (s.soort === "notitie" ? [] : [s.id, ...Array.from({ length: s.delen ?? 0 }, (_, n) => `${s.id}-${n}`)])
const padVan = (sleutel: string, naam: string) => `${map(sleutel)}${naam}.${DEEL.test(naam) ? "deel" : "jpg"}`

/** Borden die 90 dagen niet bewaard zijn, met al hun foto's weg. */
async function ruimOp() {
  const borden = new Map<string, { paden: string[]; laatst: Date }>()
  for (const { pad, datum } of await lijstBestanden("moodborden/")) {
    const sleutel = pad.split("/")[1]
    const bord = borden.get(sleutel) ?? { paden: [], laatst: datum }
    bord.paden.push(pad)
    if (datum > bord.laatst) bord.laatst = datum
    borden.set(sleutel, bord)
  }
  for (const { paden, laatst } of borden.values()) if (verlopen(laatst)) for (const p of paden) await verwijderBestand(p)
}

export async function POST(request: NextRequest) {
  if (teVaak(request, "nieuw", 10)) return antwoord({ fout: "te-vaak" }, 429)
  if (!opslagAan()) return antwoord({ fout: "opslag" }, 503)
  const sleutel = randomUUID()
  try {
    await wijzigJson<Bord>(`${map(sleutel)}bord.json`, () => ({ versie: 0, bewaard: new Date().toISOString(), stukken: [] }), () => {})
  } catch {
    return antwoord({ fout: "opslag" }, 502)
  }
  await ruimOp().catch(() => {})
  return antwoord({ sleutel, versie: 0 })
}

export async function GET(request: NextRequest) {
  const sleutel = sleutelUit(request)
  const bord = sleutel && (await bordVan(sleutel))
  if (!bord) return antwoord({ fout: "weg" }, 404)
  const foto = request.nextUrl.searchParams.get("foto")
  if (foto === null) return antwoord(bord)
  const stroom = UUID.test(foto) || DEEL.test(foto) ? await leesBestand(padVan(sleutel, foto)) : null
  if (!stroom) return antwoord({ fout: "weg" }, 404)
  return new NextResponse(stroom, { headers: { "Content-Type": DEEL.test(foto) ? "application/octet-stream" : "image/jpeg", "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } })
}

export async function PUT(request: NextRequest) {
  const sleutel = sleutelUit(request)
  if (!sleutel || !(await bordVan(sleutel))) return antwoord({ fout: "weg" }, 404)
  const foto = request.nextUrl.searchParams.get("foto")
  try {
    return foto === null ? await bewaarHetBord(request, sleutel) : await bewaarFoto(request, sleutel, foto)
  } catch {
    return antwoord({ fout: "opslag" }, 502)
  }
}

async function bewaarFoto(request: NextRequest, sleutel: string, foto: string) {
  const deel = DEEL.exec(foto)
  if (!deel && !UUID.test(foto)) return antwoord({ fout: "foto" }, 400)
  if (Number(request.headers.get("content-length") ?? 0) > MAX_FOTO) return antwoord({ fout: "foto" }, 413)
  if (teVaak(request, "foto", 400)) return antwoord({ fout: "te-vaak" }, 429)
  const inhoud = Buffer.from(await request.arrayBuffer())
  // een jpg, of een film die als mp4 begint; latere delen hebben geen herkenbaar begin
  const goed = deel ? inhoud.length > 0 && (deel[2] !== "0" || inhoud.toString("latin1", 4, 8) === "ftyp") : inhoud[0] === 0xff && inhoud[1] === 0xd8 && inhoud[2] === 0xff
  if (inhoud.length > MAX_FOTO || !goed) return antwoord({ fout: "foto" }, 400)
  const er = await lijstBestanden(map(sleutel))
  const pad = padVan(sleutel, foto)
  if (er.some((b) => b.pad === pad)) return antwoord({ ok: true }) // een foto verandert nooit
  if (er.length >= MAX_BESTANDEN) return antwoord({ fout: "vol" }, 409)
  await bewaarBestand(pad, inhoud, deel ? "application/octet-stream" : "image/jpeg")
  return antwoord({ ok: true })
}

async function bewaarHetBord(request: NextRequest, sleutel: string) {
  if (teVaak(request, "bord", 200)) return antwoord({ fout: "te-vaak" }, 429)
  const invoer = (await request.json().catch(() => null)) as { versie?: unknown; stukken?: unknown; antwoorden?: unknown } | null
  const stukken = controleer(invoer?.stukken)
  if (!stukken) return antwoord({ fout: "bord" }, 400)

  const er = await lijstBestanden(map(sleutel))
  const paden = new Set(er.map((b) => b.pad))
  const nodig = stukken.flatMap(bestandenVan)
  const ontbreekt = nodig.filter((naam) => !paden.has(padVan(sleutel, naam)))
  if (ontbreekt.length) return antwoord({ fout: "fotos", ontbreekt }, 422)

  // Bewaarde iemand anders met dezelfde link tussendoor, dan overschrijven we niets stil.
  let botst: number | null = null
  let versie = 0
  await wijzigJson<Bord | null>(`${map(sleutel)}bord.json`, () => null, (bord) => {
    botst = null
    if (!bord) throw new Error("weg")
    if (bord.versie !== invoer?.versie) {
      botst = bord.versie
      throw new Error("botst")
    }
    versie = bord.versie + 1
    return { versie, bewaard: new Date().toISOString(), stukken, antwoorden: schoneAntwoorden(invoer?.antwoorden) }
  }).catch((fout) => {
    if (botst === null) throw fout
  })
  if (botst !== null) return antwoord({ fout: "botst", versie: botst }, 409)

  // Foto's die van het bord af zijn; een uur geduld, want een ander kan net aan het uploaden zijn.
  const houden = new Set([`${map(sleutel)}bord.json`, ...nodig.map((naam) => padVan(sleutel, naam))])
  for (const b of er) {
    if (!houden.has(b.pad) && Date.now() - b.datum.getTime() > 3_600_000) await verwijderBestand(b.pad).catch(() => {})
  }
  return antwoord({ versie })
}
