import type { Mail } from "./bevestiging"
import { BUSINESS } from "./business"

// Mail versturen via Resend (Nick, 28 dec 2026). Geen SDK, één fetch-aanroep, net
// als mollie.ts. Zonder RESEND_API_KEY gaat er niets uit.

export const mailAan = () => Boolean(process.env.RESEND_API_KEY)

const bijlage = (filename: string) => ({ filename, path: `https://gronn.studio/documenten/${filename}` })

export const AFZENDER = `Nick van ${BUSINESS.name} <${BUSINESS.email}>`

/** `sleutel` voorkomt dubbele mail: Resend verstuurt dezelfde sleutel binnen 24 uur één keer. */
export async function stuurMail(m: Mail, sleutel: string, bijlagen: string[] = []) {
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json", "Idempotency-Key": sleutel },
    body: JSON.stringify({
      from: AFZENDER,
      to: [m.aan],
      reply_to: BUSINESS.email,
      subject: m.onderwerp,
      html: m.html,
      text: m.tekst,
      attachments: bijlagen.map(bijlage),
    }),
  })
  // Alleen de status: de foutmelding van Resend kan het e-mailadres bevatten.
  if (!r.ok) throw new Error(`Resend ${r.status}`)
}

/** Na betalen: met de voorwaarden en het herroepingsformulier, zoals de voorwaarden beloven. */
export const stuurBevestiging = (m: Mail, sleutel: string) =>
  stuurMail(m, sleutel, ["GRONN-algemene-voorwaarden-particulier.pdf", "GRONN-modelformulier-herroeping.pdf"])
