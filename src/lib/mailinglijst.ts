import "server-only"
import { createHmac, timingSafeEqual } from "node:crypto"

// De mailinglijst staat in Resend (Nick, 28 dec 2026: alles in Resend, geen MailerLite).
// Een aanmelding wordt nergens bewaard: het adres zit ondertekend in de link van de
// bevestigingsmail en komt pas na die klik op de lijst. Afmelden regelt Resend zelf.

/** De gratis lijst en de lezers van de betaalde maandmail. */
export type Lijst = "Mailinglijst" | "Maandmail"
const UUR = 60 * 60 * 1000
const GELDIG = 7 * 24 * UUR

function teken(inhoud: string) {
  const geheim = process.env.AUTH_SECRET ?? ""
  if (geheim.length < 16) throw new Error("AUTH_SECRET ontbreekt")
  return createHmac("sha256", geheim).update(`gronn-mailinglijst-v1:${inhoud}`).digest("base64url")
}

/** Op het hele uur, zodat hetzelfde adres binnen een uur dezelfde mail (en er dus maar één) krijgt. */
export function maakSleutel(email: string, nu = Date.now()) {
  const inhoud = Buffer.from(JSON.stringify([email, Math.floor(nu / UUR)])).toString("base64url")
  return `${inhoud}.${teken(inhoud)}`
}

/** Het adres uit de link, of null als hij niet klopt of ouder is dan zeven dagen. */
export function leesSleutel(sleutel: string, nu = Date.now()): string | null {
  const [inhoud, hand] = sleutel.split(".")
  if (!inhoud || !hand) return null
  const a = Buffer.from(hand), b = Buffer.from(teken(inhoud))
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null
  const [email, uur] = JSON.parse(Buffer.from(inhoud, "base64url").toString()) as [string, number]
  return nu - uur * UUR > GELDIG ? null : email
}

const resend = (pad: string, method = "GET", body?: unknown) =>
  fetch(`https://api.resend.com${pad}`, {
    method,
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  })

// Alleen de status in de fout: het antwoord van Resend kan het adres bevatten.
async function moet(r: Response, wat: string) {
  if (!r.ok) throw new Error(`Resend ${wat} ${r.status}`)
  return r.json()
}

/** Het id van de lijst in Resend; de eerste keer maken we hem aan. */
export async function lijstId(naam: Lijst = "Mailinglijst"): Promise<string> {
  const { data } = (await moet(await resend("/segments?limit=100"), "lijst")) as { data: { id: string; name: string }[] }
  return data.find((s) => s.name === naam)?.id ?? (await moet(await resend("/segments", "POST", { name: naam }), "lijst maken")).id
}

export async function zetOpLijst(email: string, naam: Lijst = "Mailinglijst") {
  const id = await lijstId(naam)
  const wie = encodeURIComponent(email)
  if ((await resend("/contacts", "POST", { email, unsubscribed: false, segments: [{ id }] })).ok) return
  // Bestaat het adres al, bijvoorbeeld na een eerdere afmelding: opnieuw aanzetten.
  await moet(await resend(`/contacts/${wie}`, "PATCH", { unsubscribed: false }), "contact")
  await moet(await resend(`/contacts/${wie}/segments/${id}`, "POST"), "contact op lijst")
}

/** Een mail aan een hele lijst als concept in Resend. Versturen doet Nick daar zelf. */
export async function maakConcept(naam: Lijst, mail: { onderwerp: string; html: string; tekst: string }, van: string, antwoord: string) {
  await moet(
    await resend("/broadcasts", "POST", { segment_id: await lijstId(naam), name: mail.onderwerp, from: van, reply_to: antwoord, subject: mail.onderwerp, html: mail.html, text: mail.tekst }),
    "concept",
  )
}

export async function haalVanLijst(email: string, naam: Lijst) {
  const r = await resend(`/contacts/${encodeURIComponent(email)}/segments/${await lijstId(naam)}`, "DELETE")
  if (!r.ok && r.status !== 404) throw new Error(`Resend van lijst ${r.status}`)
}
