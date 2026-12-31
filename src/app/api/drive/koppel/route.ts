import { NextResponse, type NextRequest } from "next/server"
import { DRIVE_RECHT } from "@/lib/crm/drive"
import { rol } from "@/lib/crm/toegang"
import { toegestaan } from "@/lib/eigenaar"

// Drive koppelen: dezelfde Google-inlog, met één recht erbij (namen lezen). Terug komt Nick op
// /api/auth/callback/google; het begin "drive." van de state vertelt daar dat de sleutel bewaard mag worden.
export async function GET(request: NextRequest) {
  if (!(await rol())) return new NextResponse("Niet ingelogd", { status: 401 })
  const state = `drive.${crypto.randomUUID()}`
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth")
  url.search = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID ?? "",
    redirect_uri: new URL("/api/auth/callback/google", request.nextUrl.origin).toString(),
    response_type: "code",
    scope: `openid email ${DRIVE_RECHT}`,
    access_type: "offline",
    prompt: "consent",
    login_hint: toegestaan(),
    state,
  }).toString()
  const res = NextResponse.redirect(url)
  const opties = { httpOnly: true, secure: true, sameSite: "lax" as const, path: "/api", maxAge: 600 }
  res.cookies.set("gronn-state", state, opties)
  res.cookies.set("gronn-terug", "/dashboard/drive", opties)
  return res
}
