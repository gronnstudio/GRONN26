import { NextResponse, type NextRequest } from "next/server"
import { leesKlanten } from "@/lib/beheer/klanten"
import { KOEKJE, isEigenaar } from "@/lib/eigenaar"

// Wat Nick insprak naar tekst, met ElevenLabs Scribe. Werkt ook op de iPhone, waar de
// spraakherkenning van de browser het niet doet. De opname wordt hier niet bewaard. Zonder
// ELEVENLABS_API_KEY geeft dit 503 en gebruikt het scherm de herkenning van de browser.
export const maxDuration = 30
const MAX = 4_000_000

export async function POST(request: NextRequest) {
  if (!(await isEigenaar(request.cookies.get(KOEKJE)?.value))) return new NextResponse("Niet ingelogd", { status: 401 })
  const sleutel = process.env.ELEVENLABS_API_KEY
  if (!sleutel) return NextResponse.json({ fout: "Spraak staat nog niet aan." }, { status: 503 })
  const type = request.headers.get("content-type")?.split(";")[0] ?? ""
  if (!type.startsWith("audio/") || Number(request.headers.get("content-length")) > MAX) return NextResponse.json({ fout: "Dit is geen opname." }, { status: 400 })
  const opname = await request.arrayBuffer()
  if (opname.byteLength < 1000 || opname.byteLength > MAX) return NextResponse.json({ tekst: "" })

  const form = new FormData()
  form.set("model_id", "scribe_v2")
  form.set("file", new Blob([opname], { type }), type === "audio/mp4" ? "vraag.m4a" : "vraag.webm")
  form.set("language_code", "nl")
  form.set("tag_audio_events", "false")
  form.set("no_verbatim", "true")
  // Namen die een herkenner anders verhaspelt: Greun en de klanten, zonder verdere gegevens.
  const namen = (await leesKlanten()).map((k) => k.naam.replace(/[<>{}[\]\\]/g, "").split(/\s+/).slice(0, 5).join(" ").slice(0, 49)).filter(Boolean)
  for (const n of ["Greun", "GRØNN", ...namen].slice(0, 100)) form.append("keyterms", n)
  const r = await fetch("https://api.elevenlabs.io/v1/speech-to-text", { method: "POST", headers: { "xi-api-key": sleutel }, body: form, signal: AbortSignal.timeout(25_000) }).catch(() => null)
  if (!r?.ok) {
    console.error("Greun: verstaan mislukt", r?.status)
    return NextResponse.json({ fout: "Ik kon je niet verstaan." }, { status: 502 })
  }
  const { text } = (await r.json()) as { text?: string }
  return NextResponse.json({ tekst: (text ?? "").trim().slice(0, 4000) })
}
