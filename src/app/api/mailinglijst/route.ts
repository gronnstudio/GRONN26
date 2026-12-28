import { createHash } from "node:crypto"
import { NextResponse, type NextRequest } from "next/server"
import { AFMELDEN_LOS, lezersMail, lijstMail } from "@/lib/bevestiging"
import { WELKOM } from "@/lib/data/mailing"
import { mailAan, stuurMail } from "@/lib/mail"
import { leesSleutel, lijstId, maakSleutel, zetOpLijst } from "@/lib/mailinglijst"

// Een rem per bezoeker: het gratis account van Resend deelt 100 mails per dag met de
// bevestigingen na betalen. Per draaiende server, dus een rem en geen slot.
const HOOGUIT = 5
const pogingen = new Map<string, number[]>()
function teVaak(ip: string) {
  const grens = Date.now() - 60 * 60 * 1000
  const eerder = (pogingen.get(ip) ?? []).filter((t) => t > grens)
  if (pogingen.size > 1000) pogingen.clear()
  pogingen.set(ip, [...eerder, Date.now()])
  return eerder.length >= HOOGUIT
}

// Het formulier in de voet: stuurt alleen de mail met de bevestigingslink.
export async function POST(request: NextRequest) {
  if (!mailAan()) return NextResponse.json({ ok: false }, { status: 503 })
  if (request.headers.get("sec-fetch-site") !== "same-origin") return NextResponse.json({ ok: false }, { status: 403 })
  const b = (await request.json().catch(() => null)) as { email?: unknown } | null
  const email = String(b?.email ?? "").trim().toLowerCase()
  if (email.length > 254 || !/^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/.test(email)) return NextResponse.json({ ok: false }, { status: 400 })
  if (teVaak(request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "")) return NextResponse.json({ ok: false }, { status: 429 })
  try {
    await lijstId() // Lukt de lijst niet, dan ook geen mail met een link die straks niets doet.
    const sleutel = maakSleutel(email)
    await stuurMail(lijstMail(email, sleutel), `lijst-${createHash("sha256").update(sleutel).digest("hex")}`)
    return NextResponse.json({ ok: true })
  } catch (e) {
    console.error("Aanmelden mailinglijst mislukt", e)
    return NextResponse.json({ ok: false }, { status: 502 })
  }
}

// De link uit de mail.
export async function GET(request: NextRequest) {
  const naar = (stand: string) => NextResponse.redirect(new URL(`/mailinglijst?stand=${stand}`, request.nextUrl.origin), 303)
  try {
    const email = leesSleutel(request.nextUrl.searchParams.get("s") ?? "")
    if (!email) return naar("verlopen")
    await zetOpLijst(email)
    // Staat iemand er eenmaal op, dan mag een storing bij de welkomstmail dat niet als mislukt laten zien.
    const sleutel = createHash("sha256").update(email).digest("hex")
    await stuurMail(lezersMail(WELKOM, email, AFMELDEN_LOS), `welkom-${sleutel}`).catch((e) => console.error("Welkomstmail mislukt", e))
    return naar("aangemeld")
  } catch (e) {
    console.error("Bevestigen mailinglijst mislukt", e)
    return naar("mislukt")
  }
}
