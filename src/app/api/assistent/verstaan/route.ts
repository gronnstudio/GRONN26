import { NextResponse, type NextRequest } from "next/server"
import { leesKlanten } from "@/lib/beheer/klanten"
import { spraakAan, vraagSpraak } from "@/lib/crm/spraakpoort"
import { KOEKJE, isEigenaar } from "@/lib/eigenaar"

// Wat Nick insprak naar tekst, met ElevenLabs Scribe. Werkt ook op de iPhone, waar de
// spraakherkenning van de browser het niet doet. De opname wordt hier niet bewaard. Staat
// spraak uit, dan geeft dit 503 en gebruikt het scherm de herkenning van de browser.
export const maxDuration = 30
const MAX = 4_000_000

export async function POST(request: NextRequest) {
  if (!(await isEigenaar(request.cookies.get(KOEKJE)?.value))) return new NextResponse("Niet ingelogd", { status: 401 })
  if (!spraakAan()) return NextResponse.json({ fout: "Spraak staat nog niet aan." }, { status: 503 })
  const type = request.headers.get("content-type")?.split(";")[0] ?? ""
  if (!type.startsWith("audio/") || Number(request.headers.get("content-length")) > MAX) return NextResponse.json({ fout: "Dit is geen opname." }, { status: 400 })
  const opname = await request.arrayBuffer()
  if (opname.byteLength < 1000 || opname.byteLength > MAX) return NextResponse.json({ tekst: "" })

  // Namen die een herkenner anders verhaspelt: Greun en de klanten, zonder verdere gegevens.
  const namen = (await leesKlanten()).map((k) => k.naam.replace(/[<>{}[\]\\]/g, "").split(/\s+/).slice(0, 5).join(" ").slice(0, 49)).filter(Boolean)
  const r = await vraagSpraak<{ text?: string }>("transcription", "elevenlabs/scribe-v3", request.headers.get("x-vercel-oidc-token"), {
    audio: Buffer.from(opname).toString("base64"),
    mediaType: type,
    providerOptions: { elevenlabs: { languageCode: "nl", tagAudioEvents: false, diarize: false, noVerbatim: true, keyterms: ["Greun", "GRØNN", ...namen].slice(0, 100) } },
  })
  if (!r) return NextResponse.json({ fout: "Ik kon je niet verstaan." }, { status: 502 })
  return NextResponse.json({ tekst: (r.text ?? "").trim().slice(0, 4000) })
}
