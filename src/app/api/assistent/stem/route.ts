import { NextResponse, type NextRequest } from "next/server"
import { hardop, uitspraak } from "@/lib/crm/greun"
import { spraakAan, vraagSpraak } from "@/lib/crm/spraakpoort"
import { KOEKJE, isEigenaar } from "@/lib/eigenaar"

// Het antwoord van Greun hardop, met een Nederlandse stem van ElevenLabs. Staat spraak uit, dan
// geeft dit 503 en leest het apparaat zelf voor.
export const maxDuration = 30
/** Thijs, een gewone Nederlandse gespreksstem. Alexander, warmer en meer verteller, is g5MYumTmZlFU9tYSmTp9. */
const STEM = "DYfqtQfWhbc1Z0SLiCWw"

export async function POST(request: NextRequest) {
  if (!(await isEigenaar(request.cookies.get(KOEKJE)?.value))) return new NextResponse("Niet ingelogd", { status: 401 })
  if (!spraakAan()) return NextResponse.json({ fout: "Spraak staat nog niet aan." }, { status: 503 })
  const { tekst } = ((await request.json().catch(() => null)) ?? {}) as { tekst?: unknown }
  const zin = typeof tekst === "string" ? uitspraak(hardop(tekst)) : ""
  if (!zin) return NextResponse.json({ fout: "Er is niets om voor te lezen." }, { status: 400 })
  const r = await vraagSpraak<{ audio?: string }>("speech", "elevenlabs/eleven-v4-turbo", request.headers.get("x-vercel-oidc-token"), { text: zin, voice: STEM, language: "nl", outputFormat: "mp3" })
  if (!r?.audio) return NextResponse.json({ fout: "Voorlezen lukt nu niet." }, { status: 502 })
  return new NextResponse(Buffer.from(r.audio, "base64"), { headers: { "Content-Type": "audio/mpeg", "Cache-Control": "no-store" } })
}
