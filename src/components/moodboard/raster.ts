import { omvang } from "./beeld"
import type { Stuk } from "./bewaar"

// Alles vanzelf netjes in een raster (Nick, 30 dec 2026: "ook als klant alles op een hoop gooit").
// Rijen die allemaal even breed zijn, elke foto heel in beeld, en zoveel rijen dat alles zo groot
// mogelijk op het canvas past. Puur rekenen, zonder scherm.

const HOOG = 240
export const TUSSEN = 20
export type Vlak = { b: number; h: number }

const losVan = (l: Stuk[]) => l.filter((s) => s.soort !== "notitie")
/** Hoeveel beeld je ziet als alles in dit vlak moet passen. */
export const zichtbaar = (l: Stuk[], v: Vlak) => {
  const o = omvang(l)
  return losVan(l).reduce((t, s) => t + s.b * s.h, 0) * Math.min(v.b / o.b, v.h / o.h) ** 2
}

/** Verdeelt de foto's op volgorde over n rijen die samen zo gelijk mogelijk zijn. */
function rijen(vorm: number[], n: number): number[] {
  const som = [0]
  for (const a of vorm) som.push(som[som.length - 1] + a)
  const doel = som[vorm.length] / n
  let beste = som.map((s) => (s - doel) ** 2)
  const terug: number[][] = []
  for (let r = 1; r < n; r++) {
    const van: number[] = []
    beste = som.map((s, tot) => {
      let min = Infinity
      for (let i = r; i < tot; i++) {
        const k = beste[i] + (s - som[i] - doel) ** 2
        if (k < min) [min, van[tot]] = [k, i]
      }
      return min
    })
    terug.push(van)
  }
  const uit = [vorm.length]
  for (const van of terug.reverse()) uit.unshift(van[uit[0]])
  return uit
}

/** Foto's in n rijen die precies `breed` zijn. `onder` is waar het volgende mag beginnen. */
export function blok(fotos: Stuk[], n: number, breed: number) {
  const vorm = fotos.map((s) => s.b / s.h)
  const plek = new Map<string, Stuk>()
  let y = 0
  let van = 0
  for (const tot of rijen(vorm, n)) {
    const h = (breed - TUSSEN * (tot - van - 1)) / vorm.slice(van, tot).reduce((t, a) => t + a, 0)
    let x = 0
    for (let i = van; i < tot; i++) {
      plek.set(fotos[i].id, { ...fotos[i], x, y, b: vorm[i] * h, h })
      x += vorm[i] * h + TUSSEN
    }
    y += h + TUSSEN
    van = tot
  }
  return { plek, onder: y }
}

function leg(stukken: Stuk[], n: number): Stuk[] {
  const fotos = losVan(stukken)
  const breed = Math.round((HOOG * fotos.reduce((t, s) => t + s.b / s.h, 0)) / n + (TUSSEN * (fotos.length - n)) / n)
  const { plek, onder } = blok(fotos, n, breed)
  return metNotities(stukken, plek, { x: 0, y: onder, breed })
}

/** Zet elk stuk op zijn plek uit `plek` en legt de notities erbij. */
export function metNotities(stukken: Stuk[], plek: Map<string, Stuk>, { x: x0, y, breed }: { x: number; y: number; breed: number }): Stuk[] {
  const fotos = losVan(stukken)
  // Een notitie op een foto gaat met die foto mee; de andere komen eronder te liggen.
  let x = x0
  let hoogste = 0
  return stukken.map((s) => {
    if (s.soort !== "notitie" || s.rol) return plek.get(s.id) ?? s
    const hoog = Math.max(s.h, Math.ceil((s.tekst.length * 10) / Math.max(40, s.b - 32)) * 26 + 32)
    const mx = s.x + s.b / 2
    const my = s.y + hoog / 2
    const op = fotos.findLast((f) => mx > f.x && mx < f.x + f.b && my > f.y && my < f.y + f.h)
    if (op) {
      const p = plek.get(op.id)!
      return { ...s, x: p.x + ((s.x - op.x) / op.b) * p.b, y: p.y + ((s.y - op.y) / op.h) * p.h }
    }
    if (x > x0 && x + s.b > x0 + breed) {
      x = x0
      y += hoogste + TUSSEN
      hoogste = 0
    }
    const uit = { ...s, x, y }
    x += s.b + TUSSEN
    hoogste = Math.max(hoogste, hoog)
    return uit
  })
}

/** Het raster dat in dit vlak het meeste beeld laat zien. Met alleen notities blijft alles liggen. */
export function raster(stukken: Stuk[], v: Vlak): Stuk[] {
  const n = losVan(stukken).length
  if (!n) return stukken
  return Array.from({ length: n }, (_, i) => leg(stukken, i + 1)).reduce((a, b) => (zichtbaar(b, v) > zichtbaar(a, v) ? b : a))
}

/** Ligt het nog zoals het raster het neerlegde? Dan mag een nieuwe foto alles opnieuw verdelen. */
export function isRaster(stukken: Stuk[]): boolean {
  const fotos = losVan(stukken)
  return fotos.some((_, i) => leg(fotos, i + 1).every((p, j) => Math.abs(p.x - fotos[j].x) < 2 && Math.abs(p.y - fotos[j].y) < 2 && Math.abs(p.b - fotos[j].b) < 2))
}

/** Niet te bekijken: foto's liggen over elkaar heen, of zo uit elkaar dat alles een postzegel wordt. */
export function isHoop(stukken: Stuk[], v: Vlak): boolean {
  const fotos = losVan(stukken)
  if (fotos.length < 3) return false
  let bedekt = 0
  fotos.forEach((a, i) => {
    const over = fotos.slice(i + 1).map((c) => Math.max(0, Math.min(a.x + a.b, c.x + c.b) - Math.max(a.x, c.x)) * Math.max(0, Math.min(a.y + a.h, c.y + c.h) - Math.max(a.y, c.y)))
    bedekt += Math.min(1, Math.max(0, ...over) / (a.b * a.h))
  })
  return bedekt / fotos.length > 0.3 || zichtbaar(stukken, v) < 0.35 * zichtbaar(raster(stukken, v), v)
}
