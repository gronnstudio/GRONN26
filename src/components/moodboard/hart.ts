import { omvang } from "./beeld"
import type { Notitie, Stuk } from "./bewaar"
import { blok, metNotities, raster, TUSSEN, zichtbaar, type Vlak } from "./raster"

// Eén woord in het midden, de foto's in groepjes eromheen (Nick, 30 dec 2026: "een soort brein,
// codewoord of iets"; "kijk naar miro, naar prezi, notion"). Puur rekenen, zonder scherm.

const GAT = 90
const HOOG = 240

export const isHart = (s: Stuk): s is Notitie & { rol: "hart" } => s.soort === "notitie" && s.rol === "hart"
export const isGroep = (s: Stuk): s is Notitie & { rol: "groep" } => s.soort === "notitie" && s.rol === "groep"
export const heeftHart = (l: Stuk[]) => l.some(isHart)

/** De letters van het kernwoord: zo groot als in de cirkel past. */
export const hartLetter = (tekst: string, maat: number) => Math.min(maat / 5, Math.floor(maat / (0.8 * Math.max(5, ...tekst.split(/\s+/).map((w) => w.length)))))

/** De naam van de groep met wat erbij hoort. Een lege groep houdt ruimte om iets op te laten vallen. */
export function groepVlak(l: Stuk[], g: Stuk) {
  const o = omvang([g, ...l.filter((s) => s.soort !== "notitie" && s.groep === g.id)])
  return { ...o, h: Math.max(o.h, g.h + 144) }
}

function leg(l: Stuk[], breed: number, smal: boolean): Stuk[] {
  const hart = l.find(isHart)!
  const groepen = l.filter(isGroep)
  const fotos = l.filter((s) => s.soort !== "notitie")
  const plek = new Map<string, Stuk>()
  // op een smal scherm staat het woord erboven, en zijn woord en namen groter om leesbaar te blijven
  const HART = smal ? 640 : 420
  const KOP = smal ? 120 : 56
  /** Een groepje op zijn eigen plek; links van het hart ligt het tegen de rechterkant aan. */
  const rijenVoor = (f: Stuk[], b: number, hoog: number) => Math.min(f.length, Math.max(1, Math.round((f.reduce((t, s) => t + s.b / s.h, 0) * hoog) / b)))
  const zet = (f: Stuk[], b: number, hoog: number) => {
    if (!f.length) return { stukken: [] as Stuk[], b, h: 144 }
    const n = rijenVoor(f, b, hoog)
    // een paar foto's worden niet groter dan de rest
    const past = n > 1 ? b : Math.min(b, hoog * 1.3 * f.reduce((t, s) => t + s.b / s.h, 0) + TUSSEN * (f.length - 1))
    const { plek: p, onder } = blok(f, n, past)
    return { stukken: [...p.values()], b: past, h: onder - TUSSEN }
  }
  const kolommen = [0, 1].map((kant) => groepen.filter((_, i) => i % 2 === kant).map((g) => ({ g, ...zet(fotos.filter((s) => s.groep === g.id), breed, HOOG) })))
  const hoogte = kolommen.map((k) => k.reduce((t, c) => t + KOP + c.h + GAT, -GAT))
  const midden = smal ? TUSSEN * 2 : HART + GAT * 2
  let onder = HART / 2
  kolommen.forEach((k, kant) => {
    let y = smal ? HART / 2 + GAT / 2 : -hoogte[kant] / 2
    for (const c of k) {
      const x = kant ? midden / 2 : -midden / 2 - c.b
      plek.set(c.g.id, { ...c.g, x, y, b: c.b, h: KOP - 8 })
      for (const s of c.stukken) plek.set(s.id, { ...s, x: s.x + x, y: s.y + y + KOP })
      y += KOP + c.h + GAT
    }
    onder = Math.max(onder, y - GAT)
  })
  plek.set(hart.id, { ...hart, x: -HART / 2, y: -HART / 2, b: HART, h: HART })
  // wat nog geen groep heeft ligt klaar onder de rest
  const totaal = breed * 2 + midden
  const over = zet(fotos.filter((s) => !plek.has(s.id)), totaal, 180)
  for (const s of over.stukken) plek.set(s.id, { ...s, x: s.x - over.b / 2, y: s.y + onder + GAT })
  if (over.stukken.length) onder += GAT + over.h
  return metNotities(l, plek, { x: -totaal / 2, y: onder + GAT / 2, breed: totaal })
}

/** De verdeling rond het kernwoord die in dit vlak het meeste beeld laat zien; zonder kernwoord het gewone raster. */
export function schik(l: Stuk[], v: Vlak): Stuk[] {
  if (!heeftHart(l)) return raster(l, v)
  return Array.from({ length: 24 }, (_, i) => leg(l, 340 + i * 60, v.b < 600)).reduce((a, b) => (maat(b, v) > maat(a, v) ? b : a))
}
const maat = (l: Stuk[], v: Vlak) => zichtbaar(l, v) || 1 / omvang(l).b

/** De lijnen van het kernwoord naar elke groep, voor het scherm en voor de afbeelding. */
export function lijnen(l: Stuk[]) {
  const hart = l.find(isHart)
  if (!hart) return []
  const hx = hart.x + hart.b / 2
  const hy = hart.y + hart.b / 2
  return l.filter(isGroep).map((g) => {
    const links = g.x + g.b / 2 < hx
    const x = links ? g.x + g.b + 14 : g.x - 14
    const y = g.y + g.h / 2
    // staan de groepen onder het woord, dan is er geen ruimte voor een lijn
    const vrij = Math.abs(x - hx) > hart.b / 2
    return { id: g.id, links, d: !vrij ? "" : `M${hx} ${hy}C${(hx + x) / 2} ${hy} ${(hx + x) / 2} ${y} ${x} ${y}` }
  })
}
