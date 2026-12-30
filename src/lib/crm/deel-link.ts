import "server-only"
import { createHmac, timingSafeEqual } from "node:crypto"

// Een tijdelijke openbare link naar één bestand uit Media, zodat Metricool het beeld van een
// ingeplande post kan ophalen. De bestanden zelf blijven privé (Vercel Blob, access private):
// de link werkt alleen voor dit bestand, tot een vast moment, en is niet te raden.

const teken = (pad: string, tot: number) => {
  const geheim = process.env.AUTH_SECRET
  if (!geheim) throw new Error("AUTH_SECRET ontbreekt")
  return createHmac("sha256", geheim).update(`deel-link\n${tot}\n${pad}`).digest("base64url")
}

/** Het adres eindigt op de bestandsnaam: Metricool leest daaraan of het een foto of video is. */
export const deelLink = (pad: string, tot: number) => `/api/deel/${tot}/${teken(pad, tot)}/${pad.split("/").map(encodeURIComponent).join("/")}`

export function deelMag(pad: string, tot: number, gegeven: string) {
  if (!pad.startsWith("media/") || pad.includes("..") || !Number.isSafeInteger(tot) || tot < Date.now()) return false
  const a = Buffer.from(teken(pad, tot))
  const b = Buffer.from(gegeven)
  return a.length === b.length && timingSafeEqual(a, b)
}
