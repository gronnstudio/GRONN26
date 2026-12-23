import type { Mix } from "@/components/landschap/klank"
import { meng } from "@/components/landschap/klank"

// De cameravlucht door de tuin uit Blender (scripts/blender-tuin) als losse beelden op een canvas.
// Scrollen kiest het moment; tussen twee beelden vloeit het over. Op een iPhone loopt dit rustiger
// dan een video die mee moet spoelen. In het geheugen staan alleen de beelden rond het moment.

/** map, aantal beelden en de tijd ertussen, gelijk aan de render */
export type Film = { map: string; aantal: number; stap: number }
const RUIMTE = 12

/** scrollweg in schermen → moment in de vlucht: kuil, water stijgt, onder water, avond */
const WEG: [number, number][] = [[0, 0], [2.9, 1.5], [5.9, 1.9], [8.3, 2.5], [10.6, 6.2], [11.3, 7.7], [13.6, 11.2], [14.3, 12.4], [15.9, 16.5]]
const KLANK: [number, Mix][] = [[2.2, [0.4, 0, 0, 0]], [6.3, [0.3, 0.7, 0, 0]], [6.9, [0, 0, 0.9, 0]], [11.2, [0, 0, 0.9, 0]], [11.9, [0, 0.4, 0, 0.8]]]

function tussen<T>(rij: [number, T][], x: number, mix: (a: T, b: T, m: number) => T) {
  const i = rij.findIndex((r) => r[0] > x)
  if (i === 0) return rij[0][1]
  if (i < 0) return rij[rij.length - 1][1]
  const [a, b] = [rij[i - 1], rij[i]]
  return mix(a[1], b[1], (x - a[0]) / (b[0] - a[0]))
}
export const momentBij = (p: number) => tussen(WEG, p, (a, b, m) => a + (b - a) * m)
export const klankBij = (t: number) => tussen(KLANK, t, meng)

export function maakVlucht(doek: HTMLCanvasElement, telefoon: boolean, { map, aantal: AANTAL, stap: STAP }: Film = { map: `/tuinvlucht/${telefoon ? "s" : "b"}/`, aantal: 166, stap: 0.1 }) {
  const ctx = doek.getContext("2d", { alpha: false })
  if (!ctx) return
  const bestanden: (Blob | undefined)[] = Array(AANTAL)
  const beelden = new Map<number, ImageBitmap>()
  const bezig = new Set<number>()
  let weg = false, laatst = "", midden = 0

  const haal = async (i: number) => {
    const r = await fetch(`${map}${String(i).padStart(3, "0")}.webp`)
    if (r.ok) bestanden[i] = await r.blob()
  }
  const pak = async (i: number) => {
    bezig.add(i)
    try {
      const b = await createImageBitmap(bestanden[i]!)
      if (weg || Math.abs(i - midden) > RUIMTE + 4) b.close()
      else beelden.set(i, b)
    } catch {} finally { bezig.delete(i) }
  }
  /** het dichtstbijzijnde beeld dat al klaarstaat */
  const bij = (i: number) => {
    let beste = -1
    for (const k of beelden.keys()) if (beste < 0 || Math.abs(k - i) < Math.abs(beste - i)) beste = k
    return beste
  }
  const zet = (b: ImageBitmap, dekking: number, focus: number) => {
    const s = Math.max(doek.width / b.width, doek.height / b.height)
    ctx.globalAlpha = dekking
    ctx.drawImage(b, Math.min(0, Math.max(doek.width - b.width * s, doek.width / 2 - b.width * s * focus)), (doek.height - b.height * s) / 2, b.width * s, b.height * s)
  }

  return {
    maat(b: number, h: number) { if (doek.width !== b || doek.height !== h) { doek.width = b; doek.height = h; laatst = "" } },
    /** eerst elk vierde beeld (dan kan de poort open), daarna de rest */
    async laad(voortgang: (procent: number) => void) {
      const rij = (r: number[]) => { let n = 0; return Promise.all(Array.from({ length: 6 }, async () => { while (n < r.length && !weg) { const i = r[n++]; await haal(i).catch(() => {}); klaar(r) } })) }
      let af = 0
      const eerst = Array.from({ length: Math.ceil(AANTAL / 4) }, (_, i) => i * 4)
      const klaar = (r: number[]) => { if (r === eerst && !weg) voortgang(Math.round((++af / eerst.length) * 100)) }
      await rij(eerst)
      // daarna steeds het beeld dat het dichtst bij de bezoeker ligt
      const rest = new Set(Array.from({ length: AANTAL }, (_, i) => i).filter((i) => i % 4))
      await Promise.all(Array.from({ length: 6 }, async () => {
        while (rest.size && !weg) {
          let i = -1
          for (const k of rest) if (i < 0 || Math.abs(k - midden) < Math.abs(i - midden)) i = k
          rest.delete(i)
          await haal(i).catch(() => {})
        }
      }))
    },
    /** focus: welk deel van het beeld (0 links, 1 rechts) in het midden komt als de zijkanten eraf vallen */
    teken(t: number, focus = 0.5) {
      const x = Math.min(AANTAL - 1, Math.max(0, t / STAP))
      midden = Math.round(x)
      for (const [k, b] of beelden) if (Math.abs(k - midden) > RUIMTE + 4) { b.close(); beelden.delete(k) }
      for (let d = 0; d <= RUIMTE && bezig.size < 4; d++) for (const i of [midden + d, midden - d]) if (bestanden[i] && !beelden.has(i) && !bezig.has(i)) void pak(i)
      const a = bij(Math.floor(x)), b = bij(Math.ceil(x))
      if (a < 0) return
      const m = a === b ? 0 : Math.min(1, Math.max(0, (x - a) / (b - a)))
      const nu = `${a} ${b} ${m.toFixed(2)} ${focus.toFixed(3)}`
      if (nu === laatst) return
      laatst = nu
      zet(beelden.get(a)!, 1, focus)
      if (m > 0) zet(beelden.get(b)!, m, focus)
    },
    stop() { weg = true; for (const b of beelden.values()) b.close(); beelden.clear() },
  }
}
