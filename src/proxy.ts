import { NextResponse, type NextRequest } from "next/server"
import { KOEKJE, isEigenaar } from "@/lib/eigenaar"
import { NIEUW_KOEKJE, isNieuwPad, nieuwePlek } from "@/lib/crm/nieuw-dashboard"

// Het dashboard (/dashboard, /offertes) is alleen voor de eigenaar: inloggen met Google
// (zie src/lib/eigenaar.ts). Zonder Google-instellingen bestaat de pagina niet
// (404). Er wordt niets opgeslagen op de server; een concept blijft in de
// browser van de eigenaar.
export async function proxy(request: NextRequest) {
  if (!process.env.GOOGLE_CLIENT_ID || !process.env.AUTH_SECRET) return new NextResponse("Niet gevonden", { status: 404 })
  if (await isEigenaar(request.cookies.get(KOEKJE)?.value)) return naarNieuw(request)
  const url = new URL("/api/inloggen", request.nextUrl.origin)
  url.searchParams.set("terug", request.nextUrl.pathname)
  return NextResponse.redirect(url)
}

/** Ingelogd: wie het nieuwe dashboard gebruikt (koekje) komt van de oude Vandaag en Klanten op de nieuwe. */
function naarNieuw(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl
  if (isNieuwPad(pathname)) {
    const door = NextResponse.next()
    door.cookies.set(NIEUW_KOEKJE, "1", { path: "/dashboard", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" })
    return door
  }
  // Alleen bij lezen: een server-actie is een POST naar de pagina waar je bent.
  const plek = request.method === "GET" && request.cookies.has(NIEUW_KOEKJE) ? nieuwePlek(pathname, searchParams.get("tab")) : null
  if (!plek) return NextResponse.next()
  const url = request.nextUrl.clone()
  url.pathname = plek
  return NextResponse.redirect(url)
}

export const config = { matcher: ["/dashboard", "/dashboard/:path*", "/offertes", "/offertes/:path*"] }
