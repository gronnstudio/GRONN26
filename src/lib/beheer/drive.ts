import "server-only"
import { leesJson, schrijfJson } from "@/lib/crm/opslag"
import { DRIVE_RECHT, driveVraag, type DriveBestand } from "@/lib/crm/drive"

// Google Drive in het dashboard (Nick, 31 dec 2026: "alles wat we nu in Drive hebben staan, wil ik
// ook via het dashboard zichtbaar maken"). Eén keer toestaan met de bestaande Google-inlog; de
// sleutel die Google dan geeft staat versleuteld (AES-GCM, met AUTH_SECRET) in de privé opslag.

const PAD = "dashboard/drive-sleutel.json"
/** Lokaal en in tests kan een nagemaakte Google meelopen; op Vercel nooit. */
const nep = () => (process.env.CRM_LOKAAL === "1" && process.env.VERCEL !== "1" ? process.env.GOOGLE_NEP : undefined)

export const googleToken = () => `${nep() ?? "https://oauth2.googleapis.com"}/token`

const sleutel = async () =>
  crypto.subtle.importKey("raw", await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${process.env.AUTH_SECRET}:drive`)), "AES-GCM", false, ["encrypt", "decrypt"])

/** Na het toestaan bij Google. Zonder het leesrecht of zonder sleutel is er niets gekoppeld. */
export async function bewaarDrive(t: { refresh_token?: string; scope?: string }): Promise<boolean> {
  if (!t.refresh_token || !t.scope?.split(" ").includes(DRIVE_RECHT)) return false
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const dicht = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await sleutel(), new TextEncoder().encode(t.refresh_token))
  await schrijfJson(PAD, { iv: Buffer.from(iv).toString("base64"), dicht: Buffer.from(dicht).toString("base64") })
  return true
}

async function toegang(): Promise<string | null> {
  const s = await leesJson<{ iv: string; dicht: string } | null>(PAD, () => null)
  if (!s) return null
  const refresh = await crypto.subtle
    .decrypt({ name: "AES-GCM", iv: Buffer.from(s.iv, "base64") }, await sleutel(), Buffer.from(s.dicht, "base64"))
    .then((b) => new TextDecoder().decode(b))
    .catch(() => null)
  if (!refresh) return null
  const r = await fetch(googleToken(), {
    method: "POST",
    cache: "no-store",
    body: new URLSearchParams({ client_id: process.env.GOOGLE_CLIENT_ID ?? "", client_secret: process.env.GOOGLE_CLIENT_SECRET ?? "", refresh_token: refresh, grant_type: "refresh_token" }),
  })
  // 400: Nick heeft de toegang bij Google ingetrokken of hij is verlopen. Opnieuw koppelen.
  if (r.status === 400) return null
  if (!r.ok) throw new Error("Google antwoordt niet")
  return ((await r.json()) as { access_token?: string }).access_token ?? null
}

export type DriveBlik =
  | { stand: "los" }
  | { stand: "uit"; aanzetten?: string }
  | { stand: "fout" }
  | { stand: "goed"; pad: { id: string; naam: string }[]; bestanden: DriveBestand[]; meer: boolean }

class Uit extends Error {
  constructor(readonly aanzetten?: string) {
    super("Drive staat uit bij Google")
  }
}

async function haal<T>(token: string, pad: string, vraag: Record<string, string>): Promise<T> {
  const r = await fetch(`${nep() ?? "https://www.googleapis.com"}/drive/v3/${pad}?${new URLSearchParams(vraag)}`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" })
  if (r.ok) return (await r.json()) as T
  const tekst = await r.text()
  if (r.status === 403 && /accessNotConfigured|SERVICE_DISABLED/.test(tekst)) throw new Uit(tekst.match(/https:\/\/console\.[\w.-]+\/[^\s"\\]+/)?.[0])
  throw new Error(`Drive ${r.status}`)
}

/** De mappen boven deze map, van buiten naar binnen. */
async function kruimels(token: string, map: string) {
  const pad: { id: string; naam: string }[] = []
  for (let id: string | undefined = map; id && id !== "root" && pad.length < 12; ) {
    const m: { id: string; name: string; parents?: string[] } = await haal(token, `files/${id}`, { fields: "id,name,parents" })
    // De bovenste map heeft geen ouder: dat is Mijn Drive zelf.
    if (!m.parents?.length) break
    pad.unshift({ id: m.id, naam: m.name })
    id = m.parents[0]
  }
  return pad
}

export async function kijkInDrive(map: string, zoek: string): Promise<DriveBlik> {
  try {
    const token = await toegang()
    if (!token) return { stand: "los" }
    const [lijst, pad] = await Promise.all([
      haal<{ files: DriveBestand[]; nextPageToken?: string }>(token, "files", {
        q: driveVraag(map, zoek),
        orderBy: zoek ? "folder,modifiedTime desc" : "folder,name_natural",
        pageSize: "200",
        fields: "nextPageToken,files(id,name,mimeType,modifiedTime,webViewLink)",
      }),
      zoek ? [] : kruimels(token, map),
    ])
    return { stand: "goed", pad, bestanden: lijst.files, meer: !!lijst.nextPageToken }
  } catch (fout) {
    return fout instanceof Uit ? { stand: "uit", aanzetten: fout.aanzetten } : { stand: "fout" }
  }
}
