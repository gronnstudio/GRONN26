import { BUSINESS } from "@/lib/business"
const SITE_URL = "https://gronn.studio"

// De contactkaart (vCard 3.0, RFC 2426), alleen uit business.ts. Een
// waarde die daar niet staat, staat hier ook niet.

export const VCARD_PAD = "/contact.vcf"

/** RFC 2426 §4: komma, puntkomma en backslash ontsnappen. */
const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/,/g, "\\,").replace(/;/g, "\\;").replace(/\n/g, "\\n")

/** RFC 2426 §2.6: regels van hoogstens 75 tekens, vervolg begint met een spatie. */
const vouw = (r: string) => r.match(/.{1,74}/g)!.join("\r\n ")

/** `foto`: een JPEG als base64 (de route leest public/nick/contactfoto.jpg). */
export function bouwVcard(foto?: string): string {
  const b = BUSINESS
  const tel = b.phoneHref.replace(/^tel:/, "")
  const regels = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `N:${esc(b.owner.family)};${esc(b.owner.given)};;;`,
    `FN:${esc(`${b.owner.given} ${b.owner.family}`)}`,
    `ORG:${esc(b.name)}`,
    `TEL;TYPE=WORK,VOICE:${tel}`,
    `EMAIL;TYPE=INTERNET,WORK:${b.email}`,
    `URL:${SITE_URL}`,
    `TITLE:${esc("Vijvers en natuurlijke tuinen")}`,
    ...(foto ? [vouw(`PHOTO;ENCODING=b;TYPE=JPEG:${foto}`)] : []),
  ]
  const a = b.address
  if (a) {
    regels.push(
      `ADR;TYPE=WORK:;;;${esc(a.city)};${esc(a.province)};;${esc(a.country)}`
    )
  }
  regels.push("END:VCARD")
  return regels.join("\r\n") + "\r\n"
}
