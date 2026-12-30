import "server-only"
import { leesJson, schrijfJson } from "./opslag"
import { leesIcs, type Afspraak } from "./ics"

// De agenda van Nicks telefoon in het dashboard (30 dec 2026). Alleen lezen, via de link die iCloud, Google
// of Outlook zelf geeft. De links staan in de privé-opslag. De afspraken worden nergens bewaard en gaan
// niet mee naar Claude of naar de agendalink: het is zijn privéagenda.
const PAD = "dashboard/telefoon-agenda.json"
const HOSTS = /(^|\.)icloud\.com$|^calendar\.google\.com$|^outlook\.(office365|office|live)\.com$/
const VIJF_MINUTEN = 5 * 60_000

export const leesLinks = async () => (await leesJson<{ links: string[] }>(PAD, () => ({ links: [] }))).links

function agendaUrl(link: string) {
  try {
    const u = new URL(link.trim().replace(/^webcal:/i, "https:"))
    if (process.env.CRM_LOKAAL === "1" && u.hostname === "localhost") return new URL(u.href.replace(/^https:/, "http:"))
    return u.protocol === "https:" && !u.port && HOSTS.test(u.hostname) ? u : undefined
  } catch {}
}

const bewaard = new Map<string, { om: number; tekst: string }>()

async function haal(link: string): Promise<string> {
  const oud = bewaard.get(link)
  if (oud && Date.now() - oud.om < VIJF_MINUTEN) return oud.tekst
  let u = agendaUrl(link)
  // Zelf omleidingen volgen, zodat we nooit buiten de bekende agenda's komen.
  for (let i = 0; u && i < 4; i++) {
    const r = await fetch(u, { redirect: "manual", cache: "no-store", signal: AbortSignal.timeout(5000) })
    const naar = r.status >= 300 && r.status < 400 && r.headers.get("location")
    if (naar) {
      u = agendaUrl(new URL(naar, u).href)
      continue
    }
    const tekst = r.ok ? await r.text() : ""
    if (!tekst.includes("BEGIN:VCALENDAR")) break
    bewaard.set(link, { om: Date.now(), tekst })
    return tekst
  }
  throw new Error("Geen agenda op deze link")
}

/** `mis`: minstens één agenda was niet te lezen. Dat zeggen we, anders lijkt een dag onterecht vrij. */
export async function telefoonAgenda(van: string, tot: string): Promise<{ punten: Afspraak[]; aantal: number; mis: boolean }> {
  const links = await leesLinks()
  const alles = await Promise.allSettled(links.map(async (l, i) => leesIcs(await haal(l), van, tot).map((a) => ({ ...a, id: `${i}-${a.id}` }))))
  return { punten: alles.flatMap((r) => (r.status === "fulfilled" ? r.value : [])), aantal: links.length, mis: alles.some((r) => r.status === "rejected") }
}

/** Bewaart alleen links die ook echt een agenda geven. Geeft een zin terug als het niet kan. */
export async function zetLinks(tekst: string): Promise<string | void> {
  const links = [...new Set(tekst.split(/\s+/).filter(Boolean))].slice(0, 6)
  if (links.some((l) => !agendaUrl(l))) return "Dit is geen agendalink. Hij begint met webcal:// of https:// en komt van iCloud, Google of Outlook."
  const proef = await Promise.allSettled(links.map(haal))
  if (proef.some((p) => p.status === "rejected")) return "Op deze link staat geen agenda. Staat Openbare agenda aan op je iPhone?"
  await schrijfJson(PAD, { links })
}
