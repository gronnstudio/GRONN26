import { handleUpload, type HandleUploadBody } from "@vercel/blob/client"
import { revalidatePath } from "next/cache"
import { NextResponse, type NextRequest } from "next/server"
import { gebeurtenis, leesKlanten, wijzigKlanten } from "@/lib/beheer/klanten"
import { ONTWERP_TYPES, type OntwerpExt } from "@/lib/crm/klant"
import { ontwerpBestand } from "@/lib/crm/ontwerpen"
import { bewaarBestand, leesBestand, opslagAan } from "@/lib/crm/opslag"
import { vandaagNL } from "@/lib/crm/overzicht"
import { rol } from "@/lib/crm/toegang"

// Ontwerpen bij een klant: tekeningen, beelden, PDF's en links. Privé onder crm/ontwerpen/, alleen voor
// de ingelogde eigenaar. Een klein bestand komt mee in het formulier; voor een groot bestand vraagt de
// browser hier een kort geldig uploadtoken (JSON), en meldt daarna met `pad` waar het staat.

const MIME = Object.fromEntries(Object.entries(ONTWERP_TYPES).map(([m, e]) => [e, m])) as Record<OntwerpExt, string>
const PAD = /^crm\/ontwerpen\/([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})\.(pdf|jpg|png|webp)$/
const KLEIN = 4_300_000
const GROOT = 100 * 1024 * 1024
const mis = (fout: string, status = 400) => NextResponse.json({ fout }, { status })

export async function POST(request: NextRequest) {
  if (request.headers.get("content-type")?.includes("application/json")) return token(request)
  if ((await rol()) !== "eigenaar") return mis("Niet ingelogd", 401)
  if (!opslagAan()) return mis("Opslag staat uit", 503)
  const d = await request.formData().catch(() => null)
  const v = (k: string) => String(d?.get(k) ?? "").trim()
  const klantId = v("klantId")
  if (!(await leesKlanten()).some((k) => k.id === klantId)) return mis("Kies een klant.")

  const bestand = d?.get("bestand")
  const groot = PAD.exec(v("pad"))
  let id: string = crypto.randomUUID()
  let ext: OntwerpExt | undefined
  let link: string | undefined
  let naam = v("naam")
  if (bestand instanceof File && bestand.size) {
    ext = ONTWERP_TYPES[bestand.type as keyof typeof ONTWERP_TYPES]
    if (!ext || bestand.size > KLEIN) return mis("Kies een PDF, JPG, PNG of WebP.")
    naam ||= bestand.name.replace(/\.\w+$/, "")
    await bewaarBestand(ontwerpBestand(id, ext), Buffer.from(await bestand.arrayBuffer()), bestand.type)
  } else if (groot) {
    id = groot[1]
    ext = groot[2] as OntwerpExt
    naam ||= v("bestandsnaam").replace(/\.\w+$/, "")
  } else {
    const url = URL.parse(v("link"))
    if (url?.protocol !== "https:") return mis("Dat is geen goede link. Hij begint met https://")
    link = url.href.slice(0, 500)
    naam ||= url.hostname.replace(/^www\./, "")
  }
  naam = naam.slice(0, 80) || "Ontwerp"
  await wijzigKlanten((lijst) =>
    lijst.map((k) =>
      k.id !== klantId || k.ontwerpen.some((o) => o.id === id)
        ? k
        : { ...k, ontwerpen: [{ id, naam, datum: vandaagNL(), ...(ext ? { ext } : { link }) }, ...k.ontwerpen], activiteit: [gebeurtenis("Klant", `Ontwerp "${naam}" toegevoegd`), ...k.activiteit].slice(0, 500) },
    ),
  )
  revalidatePath("/dashboard", "layout")
  return NextResponse.json({ id })
}

async function token(request: NextRequest) {
  const body = (await request.json()) as HandleUploadBody
  if (body.type === "blob.generate-client-token" && (await rol()) !== "eigenaar") return NextResponse.json({ error: "Niet ingelogd" }, { status: 401 })
  try {
    return NextResponse.json(
      await handleUpload({
        body,
        request,
        onBeforeGenerateToken: async (pad) => {
          if ((await rol()) !== "eigenaar") throw new Error("Niet ingelogd")
          if (!PAD.test(pad)) throw new Error("Ongeldig pad")
          return { allowedContentTypes: Object.keys(ONTWERP_TYPES), maximumSizeInBytes: GROOT, addRandomSuffix: false }
        },
        onUploadCompleted: async () => {},
      }),
    )
  } catch (fout) {
    return NextResponse.json({ error: (fout as Error).message }, { status: 400 })
  }
}

export async function GET(request: NextRequest) {
  if ((await rol()) !== "eigenaar") return new NextResponse("Niet ingelogd", { status: 401 })
  const id = request.nextUrl.searchParams.get("id") ?? ""
  const o = (await leesKlanten()).flatMap((k) => k.ontwerpen).find((x) => x.id === id)
  const stroom = o?.ext && (await leesBestand(ontwerpBestand(o.id, o.ext)))
  if (!stroom) return new NextResponse("Niet gevonden", { status: 404 })
  return new NextResponse(stroom, { headers: { "Content-Type": MIME[o.ext!], "Content-Disposition": `inline; filename="${o.naam.replace(/[^\w.\- ]/g, "_")}.${o.ext}"`, "Cache-Control": "private, max-age=3600", "X-Content-Type-Options": "nosniff" } })
}
