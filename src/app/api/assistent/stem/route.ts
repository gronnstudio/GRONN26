import { NextResponse, type NextRequest } from "next/server"
import { hardop } from "@/lib/crm/greun"
import { KOEKJE, isEigenaar } from "@/lib/eigenaar"

// Het antwoord van Greun hardop, met een Nederlandse stem van ElevenLabs. Zonder
// ELEVENLABS_API_KEY geeft dit 503 en leest het apparaat zelf voor.
export const maxDuration = 30
/** Alexander, een warme Nederlandse mannenstem; een andere kan met ELEVENLABS_STEM. */
const STEM = "g5MYumTmZlFU9tYSmTp9"

export async function POST(request: NextRequest) {
  if (!(await isEigenaar(request.cookies.get(KOEKJE)?.value))) return new NextResponse("Niet ingelogd", { status: 401 })
  const sleutel = process.env.ELEVENLABS_API_KEY
  if (!sleutel) return NextResponse.json({ fout: "Spraak staat nog niet aan." }, { status: 503 })
  const { tekst } = ((await request.json().catch(() => null)) ?? {}) as { tekst?: unknown }
  const zin = typeof tekst === "string" ? hardop(tekst) : ""
  if (!zin) return NextResponse.json({ fout: "Er is niets om voor te lezen." }, { status: 400 })
  const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(process.env.ELEVENLABS_STEM || STEM)}/stream?output_format=mp3_44100_64`, {
    method: "POST",
    headers: { "xi-api-key": sleutel, "Content-Type": "application/json" },
    body: JSON.stringify({ text: zin, model_id: "eleven_flash_v2_5", language_code: "nl" }),
    signal: AbortSignal.timeout(25_000),
  }).catch(() => null)
  if (!r?.ok || !r.body) {
    console.error("Greun: voorlezen mislukt", r?.status)
    return NextResponse.json({ fout: "Voorlezen lukt nu niet." }, { status: 502 })
  }
  return new NextResponse(r.body, { headers: { "Content-Type": "audio/mpeg", "Cache-Control": "no-store" } })
}
