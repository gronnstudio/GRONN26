import "server-only"
import { createHash, createHmac, timingSafeEqual } from "node:crypto"
import { BUSINESS } from "@/lib/business"

// Een kennismaking als agenda-uitnodiging (Nick, 11 dec 2026: "Maak een ics kaart bij kennismaken
// die ik kan delen via whatsapp"). Nick vult in het dashboard datum, tijd en plaats in en krijgt
// een link gronn.studio/afspraak/<code>. De code is de afspraak zelf plus een handtekening uit
// AUTH_SECRET: alleen het dashboard kan een geldige link maken, dus niemand anders kan op
// gronn.studio een nep-uitnodiging zetten. Geen opslag, niets om op te ruimen.

export type Afspraak = { datum: string; tijd: string; duur: number; plaats: string }

export const DUREN = [30, 45, 60, 90] as const
const MAX_PLAATS = 80

const b64 = (s: string) => Buffer.from(s, "utf8").toString("base64url")
const uitB64 = (s: string) => Buffer.from(s, "base64url").toString("utf8")

function handtekening(inhoud: string) {
  const geheim = process.env.AUTH_SECRET ?? ""
  if (geheim.length < 16) return ""
  return createHmac("sha256", geheim).update(`gronn-afspraak-v1:${inhoud}`).digest("base64url").slice(0, 16)
}

/** Controleert en normaliseert wat Nick invult; null als iets niet klopt. */
export function geldig(a: { datum?: string; tijd?: string; duur?: string | number; plaats?: string }): Afspraak | null {
  const datum = a.datum ?? ""
  const tijd = a.tijd ?? ""
  const duur = Number(a.duur)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(datum) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(tijd)) return null
  if (Number.isNaN(new Date(`${datum}T12:00:00Z`).getTime())) return null
  if (!(DUREN as readonly number[]).includes(duur)) return null
  const plaats = [...(a.plaats ?? "").replace(/\s+/g, " ").trim()].slice(0, MAX_PLAATS).join("")
  return { datum, tijd, duur, plaats }
}

export function maakCode(a: Afspraak) {
  const inhoud = b64([a.datum, a.tijd, a.duur, a.plaats].join("|"))
  const sig = handtekening(inhoud)
  return sig ? `${inhoud}.${sig}` : ""
}

export function leesCode(code: string): Afspraak | null {
  const [inhoud, sig, rest] = code.split(".")
  if (!inhoud || !sig || rest !== undefined || code.length > 1000) return null
  const goed = Buffer.from(handtekening(inhoud))
  const gegeven = Buffer.from(sig)
  if (!goed.length || gegeven.length !== goed.length || !timingSafeEqual(gegeven, goed)) return null
  const [datum, tijd, duur, ...plaats] = uitB64(inhoud).split("|")
  return geldig({ datum, tijd, duur, plaats: plaats.join("|") })
}

/** Lokale tijd in Nederland naar een UTC-moment, ook rond de wissel van zomer- naar wintertijd. */
export function naarUtc(datum: string, tijd: string) {
  const gok = new Date(`${datum}T${tijd}:00Z`)
  const deel = (d: Date) => Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Amsterdam", hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(d).map((p) => [p.type, p.value]))
  // Het verschil met UTC op een moment; twee keer, zodat ook een tijd vlak na de wissel klopt.
  const verschil = (d: Date) => { const p = deel(d); return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute) - d.getTime() }
  const eerste = new Date(gok.getTime() - verschil(gok))
  return new Date(gok.getTime() - verschil(eerste))
}

export const TITEL = `Kennismaking met ${BUSINESS.owner.given} (${BUSINESS.name})`
export const plaatsOf = (a: Afspraak) => a.plaats || "Bij jou thuis"
const uitleg = () => `We kijken samen naar je vijver of tuin. Verzetten of een vraag? App of mail ${BUSINESS.owner.given}: ${BUSINESS.whatsapp} of ${BUSINESS.email}.`

export function tijden(a: Afspraak) {
  const van = naarUtc(a.datum, a.tijd)
  return { van, tot: new Date(van.getTime() + a.duur * 60_000) }
}

const stempel = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "")

export function icsBestand(a: Afspraak, code: string) {
  const { van, tot } = tijden(a)
  const esc = (x: string) => x.replace(/[\\;,]/g, (m) => `\\${m}`).replace(/\n/g, "\\n")
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//GRONN Studio//Afspraak//NL", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${createHash("sha256").update(code).digest("hex").slice(0, 24)}@gronn.studio`,
    `DTSTAMP:${stempel(new Date())}`,
    `DTSTART:${stempel(van)}`,
    `DTEND:${stempel(tot)}`,
    `SUMMARY:${esc(TITEL)}`,
    `LOCATION:${esc(plaatsOf(a))}`,
    `DESCRIPTION:${esc(uitleg())}`,
    "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${esc(TITEL)}`, "TRIGGER:-PT1H", "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ].map(vouw).join("\r\n") + "\r\n"
}

// RFC 5545: een regel is hoogstens 75 bytes; daarna verder op een nieuwe regel die met een spatie begint.
function vouw(regel: string) {
  const delen: string[] = []
  let huidig = ""
  for (const teken of regel) {
    const max = delen.length ? 74 : 75
    if (Buffer.byteLength(huidig + teken) > max) { delen.push(huidig); huidig = "" }
    huidig += teken
  }
  delen.push(huidig)
  return delen.join("\r\n ")
}

export function googleAgenda(a: Afspraak) {
  const { van, tot } = tijden(a)
  const q = new URLSearchParams({ action: "TEMPLATE", text: TITEL, dates: `${stempel(van)}/${stempel(tot)}`, location: plaatsOf(a), details: uitleg() })
  return `https://calendar.google.com/calendar/render?${q}`
}

/** "dinsdag 15 december, 10:00" */
export const wanneer = (a: Afspraak) =>
  `${new Date(`${a.datum}T12:00:00Z`).toLocaleDateString("nl-NL", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" })}, ${a.tijd}`
