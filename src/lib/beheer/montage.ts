// De montage van een post (eigenaar, 30 dec 2026: "ik wil alles in hetzelfde studio blad kunnen
// doen"): een lijst beelden op volgorde. De browser maakt er de video of de carrousel van
// (src/app/dashboard/studio/[id]/maken.ts). Dit bestand werkt in de browser en op de server.

import type { Soort } from "./instagram-cijfers"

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
/** Waar het midden van Nicks gezicht zit, als deel van de breedte en de hoogte. */
export type Gezicht = { x: number; y: number }
/** Op dit deel van de hoogte staat zijn gezicht, op elk beeld (eigenaar, 30 dec 2026). De tekst komt eronder. */
const GEZICHT_OP = 0.3

/** Welk stuk van het beeld het vak vult: gezicht op vaste hoogte, zo nodig iets ingezoomd, nooit buiten het beeld. */
export function uitsnede(breed: number, hoog: number, b: number, h: number, g?: Gezicht | null) {
  const vul = Math.max(b / breed, h / hoog)
  // Zit het gezicht te dicht op een rand om te schuiven, dan helpt inzoomen, tot 1,8 keer.
  const s = g ? Math.min(vul * 1.8, Math.max(vul, (GEZICHT_OP * h) / (g.y * hoog || 1), ((1 - GEZICHT_OP) * h) / ((1 - g.y) * hoog || 1))) : vul
  const width = b / s
  const height = h / s
  const klem = (n: number, max: number) => Math.min(Math.max(0, n), Math.max(0, max))
  return {
    left: klem(g ? g.x * breed - width / 2 : (breed - width) / 2, breed - width),
    // Zonder gezicht blijft er boven meer staan dan onder: hoofden zitten bijna altijd boven.
    top: klem(g ? g.y * hoog - GEZICHT_OP * height : (hoog - height) / 4, hoog - height),
    width,
    height,
  }
}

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

/** Eén foto heeft geen script en één opname; de opening is de tekst op de foto. En nergens "Beeld 1:" voor een regel. */
export function passend(vorm: Soort, t: { script: string; opnames: string }) {
  const kaal = (x: string) => x.replace(/^[ \t]*(?:[-*•][ \t]*)?(?:beeld|slide|foto|shot|kaart)[ \t]*\d+[ \t]*(?:\([^)\n]*\)[ \t]*)?[:.)–—-][ \t]*/gim, "")
  return vorm === "Foto" ? { script: "", opnames: kaal(t.opnames).trim().split("\n")[0] } : { script: kaal(t.script), opnames: kaal(t.opnames) }
}

/** De montage in een andere vorm: dezelfde opnames, met de nieuwe tekst op volgorde erop. */
export function montageVoor(vorm: Soort, m: Montage, hook: string, script: string): Montage {
  const tekst = vorm === "Foto" ? [hook] : [hook, ...script.split("\n")].map((t) => t.trim()).filter(Boolean)
  const beelden = vorm === "Foto" ? m.beelden.filter((b) => b.pad).slice(0, 1) : m.beelden
  return { ...m, klaar: [], beelden: beelden.map((b, i) => ({ ...b, tekst: (tekst[i] ?? "").slice(0, 300) })).filter((b) => b.pad || b.tekst) }
}
