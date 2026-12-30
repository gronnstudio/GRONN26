// De montage van een post (eigenaar, 30 dec 2026: "ik wil alles in hetzelfde studio blad kunnen
// doen"): een lijst beelden op volgorde. De browser maakt er de video of de carrousel van
// (src/app/dashboard/studio/[id]/maken.ts). Dit bestand werkt in de browser en op de server.

export type Beeld = {
  id: string
  /** een beeld met alleen tekst heeft geen bestand */
  soort: "video" | "foto" | "tekst"
  pad: string
  /** in seconden; bij een foto of tekst loopt het van 0 tot hoe lang hij blijft staan. Een video met tot 0 loopt door tot het einde. */
  van: number
  tot: number
  tekst: string
}
export type Montage = { beelden: Beeld[]; geluid: boolean; /** wat er gemaakt is, onder media/ */ klaar: string[] }

export const MAX_BEELDEN = 20
export const MAX_KIJK = 20
export const STIL = 3
export const legeMontage = (): Montage => ({ beelden: [], geluid: true, klaar: [] })
export const isVideo = (pad: string) => /\.(mp4|mov|webm|m4v)$/i.test(pad)
export const lengte = (b: Beeld[]) => b.reduce((s, x) => s + Math.max(0, x.tot - x.van), 0)
export const mediaPad = (pad: string) => pad.startsWith("media/") && !pad.includes("..") && pad.length < 400

/** Eén bekeken beeld voor Claude: van welk bestand, op welke seconde, als JPG in base64. */
export type Kijk = { nr: number; tijd: number; jpg: string }
/** Wat Claude van een bestand weet: hoe lang het duurt en wanneer er iets te horen is. */
export type Bestand = { nr: number; soort: "video" | "foto"; pad: string; duur: number; geluid: [number, number][] }

const getal = (x: unknown) => (Number.isFinite(Number(x)) ? Math.min(3600, Math.max(0, Math.round(Number(x) * 100) / 100)) : 0)

/** Invoer van buiten (de browser of Claude) wordt hier een geldige lijst. */
export function schoonBeelden(ruw: unknown): Beeld[] {
  if (!Array.isArray(ruw)) return []
  return ruw.slice(0, MAX_BEELDEN).flatMap((r): Beeld[] => {
    const x = (r ?? {}) as Record<string, unknown>
    const pad = String(x.pad ?? "")
    const soort = x.soort === "tekst" ? "tekst" : mediaPad(pad) ? (isVideo(pad) ? "video" : "foto") : null
    if (!soort) return []
    const van = soort === "video" ? getal(x.van) : 0
    const tot = getal(x.tot)
    return [{ id: String(x.id ?? "").slice(0, 40), soort, pad: soort === "tekst" ? "" : pad, van, tot: tot > van ? tot : soort === "video" ? 0 : STIL, tekst: String(x.tekst ?? "").trim().slice(0, 300) }]
  })
}
