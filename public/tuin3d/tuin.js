// GRØNN tuinreis, voorproef. Eén tuin, één model: tekening, kale grond, lijnen, wit en avond
// gebruiken precies dezelfde punten. Het water ligt altijd op WATER en verandert nooit van hoogte.
import * as THREE from "three"
import { maakLeven, bladeren } from "./leven.js"
import { maakKar, ritBij, meerijden } from "./kar.js"

export const WATER = -0.16
const TAU = Math.PI * 2
const { abs, sin, cos, hypot, atan2, max, min, PI } = Math
const klem = (x, a = 0, b = 1) => max(a, min(b, x))
const zacht = (a, b, x) => { const t = klem((x - a) / (b - a)); return t * t * (3 - 2 * t) }

// vaste toevalsreeks: elke bezoeker krijgt dezelfde tuin
let zaad = 20261223
const toeval = () => { zaad = (zaad + 0x6d2b79f5) | 0; let t = Math.imul(zaad ^ (zaad >>> 15), 1 | zaad); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const tussen = (a, b) => a + (b - a) * toeval()

/* ---------- de plattegrond ---------- */
export const VIJVER = [1, -1]
const oever = (h) => 3.4 + 0.7 * cos(2 * h + 0.4) + 0.35 * sin(3 * h)
export const vanOever = (x, z) => hypot(x - VIJVER[0], z - VIJVER[1]) - oever(atan2(z - VIJVER[1], x - VIJVER[0]))
const oeverPunt = (h, uit = 0) => [VIJVER[0] + cos(h) * (oever(h) + uit), VIJVER[1] + sin(h) * (oever(h) + uit)]
export function hoogte(x, z) {
  const d = vanOever(x, z)
  let y = -1 * zacht(0.15, -1.3, d) - 0.55 * Math.exp(-((x - 3.55) ** 2 + (z + 3.55) ** 2) / 0.45)
  const buiten = zacht(0.2, 1.3, d)
  y += buiten * (0.8 * zacht(-6.0, -6.45, z) + 0.75 * Math.exp(-((x - 5.2) ** 2 + (z + 5.0) ** 2) / 3.2) * (1 - zacht(-6.0, -6.45, z)))
  y += buiten * 0.035 * (sin(x * 1.7 + z) + sin(z * 2.3 - x * 0.7))
  return y
}
const TERRAS = { x0: -6.9, x1: -2.35, z0: -5.0, z1: -1.4, y: 0.34 }
export const PAD = [[-0.9, 9.2], [-1.9, 7.3], [-3.3, 5.5], [-4.5, 3.6], [-5, 1.6], [-4.8, -0.8]]

// 21 camerapunten: waar je staat en waar je naar kijkt
export const ROUTE = [
  [0, 25, 5, 0, 0, 0], [-4, 15, 9, -0.5, 0, 0], [5, 9, 11, 0.5, 0, -1], [4.5, 3.4, 11, 0, 0.4, 0],
  [1, 1.6, 8.5, -2, 0.3, 1], [-2.2, 1.55, 5.2, 1, -0.2, -1], [-6.3, 1.9, 3.2, -1, 0.6, -2], [-8.6, 3.6, -1.5, 0, 0.6, -1.5],
  [-4, 5.2, -9.5, 1, 0.3, -0.5], [3.5, 5, -9.7, 0, 0.3, 0], [8.8, 2.8, -4.2, 1, 0.4, -1], [7, 1.5, 0.2, 3.9, 0.5, -3.6],
  [2.7, 1.15, 0.1, 1.75, 0.8, -4.4], [2.6, 1.5, 4.2, 6.4, 1.2, 5.3], [-0.4, 1.6, 5.4, 0.2, 0.4, -1.5], [-3.4, 1.6, 4.6, -7.4, 1.2, 5.1],
  [-5, 2.95, -1.25, -5, 1.09, -2.33], [-5.9, 1.8, -0.9, -3.5, 1.4, -5.2], [-6.2, 2.45, -5.2, -3.2, 2.0, -8.1], [-9.8, 3.6, -1.6, 0, 0.3, -1.6], [-4.6, 4.6, 10.6, 0.4, 0.2, -1],
]
export const EIND = ROUTE.length - 1
export const TAFEL = { bij: 16, x: -5, z: -2.33, b: 2.36, d: 1.36, y: 1.09 }
const bocht = (n) => new THREE.CatmullRomCurve3(ROUTE.map((r) => new THREE.Vector3(r[n], r[n + 1], r[n + 2])), false, "centripetal")
export const baan = bocht(0), blik = bocht(3)

// echte foto's op hun vaste plek; ze kijken naar het camerapunt dat erbij hoort
export const FOTOS = [
  { bij: 12, bron: "fotos/waterval.jpg", x: 0.45, z: -5.1, op: 1.15, b: 2.3, r: 4 / 3 },
  { bij: 13, bron: "fotos/vijver-afronding.jpg", x: 6.6, z: 5.4, op: 1.3, b: 2.5, r: 4 / 3 },
  { bij: 15, bron: "fotos/nick.jpg", x: -7.6, z: 5.15, op: 1.3, b: 1.55, r: 3 / 4 },
  { bij: 17, bron: "fotos/terras.jpg", x: -3.3, z: -5.4, op: 1.25, b: 2.7, r: 16 / 9 },
  { bij: 18, bron: "fotos/klinkers.jpg", x: -3.0, z: -8.35, op: 1.25, b: 1.6, r: 3 / 4 },
]

/* ---------- zelf rondlopen: plekken, vloer en waar je kunt staan ---------- */
// sta: waar je blijft staan, kijk: waar je dan naar kijkt, foto: welke lijst daar staat
export const PLEKKEN = [
  { id: "plan", naam: "Plan", sta: [-5, -0.8], kijk: [-5, 1.05, -2.33] },
  { id: "waterval", naam: "Waterval", foto: 0 },
  { id: "vijver", naam: "Vijver", foto: 1 },
  { id: "over", naam: "Over mij", foto: 2 },
  { id: "terras", naam: "Terras", foto: 3 },
  { id: "bestrating", naam: "Bestrating", foto: 4 },
  { id: "contact", naam: "Kennismaken", sta: [-3.2, 0.4], kijk: [3.4, 0.5, -3.6], avond: true },
]
export function vloer(x, z) {
  if (x > TERRAS.x0 && x < TERRAS.x1 && z > TERRAS.z0 && z < TERRAS.z1) return TERRAS.y
  if (x > -6.9 && x < -5.5 && z <= TERRAS.z0 && z > -6.65) return TERRAS.y + klem((TERRAS.z0 - z) / 1.55) * 0.5
  return stand.geen && vanOever(x, z) < 1 ? max(hoogte(x, z), -0.02) : hoogte(x, z)
}
const stand = { geen: false }          // is er nu geen vijver gekozen?
const VAK = 0.2, ZIJ = 140, vakje = (x) => Math.round(x / VAK) + ZIJ / 2, uitVak = (i) => (i - ZIJ / 2) * VAK
/** een raster van plekken waar je kunt staan: niet in het water, niet door steen, plant, muur, tafel of lijst */
export function maakLoopnet(geen = false) {
  const vol = new Uint8Array(ZIJ * ZIJ), dek = (x, z, r) => { for (let j = max(0, vakje(z - r)); j <= min(ZIJ - 1, vakje(z + r)); j++) for (let i = max(0, vakje(x - r)); i <= min(ZIJ - 1, vakje(x + r)); i++) if (hypot(uitVak(i) - x, uitVak(j) - z) < r) vol[j * ZIJ + i] = 1 }
  for (let j = 0; j < ZIJ; j++) for (let i = 0; i < ZIJ; i++) {
    const x = uitVak(i), z = uitVak(j), opTerras = x > TERRAS.x0 && x < TERRAS.x1 && z > TERRAS.z0 && z < TERRAS.z1, trap = x > -6.7 && x < -5.7 && z <= TERRAS.z0 && z > -6.8
    if (hypot(x, z) > 13.4 || (!geen && !opTerras && vanOever(x, z) < 0.45) || (!geen && x > TERRAS.x1 - 0.3 && opTerras)) vol[j * ZIJ + i] = 1
    if (!trap && z < TERRAS.z0 + 0.1 && z > -6.75 && x > -7.4 && x < 3.3 && (z < -5.75 || x < -5.4)) vol[j * ZIJ + i] = 1
    if (!trap && !opTerras && !(geen && vanOever(x, z) < 0.6) && Math.abs(hoogte(x, z - 0.2) - hoogte(x, z + 0.2)) > 0.3) vol[j * ZIJ + i] = 1
    if (Math.abs(x - TAFEL.x) < TAFEL.b / 2 + 0.2 && Math.abs(z - TAFEL.z) < TAFEL.d / 2 + 0.2) vol[j * ZIJ + i] = 1
  }
  if (!geen) dek(4.2, -4.2, 1.7)
  for (const o of STENEN) if (!geen || !o.vijver) dek(o.x, o.z, o.r * 1.15 + 0.15)
  for (const o of PLANTEN) dek(o.x, o.z, o.soort === "krentenboom" ? 0.75 : o.r * 0.8 + 0.1)
  for (const f of FOTOS) for (let k = -1; k <= 1; k += 0.25) { const c = ROUTE[f.bij], h = atan2(c[0] - f.x, c[2] - f.z); dek(f.x + cos(h) * k * f.b / 2, f.z - sin(h) * k * f.b / 2, 0.35) }
  // alleen het stuk dat aan elkaar vast zit, gerekend vanaf het tuinpad
  const net = new Uint8Array(ZIJ * ZIJ), buur = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]
  const vrijPad = PAD.find(([x, z]) => !vol[vakje(z) * ZIJ + vakje(x)]) || PAD[0], start = vakje(vrijPad[1]) * ZIJ + vakje(vrijPad[0]), rij = [start]; net[start] = 1
  while (rij.length) { const k = rij.pop(), i = k % ZIJ, j = (k / ZIJ) | 0; for (const [a, b] of buur.slice(0, 4)) { const q = (j + b) * ZIJ + i + a; if (i + a >= 0 && i + a < ZIJ && j + b >= 0 && j + b < ZIJ && !vol[q] && !net[q]) { net[q] = 1; rij.push(q) } } }
  const kan = (x, z) => { const i = vakje(x), j = vakje(z); return i >= 0 && j >= 0 && i < ZIJ && j < ZIJ && !!net[j * ZIJ + i] }
  const dichtbij = (x, z) => { if (kan(x, z)) return [x, z]; let b = null, d = 1e9; for (let k = 0; k < net.length; k++) if (net[k]) { const a = uitVak(k % ZIJ), c = uitVak((k / ZIJ) | 0), q = hypot(a - x, c - z); if (q < d) { d = q; b = [a, c] } } return b }
  const zicht = (a, b) => { const l = hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(l / 0.08); for (let i = 1; i < n; i++) if (!kan(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n)) return false; return true }
  /** kortste weg over het raster, daarna rechtgetrokken */
  const zoek = (van, naar) => {
    const A = dichtbij(...van), B = dichtbij(...naar), a = vakje(A[1]) * ZIJ + vakje(A[0]), b = vakje(B[1]) * ZIJ + vakje(B[0])
    const ver = new Float32Array(ZIJ * ZIJ).fill(1e9), uit = new Int32Array(ZIJ * ZIJ).fill(-1), bak = [[a]]; ver[a] = 0
    for (let d = 0; d < bak.length && uit[b] < 0; d++) for (const k of bak[d] || []) { if (Math.round(ver[k] * 2) < d) continue; const i = k % ZIJ, j = (k / ZIJ) | 0
      for (const [p, q] of buur) { const n = (j + q) * ZIJ + i + p; if (!net[n] || (p && q && (!net[j * ZIJ + i + p] || !net[(j + q) * ZIJ + i]))) continue; const v = ver[k] + (p && q ? 1.414 : 1); if (v < ver[n] - 1e-4) { ver[n] = v; uit[n] = k; (bak[Math.round(v * 2)] ||= []).push(n) } } }
    const punten = [B]; for (let k = b; k !== a && uit[k] >= 0; k = uit[k]) punten.push([uitVak(k % ZIJ), uitVak((k / ZIJ) | 0)]); punten.push(A); punten.reverse()
    const recht = [punten[0]]; for (let i = 0; i < punten.length - 1;) { let j = punten.length - 1; while (j > i + 1 && !zicht(punten[i], punten[j])) j--; recht.push(punten[j]); i = j } return recht.slice(1)
  }
  return { kan, dichtbij, zoek }
}

// de cottagetuin: planten in groepen die terugkomen. Het aantal wordt in het model geteld, niet verzonnen
const SFEER = "Sfeerbeeld", EIGEN = "Eigen foto", MODEL = "Uit deze 3D-tuin"
export const SOORTEN = [
  { id: "krentenboom", naam: "Krentenboom", lat: "Amelanchier lamarckii", bron: MODEL, eenheid: "meerstammige bomen" },
  { id: "roos", naam: "Struikroos", lat: "Rosa", bron: MODEL },
  { id: "hortensia", naam: "Hortensia Annabelle", lat: "Hydrangea arborescens", bron: MODEL },
  { id: "vingerhoed", naam: "Vingerhoedskruid", lat: "Digitalis purpurea", bron: SFEER, ext: "webp" },
  { id: "lavendel", naam: "Lavendel", lat: "Lavandula angustifolia", bron: SFEER },
  { id: "zonnehoed", naam: "Zonnehoed", lat: "Echinacea purpurea", bron: SFEER },
  { id: "rudbeckia", naam: "Rudbeckia", lat: "Rudbeckia fulgida", bron: SFEER },
  { id: "duizendknoop", naam: "Duizendknoop", lat: "Persicaria amplexicaulis", bron: SFEER },
  { id: "kattenstaart", naam: "Kattenstaart", lat: "Lythrum salicaria", bron: EIGEN },
  { id: "canna", naam: "Bloemriet", lat: "Canna", bron: EIGEN },
  { id: "schapengras", naam: "Blauw schapengras", lat: "Festuca glauca", bron: EIGEN },
  { id: "waterlelie", naam: "Waterlelie", lat: "Nymphaea", bron: SFEER },
].map((o, i) => ({ eenheid: "planten", ...o, nr: i + 1, foto: o.bron === MODEL ? "" : `fotos/planten/${o.id}.${o.ext || "jpg"}`, plek: [], aantal: 0 }))
const LELIES = [[0.1, 0.7], [-0.7, -1.4], [2.3, 0.6]]
function verdeel() {
  const zet = (id, p) => { const o = SOORTEN.find((q) => q.id === id); o.plek.push(p); o.aantal++; p.nr = o.nr }
  LELIES.forEach(([x, z]) => zet("waterlelie", { x, z, r: 0.42 })); for (const p of PLANTEN) zet(p.soort, p)
}

// kleuren, pas zichtbaar als de tuin in bloei komt. 0 is het witte model
const KLEUR = { steen: "#b9b1a5", tegel: "#b3a797", hout: "#8a6a4b", groen: "#86a35a", fris: "#aebf6c", grijs: "#b0c0b6", bast: "#6b5847", roze: "#e59ab6", geel: "#efb52e", kegel: "#5a3420", paars: "#9486cc", magenta: "#b8519a", koraal: "#d4606c", wit: "#f6f2e6", zalm: "#f6bdb6", rood: "#d9573f", room: "#e6ebc4", diep: "#6d8f57", gras: "#93ad5c", haag: "#7c9a5e" }
const TINT = Object.fromEntries(Object.keys(KLEUR).map((k, i) => [k, i]))

/* ---------- bouwers ---------- */
const vlak = { p: [], n: [], x: [], y: [] }   // driehoeken; x = kleur, buigzaamheid, licht en blaadje, y = plek op het blaadje, tint en achtergrond
let tint = TINT.steen, helder = 1
let tegel = 0, ligt = false, lenig = 0, voet = 0, achter = 0, merk = 0, teller = 0   // welk blaadje, en hoe een plant meebuigt met de wind
const LOOF = { [TINT.groen]: 1, [TINT.fris]: 1, [TINT.diep]: 2, [TINT.grijs]: 2 }
const punt3 = (p, n, k, u, v, laag, tw) => { vlak.p.push(p[0], p[1], p[2]); vlak.n.push(n[0], n[1], n[2]); vlak.x.push(tint, lenig ? klem(lenig * Math.pow(max(0, p[1] - voet), 1.3)) * 255 : 0, klem(k * 100, 0, 255), laag); vlak.y.push(u, v, tw, achter || merk) }
const lijn = { p: [] }                 // lijnen van het model
const plan = { p: [], t: [], n: [], k: [] }   // potloodlijnen, met tekenvolgorde
export const STREKEN = []              // dezelfde lijnen, voor het plan op tafel
const SPOOR = []                       // waar de punt van het potlood is
export const PLANTEN = []

const drie = (a, b, c, na, nb, nc, ka, kb, kc) => { punt3(a, na, ka, 0, 0, 0, 128); punt3(b, nb, kb, 0, 0, 0, 128); punt3(c, nc, kc, 0, 0, 0, 128) }
let volg = 0, dicht = 1, potlood = true
function teken(punten, gewicht = 1) {
  let l = 0; const som = [0]
  for (let i = 1; i < punten.length; i++) som.push((l += hypot(punten[i][0] - punten[i - 1][0], punten[i][1] - punten[i - 1][1])))
  const duur = Math.sqrt(l) * gewicht
  if (potlood && SPOOR.length) { const a = SPOOR[SPOOR.length - 1]; volg += 0.12 + 0.22 * Math.sqrt(hypot(a.x - punten[0][0], a.z - punten[0][1])) }
  STREKEN.push(punten)
  for (let i = 0; i < punten.length; i++) if (potlood) SPOOR.push({ x: punten[i][0], z: punten[i][1], t: volg + duur * (som[i] / (l || 1)), los: i === 0 })
  for (let i = 1; i < punten.length; i++) {
    const [ax, az] = punten[i - 1], [bx, bz] = punten[i], q = hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / q, nz = (bx - ax) / q
    for (const [j, k] of [[0, -1], [1, -1], [1, 1], [0, -1], [1, 1], [0, 1]]) {
      const x = j ? bx : ax, z = j ? bz : az
      plan.p.push(x, hoogte(x, z) + 0.04, z); plan.t.push(volg + duur * (som[i - 1 + j] / (l || 1))); plan.n.push(nx, nz); plan.k.push(k)
    }
  }
  volg += potlood ? duur : duur * 0.32
}
const ring = (x, z, r, n = 28, wiebel = 0) => { const f = toeval() * TAU; return Array.from({ length: n + 1 }, (_, i) => { const h = (i % n) / n * TAU, q = r * (1 + wiebel * (sin(h * 3 + f) + 0.6 * sin(h * 5 + f * 2))); return [x + cos(h) * q, z + sin(h) * q] }) }

function voegToe(geo, donker, hoek = 22, glad = false) {
  const g = geo.index ? geo.toNonIndexed() : geo
  g.computeVertexNormals()
  if (glad) { const P = g.attributes.position, N = g.attributes.normal, som = new Map(), sl = (i) => `${Math.round(P.getX(i) * 2000)},${Math.round(P.getY(i) * 2000)},${Math.round(P.getZ(i) * 2000)}`
    for (let i = 0; i < P.count; i++) { const k = sl(i), q = som.get(k) || [0, 0, 0]; q[0] += N.getX(i); q[1] += N.getY(i); q[2] += N.getZ(i); som.set(k, q) }
    for (let i = 0; i < P.count; i++) { const q = som.get(sl(i)), d = hypot(...q) || 1; N.setXYZ(i, q[0] / d, q[1] / d, q[2] / d) } }
  const p = g.attributes.position.array, n = g.attributes.normal.array
  for (let i = 0; i < p.length; i += 3) punt3([p[i], p[i + 1], p[i + 2]], [n[i], n[i + 1], n[i + 2]], donker(p[i], p[i + 1], p[i + 2], n[i + 1]), 0, 0, 0, 128)
  if (achter) return
  const e = new THREE.EdgesGeometry(g, hoek).attributes.position.array
  for (let i = 0; i < e.length; i++) lijn.p.push(e[i])
}
const opGrond = (basis) => (x, y, z, ny) => 0.55 + 0.45 * zacht(0, 0.45, y - basis) - (ny < -0.2 ? 0.2 : 0)

function steen(x, z, r, plat = 0.7, zak = 0.28) {
  const g = new THREE.IcosahedronGeometry(1, 5), p = g.attributes.position, f = toeval() * 40
  const sx = r * tussen(0.95, 1.25), sz = r * tussen(0.8, 1.05), sy = r * plat, dr = toeval() * TAU, y0 = hoogte(x, z)
  // een paar vlakke kapkanten, zodat het natuursteen is en geen bal
  const kap = Array.from({ length: 13 }, () => { const k = new THREE.Vector3(tussen(-1, 1), tussen(-0.4, 1), tussen(-1, 1)).normalize(); k.diep = tussen(0.74, 0.93); return k })
  const v = new THREE.Vector3()
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    const q = 1 + 0.07 * (sin(v.x * 3.1 + f) + sin(v.y * 3.7 + f * 1.3) + sin(v.z * 3.3 - f)) + 0.012 * (sin(v.x * 17 + v.y * 9 + f) + sin(v.z * 19 - v.y * 13 + f))
    v.multiplyScalar(q)
    for (const k of kap) { const u = v.dot(k); if (u > k.diep) v.addScaledVector(k, (k.diep - u) * 0.93) }
    const a = v.x * sx, b = v.z * sz
    p.setXYZ(i, x + a * cos(dr) - b * sin(dr), y0 + v.y * sy + sy * (1 - zak * 2) * 0.55, z + a * sin(dr) + b * cos(dr))
  }
  voegToe(g, opGrond(y0), 13, true)
  teken(ring(x, z, r, 14, 0.09), 0.42)
}
function blok(x0, x1, y0, y1, z0, z1, k = 1) {
  const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
  voegToe(g, (x, y, z, ny) => (ny > 0.5 ? 1 : 0.8) * k)
}
const BLAD = [[0, 0], [0.34, 0.42], [0, 1], [-0.34, 0.42]]
function blad(o, uit, maat, k, metLijn) {
  const op = new THREE.Vector3(tussen(-1, 1), tussen(-0.2, 1), tussen(-1, 1)).addScaledVector(uit, 1.1).normalize()
  const zij = new THREE.Vector3().crossVectors(op, uit).normalize(); if (zij.lengthSq() < 0.1) zij.set(1, 0, 0)
  if (ligt) { op.addScaledVector(uit, -op.dot(uit)).normalize(); zij.crossVectors(op, uit).normalize() }
  const n = [uit.x, uit.y, uit.z], af = ligt ? -0.5 : 0, br = 0.46, tw = (teller = (teller + 97) & 255), z = (a, b) => [o.x + (zij.x * a + op.x * (b + af)) * maat, o.y + (zij.y * a + op.y * (b + af)) * maat, o.z + (zij.z * a + op.z * (b + af)) * maat]
  const a = z(-br, 0), b = z(br, 0), c = z(br, 1), d = z(-br, 1), k0 = ligt ? k : k * 0.8
  punt3(a, n, k0, 0, 255, tegel, tw); punt3(b, n, k0, 255, 255, tegel, tw); punt3(c, n, k, 255, 0, tegel, tw); punt3(a, n, k0, 0, 255, tegel, tw); punt3(c, n, k, 255, 0, tegel, tw); punt3(d, n, k, 0, 0, tegel, tw)
  if (!metLijn || achter) return
  const w = BLAD.map(([a, b]) => [o.x + (zij.x * a + op.x * b) * maat * 0.6, o.y + (zij.y * a + op.y * b) * maat * 0.6, o.z + (zij.z * a + op.z * b) * maat * 0.6])
  for (let i = 0; i < 4; i++) lijn.p.push(...w[i], ...w[(i + 1) % 4])
}
function bol(cx, cy, cz, r, vol, maat, plat = 1, onder = -0.25) {
  const vast = tegel, loof = vast || LOOF[tint] || 4; if (loof < 3) maat *= 1.75
  const aantal = Math.round(vol * dicht * (loof < 3 ? 0.6 : 1)); tegel = loof
  const u = new THREE.Vector3(), o = new THREE.Vector3()
  for (let i = 0; i < aantal; i++) {
    const y = tussen(onder, 1), h = toeval() * TAU, q = Math.sqrt(1 - y * y)
    u.set(q * cos(h), y, q * sin(h)); const d = Math.pow(toeval(), 0.35)
    const bult = 1 + 0.16 * sin(h * 3 + cx * 5) * q
    o.set(cx + u.x * r * d * bult, cy + u.y * r * d * plat, cz + u.z * r * d * bult)
    blad(o, u, maat * tussen(0.75, 1.25), (0.5 + 0.5 * d * d) * (0.78 + 0.22 * zacht(-0.3, 0.6, y)) * helder, i % 9 === 0 && d > 0.75)
  }
  // 7 toevalsgetallen per blad: ook met minder blad staat elke plant op elk scherm op dezelfde plek
  zaad = (zaad + Math.imul(0x6d2b79f5, 7 * (vol - aantal))) | 0; tegel = vast
}
// plantvormen. Elke vorm rekent met een eigen toevalsreeks, zodat de plaatsing overal gelijk blijft
const steel = (a, b, d = 0.007) => { const n = [0.2, 0.9, 0.3], dx = b[0] - a[0], dz = b[2] - a[2], q = hypot(dx, dz) || 1, sx = q > 0.02 ? -dz / q * d : d, sz = q > 0.02 ? dx / q * d : 0
  drie([a[0] - sx, a[1], a[2] - sz], [a[0] + sx, a[1], a[2] + sz], [b[0], b[1], b[2]], n, n, n, 0.6, 0.6, 0.9); drie([a[0], a[1], a[2] - d], [a[0], a[1], a[2] + d], b, n, n, n, 0.6, 0.6, 0.9); lijn.p.push(...a, ...b) }
const _o = new THREE.Vector3(), _u = new THREE.Vector3()
function aar(a, b, dik, n, maat, punt = 0.75) {                       // bloemaar: kelkjes rond een stengel, bovenaan smaller
  n = max(6, Math.round(n * dicht)); maat *= 1.12 / Math.sqrt(dicht); tegel = 4
  for (let i = 0; i < n; i++) { const t = i / n, hk = i * 2.4 + a[0] * 9, d = dik * (1 - t * punt)
    _u.set(cos(hk), 0.25, sin(hk)).normalize(); _o.set(a[0] + (b[0] - a[0]) * t + _u.x * d * 0.5, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t + _u.z * d * 0.5); blad(_o, _u, maat * (1 - t * 0.55) * tussen(0.85, 1.15), 0.78 + 0.22 * t, i % 7 === 0) }
  tegel = 0
}
function margriet(c, r, hang, kleur, hart) {                          // open bloem met een hart dat omhoog staat
  const hx = tussen(-0.25, 0.25), hz = tussen(-0.25, 0.25), f = toeval() * TAU, n = 9, N = [hx, 1, hz], m = [c[0], c[1], c[2]]; tint = kleur
  const op = (hk, d, y) => [c[0] + cos(hk) * d, c[1] + y - hx * cos(hk) * d - hz * sin(hk) * d, c[2] + sin(hk) * d]
  for (let i = 0; i < n; i++) { const g = f + i / n * TAU, a = op(g - 0.24, r * 0.7, -hang * r * 0.45), b = op(g + 0.24, r * 0.7, -hang * r * 0.45), e = op(g, r, -hang * r); drie(m, a, b, N, N, N, 0.8, 1, 1); drie(a, e, b, N, N, N, 1, 0.92, 1); if (i % 2) lijn.p.push(...m, ...e) }
  tint = hart; const top = [c[0] + hx * r * 0.2, c[1] + r * 0.42, c[2] + hz * r * 0.2]
  for (let i = 0; i < 6; i++) { const g = i / 6 * TAU, q = g + TAU / 6, a = op(g, r * 0.32, 0.004), b = op(q, r * 0.32, 0.004), nn = [cos(g), 0.6, sin(g)]; drie(a, b, top, nn, nn, nn, 0.75, 0.75, 1.1) }
}
const VORM = {
  roos(x, z, r, h, y) { tint = TINT.diep; bol(x, y + h * 0.46, z, r, 620, 0.1, h / r * 0.52, -0.6); tint = TINT.zalm
    for (let i = 0; i < 40; i++) { const g = i * 2.4, t = 1 - (i + 0.5) / 40 * 1.2, q = Math.sqrt(max(0, 1 - t * t)); helder = 1.4; tegel = 6; ligt = true; tint = i % 4 ? TINT.zalm : TINT.wit; bol(x + cos(g) * q * r * 0.98, y + h * 0.48 + t * h * 0.52, z + sin(g) * q * r * 0.98, 0.05, max(4, Math.round(9 / dicht)), 0.125, 0.8, -0.2); helder = 1; tegel = 0; ligt = false } },
  hortensia(x, z, r, h, y) { tint = TINT.groen; bol(x, y + h * 0.42, z, r, 620, 0.14, h / r * 0.5, -0.6)
    for (let i = 0; i < 19; i++) { const g = i * 2.4, t = 1 - (i + 0.5) / 19 * 1.05, q = Math.sqrt(max(0, 1 - t * t)); helder = 1.5; tegel = 5; ligt = true; tint = i % 3 ? TINT.wit : TINT.room; bol(x + cos(g) * q * r * 1.06, y + h * 0.5 + t * h * 0.54, z + sin(g) * q * r * 1.06, tussen(0.125, 0.165), Math.round(40 / Math.sqrt(dicht)), 0.13, 0.82, -0.8); helder = 1; tegel = 0; ligt = false } },
  vingerhoed(x, z, r, h, y) { tint = TINT.groen; bol(x, y + 0.1, z, r, 150, 0.17, 0.6, -0.2)
    for (let i = 0; i < 6; i++) { const g = i * 2.4, d = r * 0.62 * Math.sqrt(i / 6), l = h * tussen(0.78, 1), a = [x + cos(g) * d, y, z + sin(g) * d], b = [a[0] + cos(g) * 0.05, y + l, a[2] + sin(g) * 0.05], m = [a[0] + cos(g) * 0.02, y + l * 0.38, a[2] + sin(g) * 0.02]; tint = TINT.groen; steel(a, b, 0.012); tint = i % 3 === 1 ? TINT.roze : TINT.wit; aar(m, b, 0.085, 46, 0.075) } },
  lavendel(x, z, r, h, y) { tint = TINT.grijs; bol(x, y + h * 0.28, z, r, 420, 0.055, 0.62, -0.3)
    for (let i = 0; i < 44; i++) { const g = i * 2.4, d = Math.sqrt(i / 44), a = [x + cos(g) * d * r * 0.7, y + h * 0.35, z + sin(g) * d * r * 0.7], b = [x + cos(g) * d * r * 1.25, y + h * (1.02 - 0.3 * d * d) * tussen(0.92, 1.05), z + sin(g) * d * r * 1.25], m = a.map((q, k) => q + (b[k] - q) * 0.62); tint = TINT.grijs; steel(a, b, 0.004); tint = TINT.paars; aar(m, b, 0.026, 13, 0.03, 0.4) } },
  zonnehoed(x, z, r, h, y) { tint = TINT.groen; bol(x, y + h * 0.3, z, r, 300, 0.12, h / r * 0.32, -0.4)
    for (let i = 0; i < 12; i++) { const g = i * 2.4, d = r * 0.95 * Math.sqrt((i + 0.3) / 12), b = [x + cos(g) * d, y + h * tussen(0.78, 1), z + sin(g) * d]; tint = TINT.groen; steel([x + cos(g) * d * 0.6, y, z + sin(g) * d * 0.6], b); margriet(b, tussen(0.075, 0.095), 0.55, TINT.roze, TINT.kegel) } },
  rudbeckia(x, z, r, h, y) { tint = TINT.groen; bol(x, y + h * 0.34, z, r, 380, 0.1, h / r * 0.36, -0.4)
    for (let i = 0; i < 20; i++) { const g = i * 2.4, d = r * 1.0 * Math.sqrt((i + 0.3) / 20), b = [x + cos(g) * d, y + h * tussen(0.8, 1), z + sin(g) * d]; tint = TINT.groen; steel([x + cos(g) * d * 0.7, y, z + sin(g) * d * 0.7], b, 0.005); margriet(b, tussen(0.055, 0.072), 0.12, TINT.geel, TINT.kegel) } },
  duizendknoop(x, z, r, h, y) { tint = TINT.groen; bol(x, y + h * 0.32, z, r, 480, 0.14, h / r * 0.36, -0.4)
    for (let i = 0; i < 22; i++) { const g = i * 2.4, d = Math.sqrt(i / 22), a = [x + cos(g) * d * r * 0.7, y + h * 0.4, z + sin(g) * d * r * 0.7], b = [x + cos(g) * d * r * 1.15, y + h * tussen(0.82, 1), z + sin(g) * d * r * 1.15], m = a.map((q, k) => q + (b[k] - q) * 0.68); tint = TINT.groen; steel(a, b, 0.005); tint = TINT.koraal; aar(m, b, 0.024, 16, 0.03, 0.5) } },
  kattenstaart(x, z, r, h, y) { tint = TINT.groen; bol(x, y + h * 0.3, z, r * 0.9, 300, 0.11, h / r * 0.34, -0.4)
    for (let i = 0; i < 13; i++) { const g = i * 2.4, d = Math.sqrt(i / 13), a = [x + cos(g) * d * r * 0.5, y, z + sin(g) * d * r * 0.5], b = [x + cos(g) * d * r, y + h * tussen(0.8, 1), z + sin(g) * d * r], m = a.map((q, k) => q + (b[k] - q) * 0.55); tint = TINT.groen; steel(a, b, 0.007); tint = TINT.magenta; aar(m, b, 0.045, 30, 0.042, 0.65) } },
  canna(x, z, r, h, y) { for (let s = 0; s < 4; s++) { const g = s * 1.7 + x, bx = x + cos(g) * r * 0.45, bz = z + sin(g) * r * 0.45, l = h * tussen(0.82, 1); tint = TINT.fris; steel([bx, y, bz], [bx, y + l, bz], 0.018)
      for (let i = 0; i < 6; i++) { const q = i * 2.2 + s, t = 0.12 + i * 0.12; tint = i % 2 ? TINT.fris : TINT.groen; _u.set(cos(q), 0.35, sin(q)).normalize(); _o.set(bx, y + l * t, bz); const L = 0.5 - i * 0.03, tw = (i * 53 + s * 90) & 255, rij = (k) => { const f = k / 5, uit = L * (0.2 * f + 0.72 * f * f), op = L * (0.95 * f - 0.5 * f * f * f), br = 0.092, sx = -sin(q) * br, sz = cos(q) * br, m = [bx + cos(q) * uit, y + l * t + op, bz + sin(q) * uit]; return [[m[0] + sx, m[1] + 0.03, m[2] + sz], m, [m[0] - sx, m[1] + 0.03, m[2] - sz], 255 * (1 - f)] }
        for (let k = 0; k < 5; k++) { const A = rij(k), B = rij(k + 1); for (const j of [0, 1]) { const n1 = [-cos(q) * 0.45 + (j ? 1 : -1) * sin(q) * 0.35, 0.8, -sin(q) * 0.45 - (j ? 1 : -1) * cos(q) * 0.35], u0 = j * 127, u1 = u0 + 128, z = (R, c, u) => punt3(R[c], n1, 0.75 + 0.25 * (1 - R[3] / 255), u, R[3], 9, tw); z(A, j, u0); z(A, j + 1, u1); z(B, j + 1, u1); z(A, j, u0); z(B, j + 1, u1); z(B, j, u0) } lijn.p.push(...A[1], ...B[1]) } }
      tint = TINT.rood; bol(bx, y + l + 0.04, bz, 0.045, 20, 0.07, 1.8, -0.4) } },
  schapengras(x, z, r) { tint = TINT.grijs; gras(x, z, r) },
}
function plant(id, x, z, r, h) {
  const bewaar = zaad, y = hoogte(x, z); voet = y; lenig = { roos: 0.2, hortensia: 0.24, canna: 0.3 }[id] || 0.55; VORM[id](x, z, r, h, y); lenig = 0; zaad = (bewaar + 0x3c6ef372) | 0
  if (id === "schapengras") return                                    // gras tekent zijn eigen sprietjes
  teken(ring(x, z, r, 14, 0.07)); if (id === "roos" || id === "hortensia") teken(ring(x, z, r * 0.45, 9, 0.12), 0.6)
}
function gras(x, z, r) {
  const y0 = hoogte(x, z), n = Math.round((60 + r * 110) * (0.4 + 0.6 * dicht))
  for (let i = 0; i < n; i++) {
    const h = toeval() * TAU, l = r * tussen(1.1, 1.75), buig = tussen(0.25, 0.95), br = 0.016 + r * 0.012
    const bx = x + cos(h) * r * 0.16 * toeval(), bz = z + sin(h) * r * 0.16 * toeval(), sx = -sin(h) * br, sz = cos(h) * br
    let v = null
    for (let s = 0; s <= 4; s++) {
      const t = s / 4, uit = l * buig * t * t * 0.85, y = y0 + l * (t - 0.42 * buig * t * t), b = 1 - t * 0.96
      const c = [bx + cos(h) * uit, y, bz + sin(h) * uit], a = [c[0] + sx * b, c[1], c[2] + sz * b], d = [c[0] - sx * b, c[1], c[2] - sz * b], k = 0.5 + 0.5 * t
      const nn = [cos(h) * 0.5, 0.86, sin(h) * 0.5]
      if (v) { drie(v.a, a, d, nn, nn, nn, v.k, k, k); drie(v.a, d, v.d, nn, nn, nn, v.k, k, v.k); if (i % 2 === 0) lijn.p.push(...v.c, ...c) }
      v = { a, d, c, k }
    }
  }
  for (let i = 0; i < 7; i++) { const h = (i / 7) * TAU + toeval(); teken([[x, z], [x + cos(h) * r * 0.9, z + sin(h) * r * 0.9]], 0.6) }
}
function tak(a, b, ra, rb) {
  const as = new THREE.Vector3().subVectors(b, a), g = new THREE.CylinderGeometry(rb, ra, as.length(), 7, 1, true)
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), as.clone().normalize())); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2)
  voegToe(g, () => 0.72, 40)
}
function boom(x, z, h, r) {                                           // meerstammig: vijf tot zeven stammen uit één voet
  voet = hoogte(x, z); lenig = 0.045
  const bewaar = zaad, y = voet, n = 5 + Math.floor(toeval() * 3), f = toeval() * TAU
  for (let s = 0; s < n; s++) {
    const w = f + (s / n) * TAU + tussen(-0.2, 0.2), uit = r * tussen(0.5, 0.78), l = h * tussen(0.68, 0.84), dik = tussen(0.055, 0.085)
    const op = (t) => new THREE.Vector3(x + cos(w + t * 0.25) * (0.1 + uit * Math.pow(t, 1.35)), y - 0.12 + (l + 0.12) * (t * 1.12 - 0.12 * t * t), z + sin(w + t * 0.25) * (0.1 + uit * Math.pow(t, 1.35)))
    tint = TINT.bast; for (let i = 0; i < 6; i++) tak(op(i / 6), op((i + 1) / 6), dik * (1 - i * 0.12), dik * (1 - (i + 1) * 0.12))
    for (let k = 0; k < 4; k++) {
      const a = op([0.55, 0.72, 0.86, 1][k]), g = w + (k % 2 ? 0.9 : -0.9) * (k < 3 ? 1 : 0), e = new THREE.Vector3(a.x + cos(g) * r * 0.34, a.y + h * tussen(0.07, 0.15), a.z + sin(g) * r * 0.34)
      tint = TINT.bast; tak(a, e, dik * 0.32, 0.01); tint = (s + k) % 3 ? TINT.groen : TINT.fris; tegel = 7; bol(e.x, e.y, e.z, r * tussen(0.34, 0.43), 230, 0.21 / Math.sqrt(dicht), 0.62, -0.7); tegel = 0
    }
  }
  lenig = 0; zaad = (bewaar + 0x3c6ef372) | 0
  teken(ring(x, z, r, 36, 0.05)); for (let i = 0; i < n; i++) { const q = f + (i / n) * TAU; teken([[x + cos(q) * 0.1, z + sin(q) * 0.1], [x + cos(q) * r * 0.78, z + sin(q) * r * 0.78]], 0.5); teken(ring(x + cos(q) * 0.16, z + sin(q) * 0.16, 0.07, 6), 0.4) }
}

function gazon() {
  const N = Math.round(24000 * dicht), n = [0.1, 0.95, 0.1]
  const mag = (x, z) => {
    if (vanOever(x, z) < 0.5) return false
    if (x > TERRAS.x0 - 0.05 && x < TERRAS.x1 + 0.05 && z > TERRAS.z0 - 0.05 && z < TERRAS.z1 + 0.05) return false
    if (x > -6.95 && x < -5.45 && z > -6.7 && z < -4.9) return false
    if (z > -6.5 && z < -6.0 && x > -5.3 && x < 3.1) return false
    if (hypot(x - 4, z + 4) < 1.1) return false
    for (const q of STAP) if (hypot(x - q[0], z - q[1]) < 0.4) return false
    for (const q of STENEN) if (hypot(q.x - x, q.z - z) < q.r * 0.95) return false
    return true
  }
  const spriet = (x, z, l, b, h, k) => {
    const y = hoogte(x, z) - 0.015, cx = cos(h) * b, cz = sin(h) * b, lx = tussen(-0.25, 0.25) * l, lz = tussen(-0.25, 0.25) * l, tw = (teller = (teller + 97) & 255); voet = y; lenig = 1.3
    const a = [x - cx, y, z - cz], q = [x + cx, y, z + cz], c = [x + cx + lx, y + l, z + cz + lz], d = [x - cx + lx, y + l, z - cz + lz], k0 = k * 0.62
    punt3(a, n, k0, 0, 255, 3, tw); punt3(q, n, k0, 255, 255, 3, tw); punt3(c, n, k, 255, 0, 3, tw); punt3(a, n, k0, 0, 255, 3, tw); punt3(c, n, k, 255, 0, 3, tw); punt3(d, n, k, 0, 0, 3, tw)
  }
  tint = TINT.gras
  for (let i = 0; i < N; i++) {
    const g = toeval() * TAU, a = Math.sqrt(toeval()) * 14.4, x = cos(g) * a, z = sin(g) * a, l = tussen(0.09, 0.2), h = toeval() * PI; if (!mag(x, z)) continue
    const k = 0.86 + 0.2 * sin(x * 1.3 + sin(z * 0.9)); spriet(x, z, l, l * 0.85 / Math.sqrt(dicht), h, k); spriet(x, z, l * 0.9, l * 0.8 / Math.sqrt(dicht), h + 1.5, k)
  }
  tint = TINT.wit; tegel = 8; ligt = true; const op = new THREE.Vector3(), pl = new THREE.Vector3()
  for (let i = 0; i < 1100 * dicht; i++) {                            // madeliefjes, in plukjes
    const w = i % 11, g = w * 2.4 + 0.7, a = 4.5 + (w * 1.7) % 7, x = cos(g) * a + tussen(-1.9, 1.9) * toeval(), z = sin(g) * a + tussen(-1.9, 1.9) * toeval(); if (!mag(x, z)) continue
    op.set(tussen(-0.35, 0.35), 1, tussen(-0.35, 0.35)).normalize(); pl.set(x, hoogte(x, z) + tussen(0.07, 0.13), z); voet = pl.y - 0.1; lenig = 1.3; blad(pl, op, tussen(0.04, 0.06), 1.25, false)
  }
  tegel = 0; ligt = false; lenig = 0
}
function omlijsting() {                                               // beukenhaag met bomen erachter; komt pas op als de kleur komt
  achter = 255; tint = TINT.haag
  const o = new THREE.Vector3(), uit = new THREE.Vector3(), R = 15.3, top = (h) => 1.95 + 0.07 * sin(h * 23) + 0.05 * sin(h * 41), hoek = (w) => { const x = cos(w) * (R + 0.35), z = sin(w) * (R + 0.35); return { x, z, y: hoogte(x, z) } }
  for (let i = 0; i < 96; i++) {
    const w = i / 96 * TAU, a = hoek(w), b = hoek((i + 1) / 96 * TAU), n = [-cos(w), 0.3, -sin(w)], A = [a.x, a.y - 0.2, a.z], B = [b.x, b.y - 0.2, b.z], C = [b.x, b.y + 1.55, b.z], E = [a.x, a.y + 1.55, a.z]
    drie(A, B, C, n, n, n, 0.2, 0.2, 0.42); drie(A, C, E, n, n, n, 0.2, 0.42, 0.42)
  }
  tegel = 1
  for (let i = 0; i < 9500 * dicht; i++) {
    const h = toeval() * TAU, t = Math.pow(toeval(), 0.8), r = R + (t > 0.93 ? tussen(-0.05, 0.6) : tussen(-0.12, 0.12)), x = cos(h) * r, z = sin(h) * r
    o.set(x, hoogte(x, z) + t * top(h), z); uit.set(-cos(h), t > 0.9 ? 1.3 : 0.25, -sin(h)).normalize(); blad(o, uit, tussen(0.3, 0.46) / Math.sqrt(dicht), 0.5 + 0.5 * t, false)
  }
  tegel = 0
  for (let i = 0; i < 15; i++) {
    const h = i / 15 * TAU + tussen(-0.15, 0.15), a = tussen(17.6, 20), x = cos(h) * a, z = sin(h) * a, H = tussen(4.6, 7.4), r = tussen(1.7, 2.6), y = hoogte(x, z)
    tint = TINT.bast; tak(new THREE.Vector3(x, y, z), new THREE.Vector3(x, y + H * 0.7, z), 0.16, 0.08); tint = i % 3 ? TINT.haag : TINT.diep; voet = y; lenig = 0.03; tegel = 7
    for (let k = 0; k < 6; k++) { const g = k * 2.4, d = k ? r * 0.55 : 0; bol(x + cos(g) * d, y + H * (0.68 + 0.05 * k), z + sin(g) * d, r * (0.85 - k * 0.07), 190, 0.62 / Math.sqrt(dicht), 0.8, -0.8) }
    lenig = 0; tegel = 0
  }
  achter = 0
}

// wat bij een keuze hoort, krijgt een merkteken: de shader laat het weg of juist zien
const MERK = { waterval: 60, vijver: 90, gazon: 120 }
/** gras voor wie geen vijver wil; ligt klaar op de plek van het water */
function vijvergras() {
  const bewaar = zaad, bewaard = teller; merk = MERK.gazon; tint = TINT.gras; lenig = 1.3; const n = [0.1, 0.95, 0.1]
  for (let i = 0; i < 8000 * dicht; i++) {
    const g = toeval() * TAU, a = Math.sqrt(toeval()) * 6.4, x = VIJVER[0] + cos(g) * a, z = VIJVER[1] + sin(g) * a, l = tussen(0.09, 0.2), h = toeval() * PI, lx = tussen(-0.25, 0.25) * l, lz = tussen(-0.25, 0.25) * l
    if (!(vanOever(x, z) < 0.55 || hypot(x - 4, z + 4) < 1.5) || (x < TERRAS.x1 + 0.05 && z > TERRAS.z0 && z < TERRAS.z1)) continue
    const y = max(hoogte(x, z), -0.02) - 0.015, k = 0.86 + 0.2 * sin(x * 1.3 + sin(z * 0.9)), tw = (teller = (teller + 97) & 255), b = l * 0.85 / Math.sqrt(dicht); voet = y
    for (const w of [h, h + 1.5]) { const cx = cos(w) * b, cz = sin(w) * b, A = [x - cx, y, z - cz], B = [x + cx, y, z + cz], C = [x + cx + lx, y + l, z + cz + lz], D = [x - cx + lx, y + l, z - cz + lz], k0 = k * 0.62
      punt3(A, n, k0, 0, 255, 3, tw); punt3(B, n, k0, 255, 255, 3, tw); punt3(C, n, k, 255, 0, 3, tw); punt3(A, n, k0, 0, 255, 3, tw); punt3(C, n, k, 255, 0, 3, tw); punt3(D, n, k, 0, 0, 3, tw) }
  }
  merk = 0; lenig = 0; zaad = bewaar; teller = bewaard
}

/* ---------- vrije ruimte: niets staat op de route of voor een foto ---------- */
const baanPunten = Array.from({ length: 700 }, (_, i) => { const u = i / 699; return { v: baan.getPoint(u), u } })
function naarLijn(x, z, a, b) { const dx = b[0] - a[0], dz = b[1] - a[1], t = klem(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)); return hypot(x - a[0] - dx * t, z - a[1] - dz * t) }
const STENEN = [], STAP = []
function vrij(x, z, r, top) {
  if (vanOever(x, z) < r * 0.55 + 0.3 || hypot(x, z) > 12) return false
  if (x > TERRAS.x0 - r - 0.1 && x < TERRAS.x1 + r + 0.1 && z > TERRAS.z0 - r - 0.1 && z < TERRAS.z1 + r + 0.1) return false
  if (x > -7.2 - r && x < -5.2 + r && z > -7.6 && z < -4.8) return false            // trap
  if (z > -6.75 - r && z < -5.95 + r && x > -5.4 && x < 3.2) return false           // muur
  if (hypot(x - 4.6, z + 4.6) < 1.5 + r) return false                               // waterval en beekloop
  for (let i = 1; i < PAD.length; i++) if (naarLijn(x, z, PAD[i - 1], PAD[i]) < r + 0.42) return false
  const y = hoogte(x, z) + top
  for (const { v } of baanPunten) if (v.y < y + 0.7 && hypot(v.x - x, v.z - z) < r + 0.6) return false
  for (const f of FOTOS) { const c = ROUTE[f.bij]; if (naarLijn(x, z, [c[0], c[2]], [f.x, f.z]) < r + (top > 0.75 ? 1.15 : 0.25)) return false }
  for (const s of STENEN) if (hypot(s.x - x, s.z - z) < (s.r + r) * 0.8) return false
  for (const s of PLANTEN) if (hypot(s.x - x, s.z - z) < (s.r + r) * 0.54) return false
  return true
}

const HAND = 0.66                      // tot hier tekent het potlood, daarna vullen de planten zich in
function punt(t) {
  let a = 0, b = SPOOR.length - 1; if (t >= SPOOR[b].t) return { ...SPOOR[b], op: 0 }
  while (b - a > 1) { const m = (a + b) >> 1; SPOOR[m].t <= t ? (a = m) : (b = m) }
  const p = SPOOR[a], q = SPOOR[b], k = klem((t - p.t) / (q.t - p.t || 1)), z = q.los ? k * k * (3 - 2 * k) : k
  return { x: p.x + (q.x - p.x) * z, z: p.z + (q.z - p.z) * z, op: q.los ? sin(PI * k) * min(1, 0.25 + 0.2 * hypot(q.x - p.x, q.z - p.z)) : 0 }
}

export function bouw(dichtheid = 1) {
  dicht = dichtheid
  // vijver
  teken(Array.from({ length: 97 }, (_, i) => oeverPunt((i / 96) * TAU)), 1.6)
  teken(Array.from({ length: 73 }, (_, i) => oeverPunt((i / 72) * TAU, -0.75)), 0.9)
  // terras: tegels van 90 bij 90, iets over het water
  tint = TINT.tegel
  const nx = 5, nz = 4, bx = (TERRAS.x1 - TERRAS.x0) / nx, bz = (TERRAS.z1 - TERRAS.z0) / nz
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) blok(TERRAS.x0 + i * bx + 0.012, TERRAS.x0 + (i + 1) * bx - 0.012, TERRAS.y - 0.13, TERRAS.y, TERRAS.z0 + j * bz + 0.012, TERRAS.z0 + (j + 1) * bz - 0.012)
  blok(TERRAS.x0 + 0.15, TERRAS.x1 - 0.55, -0.6, TERRAS.y - 0.13, TERRAS.z0 + 0.15, TERRAS.z1 - 0.2, 0.62)
  const { x0, x1, z0, z1 } = TERRAS
  teken([[x0, z0], [x1, z0], [x1, z1], [x0, z1], [x0, z0]], 1.3)
  for (let i = 1; i < nx; i++) teken([[x0 + i * bx, z0], [x0 + i * bx, z1]], 0.6)
  for (let j = 1; j < nz; j++) teken([[x0, z0 + j * bz], [x1, z0 + j * bz]], 0.6)
  // trap naar het hogere deel
  for (let i = 0; i < 4; i++) { const za = -5.05 - i * 0.38, y = 0.34 + (i + 1) * 0.125; blok(-6.85, -5.55, -0.1, y, za - 0.46, za); teken([[-6.85, za], [-5.55, za], [-5.55, za - 0.38], [-6.85, za - 0.38]], 0.6) }
  tint = TINT.steen
  // muurtje van gestapelde steen
  for (let laag = 0; laag < 3; laag++) for (let x = -5.2 + (laag % 2) * 0.35; x < 2.8;) { const l = tussen(0.6, 1.15), e = min(x + l, 3); blok(x + 0.01, e - 0.01, -0.02 + laag * 0.3, 0.27 + laag * 0.3, -6.42 + tussen(-0.02, 0.02), -6.08 + tussen(-0.02, 0.02), 0.94); x = e }
  teken([[-5.2, -6.08], [3, -6.08], [3, -6.42], [-5.2, -6.42], [-5.2, -6.08]], 1)
  // stapstenen
  const pad = new THREE.CatmullRomCurve3(PAD.map(([x, z]) => new THREE.Vector3(x, 0, z))), n = 15
  for (let i = 0; i <= n; i++) {
    const v = pad.getPointAt(i / n), r = tussen(0.31, 0.38); STAP.push([v.x, v.z]); const g = new THREE.CylinderGeometry(r, r * 1.04, 0.1, 11), p = g.attributes.position, f = toeval() * 9
    for (let k = 0; k < p.count; k++) { const h = atan2(p.getZ(k), p.getX(k)), q = 1 + 0.07 * sin(h * 2 + f) + 0.05 * sin(h * 3 - f); p.setX(k, p.getX(k) * q); p.setZ(k, p.getZ(k) * q) }
    g.translate(v.x, hoogte(v.x, v.z) + 0.035, v.z); voegToe(g, (x, y, z, ny) => (ny > 0.5 ? 1 : 0.7), 30); teken(ring(v.x, v.z, r, 12, 0.05), 0.42)
  }
  merk = MERK.vijver
  // stenen langs de oever, niet onder het terras en niet in de waterval
  for (let h = 0; h < TAU;) {
    const r = tussen(0.27, 0.5), [x, z] = oeverPunt(h, 0.1)
    if (!(x < TERRAS.x1 + 0.35 && z < TERRAS.z1 + 0.35 && z > TERRAS.z0 - 0.3) && hypot(x - 3.5, z + 3.5) > 0.95) { steen(x, z, r, 0.72); STENEN.push({ x, z, r, vijver: true }) }
    h += (r * 1.72) / oever(h)
  }
  // waterval: twee grote stenen, een plaat ertussen en de beekloop erboven
  for (const [x, z, r] of [[4.55, -2.75, 0.8], [2.75, -4.55, 0.82], [5.5, -3.7, 0.6], [3.9, -5.5, 0.55], [4.5, -4.5, 0.5]]) { steen(x, z, r, x === 4.5 ? 0.35 : 0.95); STENEN.push({ x, z, r, vijver: true }) }
  merk = MERK.waterval
  const plaat = new THREE.BoxGeometry(1.5, 0.13, 1.0); plaat.rotateY(-PI / 4 + PI / 2); plaat.translate(3.82, 0.6, -3.82); voegToe(plaat, (x, y, z, ny) => (ny > 0.5 ? 1 : 0.7))
  const rug = new THREE.BoxGeometry(1.4, 1.1, 0.5); rug.rotateY(PI / 4); rug.translate(4.0, 0.0, -4.0); voegToe(rug, () => 0.5)
  teken([[3.2, -4.4], [3.1, -3.95], [3.95, -3.1], [4.4, -3.2]], 1)
  merk = 0
  // losse zwerfkeien
  for (const [x, z, r] of [[-7.6, 2.9, 0.62], [3.6, 7.2, 0.7], [7.9, -5.6, 0.75], [-2.9, 9.2, 0.5], [9.3, 4.2, 0.6]]) if (vrij(x, z, r, r)) { steen(x, z, r, 0.8); STENEN.push({ x, z, r }) }
  tint = TINT.hout
  // de plantafel op het terras
  { const { x, z, b, d, y } = TAFEL; blok(x - b / 2, x + b / 2, y - 0.05, y, z - d / 2, z + d / 2); for (const i of [-1, 1]) for (const j of [-1, 1]) blok(x + i * (b / 2 - 0.12) - 0.035, x + i * (b / 2 - 0.12) + 0.035, TERRAS.y, y - 0.05, z + j * (d / 2 - 0.12) - 0.035, z + j * (d / 2 - 0.12) + 0.035, 0.8) }
  tint = TINT.groen
  // waterlelies: bladeren op de vaste waterhoogte
  merk = MERK.vijver
  LELIES.forEach(([x, z], i) => { for (let k = 0; k < 6; k++) { const h = k * 2.4 + i, a = 0.17 * Math.sqrt(k) * 1.15, r = 0.12 + 0.05 * ((k * 7 + i) % 3) / 2, g = new THREE.CircleGeometry(r, 18, h, TAU - 0.4); g.rotateX(-PI / 2); g.translate(x + cos(h) * a, WATER + 0.012 + k * 0.0015, z + sin(h) * a); voegToe(g, () => 0.92, 40) } teken(ring(x, z, 0.36, 16, 0.12), 0.42) })
  merk = 0; const SCHEIDING = volg; potlood = false
  // bomen
  for (const [x, z, h, r] of [[-12.1, -6.2, 4.7, 1.9], [-7.4, -10.4, 4.4, 1.7], [11.2, -7.4, 4.9, 2.0], [10.3, 1.2, 4.3, 1.7], [-9.4, 7.0, 4.5, 1.8], [8.6, 8.2, 4.6, 1.8], [1.2, -12.7, 4.5, 1.8]]) { boom(x, z, h, r); PLANTEN.push({ x, z, r: 0.6, soort: "krentenboom", h }) }
  // borders: groepen van één soort die terugkomen, laag langs pad, water en terras, hoog achterin
  const GROEP = Array.from({ length: 58 }, () => { const h = toeval() * TAU, a = Math.sqrt(toeval()) * 11.8; return { x: cos(h) * a, z: sin(h) * a, k: toeval() } })
  const LAAG = ["lavendel", "schapengras", "rudbeckia", "lavendel", "zonnehoed", "schapengras", "lavendel"], MIDDEN = ["zonnehoed", "roos", "duizendknoop", "vingerhoed", "rudbeckia", "hortensia"], HOOG = ["hortensia", "vingerhoed", "roos", "duizendknoop", "zonnehoed", "zonnehoed", "lavendel"]
  const MAAT = { roos: [0.42, 0.6, 0.95, 1.3], hortensia: [0.42, 0.6, 0.85, 1.1], vingerhoed: [0.24, 0.32, 1.0, 1.4], lavendel: [0.24, 0.34, 0.46, 0.58], zonnehoed: [0.26, 0.36, 0.72, 0.92], rudbeckia: [0.26, 0.36, 0.55, 0.7], duizendknoop: [0.34, 0.48, 0.85, 1.1], kattenstaart: [0.24, 0.34, 0.9, 1.2], canna: [0.3, 0.38, 1.15, 1.45], schapengras: [0.2, 0.3, 0.34, 0.44] }
  let riet = 0
  for (let i = 0, over = 0; i < 30000 && over < 640; i++) {
    const h = toeval() * TAU, a = Math.sqrt(toeval()) * 11.7, x = cos(h) * a, z = sin(h) * a, d = vanOever(x, z), t1 = toeval(), t2 = toeval()
    let g = GROEP[0], b = 1e9; for (const o of GROEP) { const q = hypot(o.x - x, o.z - z); if (q < b) { b = q; g = o } }
    let pad = 9; for (let k = 1; k < PAD.length; k++) pad = min(pad, naarLijn(x, z, PAD[k - 1], PAD[k]))
    const rand = min(d, pad, hypot(max(TERRAS.x0 - x, 0, x - TERRAS.x1), max(TERRAS.z0 - z, 0, z - TERRAS.z1))), uit = (l) => l[Math.floor(g.k * l.length)]
    let id = rand < 1.7 ? uit(LAAG) : rand < 3.4 ? uit(MIDDEN) : uit(HOOG)
    if (d < 1.7 && g.k > 0.55 && pad > 1) id = "kattenstaart"
    if (riet < 5 && hypot(x - 4.6, z + 4.6) < 3 && d < 2.6) id = "canna"
    const M = MAAT[id], r = M[0] + (M[1] - M[0]) * t1, top = M[2] + (M[3] - M[2]) * t2
    if (!vrij(x, z, r, top)) continue
    if (id === "canna") riet++
    plant(id, x, z, r, top); PLANTEN.push({ x, z, r, soort: id, h: top }); over++
  }
  gazon(); omlijsting(); vijvergras(); tint = TINT.steen
  const m = plan.t.reduce((a, t) => max(a, t), 0), naar = (t) => (t <= SCHEIDING ? (t / SCHEIDING) * HAND : HAND + ((t - SCHEIDING) / (m - SCHEIDING)) * (1 - HAND))
  plan.t = plan.t.map(naar); for (const p of SPOOR) p.t = naar(p.t)
  verdeel(); return { vlak, lijn, plan }
}

/* ---------- het beeld ---------- */
// wind: elke plant buigt vanuit de voet, blaadjes trillen aan de punt
const WIND = "vP=aX.w>.5||aX.y>2.?-1.:abs(aX.x-1.)<.5?1.:0.;vB=vec3(aY.xy/255.,aX.w);vA=aY.w/255.;vL=aX.z/100.;vE=aX.w+aX.y<.5?(aX.x<.5?2.:1.):0.;{float bw=aX.y/255.;float vl=(.62+.38*sin(uTijd*.27+position.x*.12))*uWind;float g=sin(uTijd*.95+position.x*.45+position.z*.3)*.55+sin(uTijd*2.2+position.x*1.3-position.z*.9)*.3+sin(uTijd*4.1+position.z*3.1+position.x*2.)*.15;transformed.xz+=vec2(.85,.5)*(g+.25)*bw*.2*vl;transformed.y-=abs(g)*bw*.03*vl;{vec2 lw=position.xz-uLoper.xy;float ld=length(lw);transformed.xz+=lw/max(ld,.05)*bw*uLoper.z*(1.-smoothstep(.25,1.3,ld))*(1.-smoothstep(1.6,2.4,position.y))*.6;}if(aX.w>.5)transformed+=normal*sin(uTijd*3.3+position.x*9.+position.y*7.)*(1.-aY.y/255.)*.009*vl;}"
const BLADDEEL = "uniform float uHout;varying float vP;varying vec3 vB;varying float vA,vL,vE;uniform mediump sampler2DArray uBlad;vec4 blaadje(){vec4 t=texture(uBlad,vB,.7);vec2 d=fwidth(vB.xy)*256.;float ver=max(0.,log2(max(max(d.x,d.y),1.)));t.a*=1.+(ver+.5)*.3;t.rgb=mix(t.rgb,vec3(.80),vB.z<7.5?clamp(ver*.3,0.,.85):0.);return vB.z<.5?vec4(1.):t;}float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}"
const MASKER = /* glsl */`
uniform float uKleur,uWit,uLijn,uAvond,uDim,uTijd,uAarde,uDiep,uGeen,uVal; uniform vec3 uLucht;
float ruis(vec2 p){return sin(p.x*1.7+sin(p.y*1.3))*.5+sin(p.y*2.1-p.x*.8)*.35+sin(p.x*5.3+p.y*4.7)*.15;}
// steen en water volgen de kruiwagen van west naar oost, de planten van oost naar west
float witRand(vec3 w){return uWit*27.-1.6-(distance(w.xz,vec2(-10.,0.))+ruis(w.xz)*.8);}
float kleurRand(vec3 w){return smoothstep(0.,2.2,uKleur*29.-1.8-(distance(w.xz,vec2(10.,0.))+ruis(w.xz*1.4)*1.1));}
float plantRand(vec3 w){return uKleur<=0.?-1.:uKleur*32.-1.8-(distance(w.xz,vec2(10.,0.))+ruis(w.xz*1.4)*1.1);}   // eerst even wit, dan in kleur
bool vijverWeg(vec3 w){return uGeen>0.&&uGeen*9.-.6>distance(w.xz,vec2(1.,-1.))+ruis(w.xz)*.5;}
vec3 lucht(vec3 k,vec3 w){float a=smoothstep(17.,46.,distance(w,cameraPosition));return mix(k,uLucht,a);}`

export function tekenPlan(c, b, h) {
  const m = b / 1700; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = "#fbfaf7"; c.fillRect(0, 0, b, h); c.setTransform(m, 0, 0, m, 0, 0); const H = h / m
  c.fillStyle = "#212529"; c.textAlign = "left"; c.textBaseline = "alphabetic"; c.font = "700 92px Syne, sans-serif"; c.fillText("Beplantingsplan", 70, 142)
  c.font = "500 38px Montserrat, sans-serif"; const n = SOORTEN.reduce((a, o) => a + o.aantal, 0); c.fillText(`Voorbeeldtuin, ${SOORTEN.length} soorten, ${n} planten en bomen`, 72, 206)
  c.save(); c.beginPath(); c.rect(40, 236, 1620, H - 276); c.clip(); const S = 66, X = (x) => 850 + x * S, Z = (z) => 236 + (H - 276) / 2 + (z + 0.4) * S
  c.beginPath(); for (let i = 0; i <= 96; i++) { const [x, z] = oeverPunt((i / 96) * TAU); c.lineTo(X(x), Z(z)) } c.fillStyle = "#dfe3e4"; c.fill()
  c.strokeStyle = "#212529"; c.lineJoin = "round"; c.globalAlpha = 0.62; c.lineWidth = 2.2
  for (const l of STREKEN) { c.beginPath(); for (const [x, z] of l) c.lineTo(X(x), Z(z)); c.stroke() }
  c.globalAlpha = 1; c.textAlign = "center"; c.textBaseline = "middle"; c.font = "700 27px Montserrat, sans-serif"
  // per soort op een paar plekken het nummer, ver genoeg uit elkaar om te lezen
  const bezet = []; for (let ronde = 0; ronde < 5; ronde++) for (const o of SOORTEN) { const v = o.plek.find((p) => hypot(p.x, p.z) < 10.6 && bezet.every((q) => hypot(q.x - p.x, q.z - p.z) > (q.nr === o.nr ? 2.6 : 0.95))); if (!v) continue; bezet.push({ x: v.x, z: v.z, nr: o.nr }); c.fillStyle = "#ff5b04"; c.beginPath(); c.arc(X(v.x), Z(v.z), 24, 0, TAU); c.fill(); c.fillStyle = "#212529"; c.fillText(o.nr, X(v.x), Z(v.z) + 1) }
  c.restore()
}

/* ---------- stel je tuin samen ---------- */
export const KEUZES = {
  vijver: { naam: "Vijver", opties: [["waterval", "Met waterval"], ["stil", "Stil water"], ["geen", "Geen vijver"]] },
  terras: { naam: "Terras", opties: [["zandsteen", "Zandsteen"], ["grijs", "Grijze tegel"], ["hout", "Hout"]] },
  planten: { naam: "Beplanting", opties: [["kleurrijk", "Kleurrijk"], ["wit", "Wit en zacht"], ["paars", "Paars en roze"]] },
}
const STANDAARD = { vijver: "waterval", terras: "zandsteen", planten: "kleurrijk" }
const VERF = {
  zandsteen: {}, grijs: { tegel: "#93979a" }, hout: { tegel: "#a67c55" }, kleurrijk: {},
  wit: { roze: "#f4e6e6", geel: "#f3ebc4", paars: "#dedeee", magenta: "#f0e6ee", koraal: "#f2dfd8", zalm: "#f8f0e8", rood: "#f6ead8" },
  paars: { roze: "#d98fc6", geel: "#c9a9e4", paars: "#7f6cc4", koraal: "#b0509c", zalm: "#e7c2e2", rood: "#9a4aa4" },
}

export function maakBeeld(doek, { klein }) {
  const r = new THREE.WebGLRenderer({ canvas: doek, context: doek.getContext("webgl2", { alpha: false, antialias: true, powerPreference: "high-performance" }), antialias: true })   // zonder doorzichtigheid, anders schijnt de pagina door de bladranden
  r.setPixelRatio(min(devicePixelRatio || 1, klein ? 1.5 : 1.5)); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap
  const s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(42, 1, 0.08, 120)
  const PAPIER = new THREE.Color("#f8f9fa"), NACHT = new THREE.Color("#1f1a16")
  const U = { uPal: { value: Object.values(KLEUR).map((k) => { const c = new THREE.Color(k); return new THREE.Vector3(c.r, c.g, c.b) }) }, uKleur: { value: 0 }, uWind: { value: 0 }, uBlad: { value: bladeren() }, uWit: { value: 0 }, uLijn: { value: 0 }, uAvond: { value: 0 }, uDim: { value: 0 }, uTijd: { value: 0 }, uAarde: { value: 0 }, uDiep: { value: 0 }, uLucht: { value: PAPIER.clone() }, uTeken: { value: 0 }, uPlan: { value: 1 }, uGeen: { value: 0 }, uVal: { value: 1 }, uHout: { value: 0 }, uLoper: { value: new THREE.Vector3(0, 0, 0) }, uPlons: { value: Array.from({ length: 6 }, () => new THREE.Vector3(0, 0, -99)) } }
  s.background = new THREE.Color().copy(PAPIER)

  const { vlak, lijn, plan } = bouw(klein ? 0.5 : 1)
  const maakGeo = (o) => { const g = new THREE.BufferGeometry(); for (const [k, a, n] of o) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); return g }

  // licht
  const hemel = new THREE.HemisphereLight("#f4f6fa", "#b9b0a3", 1.45), zon = new THREE.DirectionalLight("#ffefd9", 1.75)
  zon.position.set(-9, 15, 7); zon.castShadow = true; zon.shadow.mapSize.setScalar(klein ? 1536 : 3072)
  Object.assign(zon.shadow.camera, { left: -16.5, right: 16.5, top: 16.5, bottom: -16.5, near: 1, far: 46 }); zon.shadow.bias = -0.0006; zon.shadow.normalBias = 0.03; zon.shadow.radius = 5
  s.add(hemel, zon)
  const LAMPEN = [[-2.7, 6.2], [-5.45, 2.9], [-2.4, -1.36], [4.0, -2.9], [-5.2, -6.0], [6.0, 3.0]].map(([x, z], i) => {
    const y = i === 3 ? 0.25 : i === 2 ? 0.12 : max(hoogte(x, z), 0) + 0.45, l = new THREE.PointLight("#ffb066", 0, 7, 1.7); l.position.set(x, y, z); s.add(l)
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 8), new THREE.MeshBasicMaterial({ color: "#ffd9a8", transparent: true, opacity: 0 })); b.position.copy(l.position); s.add(b); return { l, b }
  })

  // wit model
  const patch = (m, { grond } = {}) => {
    const kleurig = m.isMeshLambertMaterial && !grond
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U)
      sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>\nvarying vec3 vW; uniform float uDiep,uGeen;${grond ? "" : "attribute vec4 aX,aY;varying vec3 vB;varying float vA,vL,vE;uniform float uTijd,uWind;uniform vec3 uLoper;varying float vP;"}${kleurig ? `uniform vec3 uPal[${Object.keys(KLEUR).length}];varying vec3 vT;` : ""}`).replace("#include <beginnormal_vertex>", grond ? "#include <beginnormal_vertex>\nif(position.y<-.02&&distance(position.xz,vec2(1.,-1.))<6.5)objectNormal=normalize(mix(objectNormal,vec3(0.,1.,0.),uGeen));" : "#include <beginnormal_vertex>").replace("#include <begin_vertex>", `#include <begin_vertex>\n${grond ? "transformed.y*=uDiep;if(distance(position.xz,vec2(1.,-1.))<6.5)transformed.y=mix(transformed.y,max(transformed.y,-.02),uGeen);" : ""} vW=transformed;${grond ? "" : WIND}${kleurig ? "vT=uPal[int(aX.x+.5)]*mix(vec3(1.),mix(vec3(.80,.90,.70),vec3(1.16,1.08,1.12),aY.z/255.),step(.5,aX.w))*(.84+.32*fract(sin(dot(floor(position.xz*2.3),vec2(12.98,78.23)))*43758.5));" : ""}`)
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vW;${grond ? "" : BLADDEEL}${kleurig ? "varying vec3 vT;" : ""}${MASKER}`)
      if (!grond) sh.fragmentShader = sh.fragmentShader.replace("#include <clipping_planes_fragment>", "#include <clipping_planes_fragment>\nif(vA>.5?kleurRand(vW)<.03:vP<-.5?plantRand(vW)<0.:witRand(vW)<0.)discard;if(vA>.1&&vA<.5){bool vw=vijverWeg(vW);if(vA<.3?(vw||uVal<.5):vA<.42?vw:!vw)discard;}vec4 bt=blaadje();" + (kleurig ? "diffuseColor.a=clamp((bt.a-.5)/max(fwidth(bt.a),.15)+.5,0.,1.);if(diffuseColor.a<.03)discard;" : "if(bt.a<.5)discard;"))
      if (m.isMeshLambertMaterial) sh.fragmentShader = sh.fragmentShader.replace("#include <opaque_fragment>", grond ? `
        float wr=smoothstep(-.15,.5,witRand(vW)); float korrel=fract(sin(dot(floor(vW.xz*38.),vec2(12.98,78.23)))*43758.5);
        float hark=.5+.5*sin((vW.x*.8+vW.z*.6)*26.+ruis(vW.xz*1.1)*3.2);float kluit=ruis(vW.xz*7.3+ruis(vW.zx*5.1)*2.);
        vec3 licht=outgoingLight; vec3 aarde=licht*mix(vec3(.135,.088,.058),vec3(.30,.205,.14),clamp(.3+hark*.16+korrel*.22+kluit*.2+ruis(vW.xz*.7)*.16,0.,1.))*1.25;
        outgoingLight=mix(mix(uLucht,aarde,uAarde),licht*mix(vec3(.93,.92,.90),mix(vec3(.30,.25,.15),vec3(.27,.35,.14),max(smoothstep(-.7,.2,ruis(vW.xz*1.3)),uGeen*(1.-smoothstep(5.5,6.5,distance(vW.xz,vec2(1.,-1.))))))*(.85+korrel*.3),kleurRand(vW)),wr);
        outgoingLight*=1.-.9*uDim; outgoingLight=lucht(outgoingLight,vW);
        outgoingLight=mix(outgoingLight,uLucht,smoothstep(9.6,13.4,length(vW.xz)-kleurRand(vW)*7.+ruis(vW.xz*.8)*.7));
        #include <opaque_fragment>` : `
        float kr=kleurRand(vW);vec3 kl=vT;if(vP>.5&&uHout>0.){float pz=(vW.z+5.)/.15,pr=fract(pz),ph=fract(sin(floor(pz)*91.7)*4375.5);kl*=mix(1.,(.8+.34*ph)*(.93+.07*sin(vW.x*31.+ph*40.+sin(vW.x*7.)*2.))*(.45+.55*smoothstep(0.,.07,min(pr,1.-pr))),uHout);}if(vE>.5){float a=n3(vW*5.+20.),b=n3(vW*21.+40.),c=n3(vW*74.+60.),d=mix(.5,a*.4+b*.34+c*.26,smoothstep(16.,5.,distance(vW,cameraPosition))*.5+.5);outgoingLight*=mix(1.,.66+.68*d,vE>1.5?1.:.6);if(vE>1.5){float ad=1.-smoothstep(.0,.07,abs(n3(vW*3.1+9.)-.5));kl=mix(kl,kl*vec3(1.12,1.,.86),a);outgoingLight*=1.-.1*ad*b;kl=mix(kl,vec3(.20,.27,.10),smoothstep(.52,.74,n3(vW*2.6+5.)*.7+b*.3+(.12-vW.y)*.16)*.75);}}outgoingLight*=vL*mix(vec3(dot(bt.rgb,vec3(.4,.4,.2))),bt.rgb*kl*(vB.z>.5?1.5:1.14),kr);
        outgoingLight*=1.-.9*uDim; outgoingLight=lucht(outgoingLight,vW);
        #include <opaque_fragment>`)
    }
    m.customProgramCacheKey = () => m.type + (grond ? "g" : "w"); return m
  }
  const witMat = patch(new THREE.MeshLambertMaterial({ color: "#e9e6e0", side: THREE.DoubleSide, alphaToCoverage: true })), diepMat = patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }))
  // in vakken van vier meter: wat buiten beeld valt, hoeft niet getekend te worden
  const wit = new THREE.Group(), vakken = new Map(); s.add(wit)
  for (let i = 0; i < vlak.p.length / 3; i += 3) { const k = Math.floor((vlak.p[i * 3] + 24) / 4) * 20 + Math.floor((vlak.p[i * 3 + 2] + 24) / 4); let l = vakken.get(k); if (!l) vakken.set(k, (l = [])); l.push(i) }
  for (const l of vakken.values()) {
    const P = new Float32Array(l.length * 9), N = new Int8Array(l.length * 12), X = new Uint8Array(l.length * 12), Y = new Uint8Array(l.length * 12)
    l.forEach((i, j) => { for (let k = 0; k < 9; k++) P[j * 9 + k] = vlak.p[i * 3 + k]; for (let k = 0; k < 12; k++) { X[j * 12 + k] = vlak.x[i * 4 + k]; Y[j * 12 + k] = vlak.y[i * 4 + k] } for (let k = 0; k < 3; k++) for (let a = 0; a < 3; a++) N[j * 12 + k * 4 + a] = klem(vlak.n[(i + k) * 3 + a], -1, 1) * 127 })
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.BufferAttribute(N, 4, true)); g.setAttribute("aX", new THREE.BufferAttribute(X, 4)); g.setAttribute("aY", new THREE.BufferAttribute(Y, 4))
    const m = new THREE.Mesh(g, witMat); m.customDepthMaterial = diepMat; m.castShadow = m.receiveShadow = true; wit.add(m)
  }

  // grond
  const gg = new THREE.PlaneGeometry(42, 42, 300, 300); gg.rotateX(-PI / 2); const gp = gg.attributes.position
  for (let i = 0; i < gp.count; i++) gp.setY(i, hoogte(gp.getX(i), gp.getZ(i))); gg.computeVertexNormals()
  const grond = new THREE.Mesh(gg, patch(new THREE.MeshLambertMaterial({ color: "#ffffff" }), { grond: true })); grond.receiveShadow = true; s.add(grond)

  // lijnen
  const lijnMat = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false,
    vertexShader: "varying vec3 vW;void main(){vW=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);gl_Position.z-=.0006*gl_Position.w;}",
    fragmentShader: `varying vec3 vW;${MASKER}
      void main(){float r=uLijn*13.5-(distance(vW.xz,vec2(1.,-1.))*.62+max(vW.y,0.)*1.05+ruis(vW.xz)*.3);if(r<0.)discard;
      float na=smoothstep(0.,.8,witRand(vW));float a=mix(.62,.0,na)*(1.-smoothstep(14.,34.,distance(vW,cameraPosition))*.6);
      vec3 k=mix(vec3(.014),vec3(1.,.105,.0),(1.-smoothstep(0.,.55,r))*step(uLijn,.985));gl_FragColor=vec4(k,a);
      #include <colorspace_fragment>
      }` })
  const lijnen = new THREE.LineSegments(maakGeo([["position", lijn.p, 3]]), lijnMat); lijnen.frustumCulled = false; s.add(lijnen)
  const planMat = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: "attribute float aT,aK;attribute vec2 aN;uniform float uDiep;varying float vT,vK;varying vec3 vW;void main(){vT=aT;vK=aK;vec3 p=position;p.y=(p.y-.04)*uDiep+.04;float b=clamp(distance(p,cameraPosition)*.00125,.006,.045);p.xz+=aN*aK*b;vW=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}",
    fragmentShader: `varying float vT,vK;varying vec3 vW;uniform float uTeken,uPlan;${MASKER}
      void main(){float r=uTeken*1.001-vT;if(r<0.)discard;float g=fract(sin(dot(floor(vW.xz*46.),vec2(12.98,78.23)))*43758.5);float druk=.72+.28*sin(vT*900.+vW.x*2.);
      vec3 k=mix(vec3(.022),vec3(.86,.83,.78),uAarde);k=mix(k,vec3(1.,.105,0.),(1.-smoothstep(0.,.012,r))*step(uTeken,.99)*step(${HAND.toFixed(3)},vT));
      gl_FragColor=vec4(k,(1.-smoothstep(.45,1.,abs(vK)))*mix(.55+.45*g,1.,uAarde)*druk*.92*uPlan);
      #include <colorspace_fragment>
      }` })
  const tekening = new THREE.Mesh(maakGeo([["position", plan.p, 3], ["aT", plan.t, 1], ["aN", plan.n, 2], ["aK", plan.k, 1]]), planMat); tekening.frustumCulled = false; s.add(tekening)

  // water: één vlak, één hoogte
  const vorm = new THREE.Shape(Array.from({ length: 96 }, (_, i) => { const h = (i / 96) * TAU, [x, z] = oeverPunt(h, 0.05 + 0.5 * Math.exp(-((h - TAU * 0.875) ** 2) / 0.05)); return new THREE.Vector2(x, -z) }))
  const wg = new THREE.ShapeGeometry(vorm); wg.rotateX(-PI / 2)
  const golf = `uniform vec3 uPlons[6];vec2 helling(vec2 p){vec2 q=p-vec2(3.3,-3.3);float d=length(q);float v=exp(-d*.55);vec2 h=normalize(q+.001)*cos(d*9.-uTijd*4.2)*v*.16*uVal;for(int i=0;i<6;i++){vec2 w=p-uPlons[i].xy;float a=uTijd-uPlons[i].z,l=length(w),e=l-a*.85;if(a>0.&&a<4.)h+=w/(l+.01)*sin(e*21.)*exp(-e*e*18.)*exp(-a*1.05)*.3;}
    h+=vec2(cos(p.x*2.3+p.y*1.1+uTijd*.7),sin(p.y*2.7-p.x*.9+uTijd*.6))*.022;h+=vec2(cos(p.y*6.1+uTijd*1.1+p.x*3.),sin(p.x*6.7-uTijd*.9))*.012;return h;}`
  const water = new THREE.Mesh(wg, new THREE.ShaderMaterial({ uniforms: U, transparent: true,
    vertexShader: "varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}",
    fragmentShader: `varying vec3 vW;${MASKER}${golf}
      void main(){float m=witRand(vW);if(m<0.||vijverWeg(vW))discard;vec2 h=helling(vW.xz);vec3 n=normalize(vec3(-h.x,1.,-h.y));vec3 v=normalize(cameraPosition-vW);
      float f=.05+.95*pow(1.-max(dot(n,v),0.),3.6);vec3 q=reflect(-v,n);
      float boom=smoothstep(.1,.42,q.y+.12*sin(q.x*8.+q.z*3.)+.06*sin(q.z*17.-q.x*9.));
      vec3 dag=mix(vec3(.10,.125,.13),vec3(.20,.24,.24),.5+.5*n.x);vec3 sp=mix(vec3(.30,.31,.30),vec3(.86,.86,.84),boom);
      dag=mix(dag,vec3(.045,.075,.06),kleurRand(vW)*.8);sp=mix(sp,mix(vec3(.12,.17,.09),vec3(.84,.88,.88),boom),kleurRand(vW));vec3 k=mix(dag,sp,clamp(f+.14,0.,1.));k+=pow(max(dot(q,normalize(vec3(-9.,15.,7.))),0.),220.)*.8*(1.-uAvond);
      vec3 nacht=mix(vec3(.006,.008,.010),vec3(.05,.042,.036),f);float gl=0.;vec2 ls[3];ls[0]=vec2(4.,-2.9);ls[1]=vec2(-2.1,-.75);ls[2]=vec2(-5.4,2.9);
      for(int i=0;i<3;i++){vec3 d=normalize(vec3(ls[i].x,.7,ls[i].y)-vW);gl+=pow(max(dot(q,d),0.),38.);}
      nacht+=vec3(1.,.42,.13)*gl*.7;k=mix(k,nacht,uAvond);
      float sch=exp(-length(vW.xz-vec2(3.28,-3.28))*2.6)*(.55+.45*sin(length(vW.xz-vec2(3.3,-3.3))*24.-uTijd*7.+ruis(vW.xz*9.)*3.));k=mix(k,vec3(.92)*mix(1.,.3,uAvond),clamp(sch*uVal,0.,1.));
      k*=1.-.9*uDim;k=lucht(k,vW);gl_FragColor=vec4(k,smoothstep(0.,.5,m)*.96);
      #include <colorspace_fragment>
      }` })); water.position.y = WATER; s.add(water)
  const vp = [], vu = [], N = 14
  for (let i = 0; i < N; i++) for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { const t = (i + b) / N, zij = (a - 0.5) * 1.12, uit = 0.62 + 0.3 * Math.sqrt(t), y = 0.68 - (0.68 - WATER) * t * t, cx = 4.0 - uit * 0.7071 * 1.0, cz = -4.0 + uit * 0.7071; vp.push(cx + zij * 0.7071, y, cz + zij * 0.7071); vu.push(a, t) }
  const val = new THREE.Mesh(maakGeo([["position", vp, 3], ["uv", vu, 2]]), new THREE.ShaderMaterial({ uniforms: U, transparent: true, side: THREE.DoubleSide, depthWrite: false,
    vertexShader: "varying vec3 vW;varying vec2 vU;void main(){vW=position;vU=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}",
    fragmentShader: `varying vec3 vW;varying vec2 vU;${MASKER}
      void main(){if(witRand(vW)<0.)discard;float x=vU.x*26.;float s=.5+.5*sin(x+sin(x*.37)*3.);float l=.5+.5*sin(x*2.7+vU.y*5.-uTijd*9.+sin(x)*2.);
      float a=(.35+.5*s*l+.25*vU.y)*smoothstep(0.,.05,vU.x)*smoothstep(1.,.95,vU.x);vec3 k=mix(vec3(.80,.84,.85),vec3(.55,.36,.22),uAvond)*(1.-.9*uDim);gl_FragColor=vec4(k,a);
      #include <colorspace_fragment>
      }` })); val.frustumCulled = false; s.add(val)

  // foto's: echt werk, in kleur, op een eigen standaard
  const lader = new THREE.TextureLoader(), zwart = new THREE.MeshBasicMaterial({ color: "#212529", transparent: true })
  const panelen = FOTOS.map((f, i) => {
    const g = new THREE.Group(), c = ROUTE[f.bij], h = f.b / f.r, y = max(hoogte(f.x, f.z), f.bij === 17 ? 0 : -9)
    const t = lader.load(f.bron); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
    const beeld = new THREE.Mesh(new THREE.PlaneGeometry(f.b, h), new THREE.MeshBasicMaterial({ map: t, transparent: true })); beeld.position.z = 0.03; beeld.userData.foto = i
    const rug = new THREE.Mesh(new THREE.BoxGeometry(f.b + 0.03, h + 0.03, 0.04), zwart.clone()); g.add(beeld, rug)
    for (const k of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.03, f.op + h / 2, 0.03), rug.material); p.position.set(k * f.b * 0.36, -f.op / 2 - 0.02, -0.03); g.add(p) }
    g.position.set(f.x, y + f.op + (h > 1.9 ? 0.05 : 0), f.z); g.rotation.y = atan2(c[0] - f.x, c[2] - f.z); s.add(g); return { g, beeld, rug, f }
  })

  const NETTEN = [maakLoopnet(), maakLoopnet(true)], net = NETTEN[0]
  for (const p of PLEKKEN) {
    if (p.foto !== undefined) { const f = FOTOS[p.foto], c = ROUTE[f.bij], dx = c[0] - f.x, dz = c[2] - f.z, l = hypot(dx, dz) || 1, sta = (d) => [f.x + dx / l * d, f.z + dz / l * d]
      // liefst recht voor de lijst: neem de afstand waar je het minst opzij moet
      const mis = (d) => { const w = sta(d), n = net.dichtbij(...w); return hypot(n[0] - w[0], n[1] - w[1]) * 2 + abs(d - (f.b * 1.5 + 1.6)) * 0.5 }
      p.sta = sta([1.5, 1.3, 1.1, 1.7, 2, 2.4].map((k) => f.b * k + 1.6).sort((a, b) => mis(a) - mis(b))[0]); p.kijk = [f.x, vloer(f.x, f.z) + f.op, f.z] }
    p.st = net.dichtbij(...p.sta)
    const dx = p.kijk[0] - p.st[0], dz = p.kijk[2] - p.st[1], l = hypot(dx, dz) || 1
    p.bd = net.dichtbij(p.st[0] - dz / l * 1.5 + dx / l * 0.8, p.st[1] + dx / l * 1.5 + dz / l * 0.8)
  }
  // bordjes bij de plekken waar je heen kunt; alleen te zien als je zelf rondloopt
  const borden = PLEKKEN.map((o, i) => {
    const g = new THREE.Group(), c = document.createElement("canvas"); c.width = 768; c.height = 176; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
    const bord = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.24), new THREE.MeshBasicMaterial({ map: t })); bord.userData.plek = i
    const druk = () => { const x = c.getContext("2d"); x.fillStyle = "#212529"; x.fillRect(0, 0, 768, 176); x.fillStyle = "#f8f9fa"; x.font = "700 84px Syne, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(o.naam, 384, 92, 700); t.needsUpdate = true }
    druk(); document.fonts?.load("700 84px Syne").then(druk)
    const paal = new THREE.Mesh(new THREE.BoxGeometry(0.035, 1.25, 0.035), new THREE.MeshBasicMaterial({ color: "#212529" })); paal.position.set(0, -0.6, -0.03)
    g.add(bord, paal); g.position.set(o.bd[0], vloer(...o.bd) + 1.2, o.bd[1]); g.visible = false; s.add(g); return g
  })

  // het potlood: zeskantig, oranje, met een echte punt
  function maakPotlood() {
    const g = new THREE.Group(), stof = (c) => new THREE.MeshLambertMaterial({ color: c, flatShading: true })
    const deel = (rb, ro, l, y, c, n = 6) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(rb, ro, l, n), stof(c)); m.position.y = y + l / 2; g.add(m); return m }
    deel(0.034, 0.004, 0.13, 0, "#2a2a2a", 12); deel(0.15, 0.034, 0.42, 0.13, "#e6c49a", 18); deel(0.17, 0.17, 6.2, 0.55, "#ff5b04"); deel(0.172, 0.172, 0.16, 6.45, "#f8f9fa"); deel(0.17, 0.17, 0.42, 6.61, "#212529")
    const c = document.createElement("canvas"); c.width = 512; c.height = 64; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace
    const druk = () => { const x = c.getContext("2d"); x.clearRect(0, 0, 512, 64); x.fillStyle = "#f8f9fa"; x.font = "700 46px Syne, sans-serif"; x.textBaseline = "middle"; x.fillText("GRØNN STUDIO", 8, 34); t.needsUpdate = true }
    druk(); document.fonts?.load("700 46px Syne", "GRØNN").then(druk)
    for (let i = 0; i < 6; i += 2) { const h = (i + 0.5) / 6 * TAU, m = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.15), new THREE.MeshBasicMaterial({ map: t, transparent: true })), n = new THREE.Vector3(sin(h), 0, cos(h)); m.position.copy(n).multiplyScalar(0.17 * 0.866 + 0.004); m.position.y = 5.5; m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3().crossVectors(n, new THREE.Vector3(0, 1, 0)), n)); g.add(m) }
    return g
  }
  const schrijf = maakPotlood(); s.add(schrijf)
  const LEUN = new THREE.Vector3(0.62, 0.66, 0.5).normalize(), OP = new THREE.Vector3(0, 1, 0)
  const vlek = document.createElement("canvas"); vlek.width = 512; vlek.height = 128; { const x = vlek.getContext("2d"); for (let i = 0; i < 260; i++) { const t = i / 259, r = 5 + t * 34, gr = x.createRadialGradient(20 + t * 440, 64, 0, 20 + t * 440, 64, r); gr.addColorStop(0, `rgba(32,32,32,${0.075 * (1 - t) ** 1.3})`); gr.addColorStop(1, "rgba(32,32,32,0)"); x.fillStyle = gr; x.fillRect(0, 0, 512, 128) } }
  const sg = new THREE.PlaneGeometry(1, 1); sg.rotateX(-PI / 2); sg.translate(0.46, 0, 0)
  const schaduw = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(vlek), transparent: true, depthWrite: false })); s.add(schaduw)

  // het complete plan op tafel, met foto's en namen van de planten
  const vel = new THREE.Group(), velStof = []; vel.position.set(TAFEL.x, TAFEL.y, TAFEL.z); s.add(vel)
  const papier = (b, h, x, z, draai, tekenOp, px, laag) => {
    const c = document.createElement("canvas"); c.width = px; c.height = Math.round(px * h / b); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
    const m = new THREE.Mesh(new THREE.PlaneGeometry(b, h), new THREE.MeshBasicMaterial({ map: t, transparent: true })); m.rotation.set(-PI / 2, 0, draai); m.position.set(x, 0.006 + laag * 0.002, z)
    const d = new THREE.Mesh(new THREE.PlaneGeometry(b + 0.02, h + 0.02), new THREE.MeshBasicMaterial({ color: "#000000", transparent: true, opacity: 0.22 })); d.rotation.copy(m.rotation); d.position.set(x + 0.006, 0.004 + laag * 0.002, z + 0.008); d.userData.schaduw = true
    vel.add(d, m); velStof.push(m, d); const doe = () => { tekenOp(c.getContext("2d"), c.width, c.height); t.needsUpdate = true }; doe(); document.fonts?.load("700 40px Syne").then(() => document.fonts.load("500 30px Montserrat")).then(doe); return { doe, m }
  }
  const beeldIn = (c, im, x, y, b, h) => {                // vullend uitsnijden; een losse bloem past er heel in
    const los = im.src.endsWith(".webp"), f = (los ? min : max)(b / im.naturalWidth, h / im.naturalHeight), w = min(im.naturalWidth, b / f), k = min(im.naturalHeight, h / f)
    c.fillStyle = "#33422f"; c.fillRect(x, y, b, h); c.drawImage(im, (im.naturalWidth - w) / 2, (im.naturalHeight - k) / 2, w, k, x + (b - w * f) / 2, y + (h - k * f) / 2, w * f, k * f)
  }
  papier(0.98, 1.06, 0, 0, 0, tekenPlan, klein ? 1100 : 1700, 0).m.userData.lijst = true
  SOORTEN.forEach((o, i) => {
    const links = i < 6, k = i % 6, im = new Image()
    const x = (links ? -1 : 1) * (k % 2 === (links ? 0 : 1) ? 0.98 : 0.67), z = (Math.floor(k / 2) - 1) * 0.43
    const kaart = papier(0.28, 0.385, x, z, [0.03, -0.02, -0.035, 0.025, 0.02, -0.03, -0.03, 0.02, 0.03, -0.025, -0.02, 0.03][i], (c, b, h) => {
      const s1 = b / 480; c.fillStyle = "#fbfaf7"; c.fillRect(0, 0, b, h); c.save(); c.scale(s1, s1); if (im.complete && im.naturalWidth) beeldIn(c, im, 22, 22, 436, 372); else { c.fillStyle = "#d9d5cd"; c.fillRect(22, 22, 436, 372) }
      c.fillStyle = "#ff5b04"; c.beginPath(); c.arc(62, 62, 34, 0, TAU); c.fill(); c.fillStyle = "#212529"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = "700 40px Montserrat, sans-serif"; c.fillText(o.nr, 62, 64)
      c.textAlign = "left"; c.textBaseline = "alphabetic"; let m = 50; do c.font = `700 ${m--}px Syne, sans-serif`; while (c.measureText(o.naam).width > 434 && m > 28); c.fillText(o.naam, 22, 456)
      c.font = "italic 500 31px Montserrat, sans-serif"; c.fillText(o.lat, 22, 502, 436); c.font = "600 33px Montserrat, sans-serif"; c.fillText(`${o.aantal} ${o.eenheid}`, 22, 562); c.font = "500 26px Montserrat, sans-serif"; c.fillStyle = "#66625b"; c.fillText(o.bron, 22, 612); c.restore()
    }, klein ? 480 : 720, 1); kaart.m.userData.lijst = true; im.onload = kaart.doe; o.laad = () => (im.src = o.foto); if (o.foto) o.laad()
  })
  const los = maakPotlood(); los.scale.setScalar(0.034); los.rotation.set(0, 0.32, -PI / 2, "YXZ"); los.position.set(0.17, 0.02, 0.47); vel.add(los)

  const kar = maakKar(vloer); s.add(kar.g)
  const leven = maakLeven({ s, cam, U, MASKER, klein, oever, VIJVER, WATER, PLANTEN, hoogte, r })
  const p = new THREE.Vector3(), q = new THREE.Vector3(), muis = { x: 0, y: 0, dx: 0, dy: 0 }
  const keuze = { ...STANDAARD }, licht = { avond: false }, hand = { x: 0, z: 0, k: 0, tot: -1 }; let vorigeTijd = -1, nacht = 0, beurt = 0
  const gl = (a, b, u) => zacht(a, b, u)
  function zet(route, tijd, vrij) {                     // route: 0 t/m EIND, het camerapunt; vrij: zelf rondlopen (lopen.js)
    const u = vrij ? vrij.u : route, m = vrij ? vrij.m : 0
    const hg = vrij ? zacht(0, 1, vrij.hoog || 0) : 0      // van bovenaf kijken tijdens het samenstellen
    U.uTijd.value = tijd
    // de gekozen tuin hoort bij zelf rondlopen; wie verder scrolt, ziet de route zoals die bedoeld is
    const dt = min(0.1, tijd - vorigeTijd), k = vorigeTijd < 0 || dt <= 0 ? 1 : 1 - Math.exp(-dt * 3.2), kies = m > 0.02 ? keuze : STANDAARD; vorigeTijd = tijd
    const naar = (w, doel, stap = 0) => { if (stap && k < 1) return w + klem(doel - w, -stap, stap); const n = w + (doel - w) * k; return abs(doel - n) < 0.004 ? doel : n }
    const geen = U.uGeen.value, stil = U.uVal.value; U.uGeen.value = naar(geen, kies.vijver === "geen" ? 1 : 0, dt / 1.3); U.uVal.value = kies.vijver === "stil" ? 0 : 1; U.uHout.value = naar(U.uHout.value, kies.terras === "hout" ? 1 : 0)
    if (geen !== U.uGeen.value || stil !== U.uVal.value) r.shadowMap.needsUpdate = true; stand.geen = U.uGeen.value > 0.5; val.visible = U.uVal.value > 0.5 && U.uGeen.value < 0.02; water.visible = U.uGeen.value < 1
    Object.keys(KLEUR).forEach((n, i) => { q2.set(VERF[kies.planten][n] || VERF[kies.terras][n] || KLEUR[n]); const v = U.uPal.value[i]; v.set(naar(v.x, q2.r), naar(v.y, q2.g), naar(v.z, q2.b)) })
    nacht = naar(nacht, licht.avond ? 1 : 0); U.uLoper.value.set(kar.st.x, kar.st.z, route > 10 || m ? 1 : 0); hand.k = naar(hand.k, tijd < hand.tot && U.uGeen.value < 0.02 ? 1 : 0)
    U.uTeken.value = (() => { const a = 0.42 + 0.1 * klem((tijd - 0.6) / 5); return a + (1 - a) * klem(u / 2.7) })(); U.uDiep.value = gl(2.7, 3.7, u); U.uAarde.value = gl(2.6, 3.6, u)
    U.uPlan.value = (1 - 0.45 * gl(3.4, 4.4, u)) * (1 - gl(7.4, 8.6, u)); U.uLijn.value = klem((u - 4.9) / 3.0); U.uWit.value = klem((u - 7.9) / 2.3); U.uKleur.value = klem((u - 10.1) / 1.5)
    const av = (U.uAvond.value = max(gl(18.2, 19.6, u), nacht * gl(11, 12, u))); let dim = 0
    for (const [i, o] of panelen.entries()) { const af = Math.abs(route - o.f.bij), a = max(zacht(0, 1, klem(1 - af / 0.62)) * 0.95 * (1 - m), m && vrij.foto === i ? vrij.fel * 0.8 : 0); dim = max(dim, a); const z = max((1 - zacht(0.42, 0.8, af)) * (1 - m), m * zacht(10.6, 12, u)); o.beeld.material.opacity = o.rug.material.opacity = z; o.g.visible = z > 0.01; o.beeld.material.color.setScalar((0.86 + 0.14 * a / 0.95)) }
    const bijTafel = (1 - zacht(0.3, 0.8, Math.abs(route - TAFEL.bij))) * (1 - m); for (const b of borden) { b.visible = m > 0.5 && u > 11 && hg < 0.1 && !vrij.plek && hypot(cam.position.x - b.position.x, cam.position.z - b.position.z) > 4.7; b.rotation.y = atan2(cam.position.x - b.position.x, cam.position.z - b.position.z); b.children[0].material.color.setScalar(1 - 0.85 * dim) } dim = max(dim, bijTafel * 0.86); vel.visible = u > 10.4
    for (const m of velStof) { const a = gl(10.4, 11, u); m.material.opacity = a * (m.userData.schaduw ? 0.22 : 1); if (!m.userData.schaduw) m.material.color.setScalar((1 - 0.85 * dim * (1 - bijTafel)) * (1 - 0.8 * av)) }
    los.visible = u > 10.8
    // de punt van het potlood staat precies waar de lijn ontstaat
    const tk0 = U.uTeken.value * 1.001, weg = max(gl(HAND, HAND + 0.1, tk0), 1 - zacht(0, 1.1, tijd)); schrijf.visible = schaduw.visible = tk0 < HAND + 0.1 && u < 2.7
    if (schrijf.visible) { const n = punt(tk0), g = 0.55 + 0.45 * klem(u > 0 ? 1 - u * 0.45 : 1), op = n.op * 0.5 + weg * 7; schrijf.scale.setScalar(g * 1.25); schrijf.position.set(n.x + weg * 9, 0.05 + op, n.z + weg * 7); q2v.copy(LEUN); q2v.x += 0.05 * sin(tk0 * 260); q2v.z += 0.05 * cos(tk0 * 210); schrijf.quaternion.setFromUnitVectors(OP, q2v.normalize()); schaduw.position.set(schrijf.position.x + op * 0.5, 0.03, schrijf.position.z - op * 0.1); schaduw.scale.set(6.4 * g, 1, 1.7 * g); schaduw.rotation.y = -0.16; schaduw.material.opacity = 1 / (1 + op * 1.4) * (1 - weg) }
    U.uWind.value = 0.4 * gl(10.3, 11.8, u); U.uDim.value = dim; wit.visible = U.uWit.value > 0; lijnen.visible = U.uLijn.value > 0 && U.uWit.value < 1; tekening.visible = U.uPlan.value > 0
    U.uLucht.value.copy(PAPIER).lerp(NACHT, av); if (dim) U.uLucht.value.multiplyScalar(1 - 0.9 * dim); s.background.copy(U.uLucht.value)
    hemel.intensity = 1.45 * (1 - av) + 0.42 * av; hemel.color.set("#f4f6fa").lerp(q2.set("#8fa0b8"), av); zon.intensity = 1.75 * (1 - av) + 0.1 * av
    for (const o of LAMPEN) { o.l.intensity = 11 * av; o.l.visible = av > 0; o.b.material.opacity = av }
    const los_ = vrij && m > 0.5, volg = (cam.aspect < 0.8 ? 1 : 0.8) * gl(13.8, 14.15, route) * (1 - gl(14.5, 14.85, route)) + 0.3 * gl(18.6, 19, route) * (1 - gl(19.4, 20, route))
    kar.zet(los_ ? { x: vrij.x, z: vrij.z, h: vrij.kar, s: vrij.gereden } : ritBij(route), los_ ? 14.8 : route, 1 - 0.85 * dim)
    baan.getPoint(klem(route / EIND), p); blik.getPoint(klem((route > 15 && route < 16 ? 15 + zacht(0.02, 0.72, route - 15) : route) / EIND), q)   // eerst de tafel zien, dan ernaartoe
    // schuif de tuin opzij of omlaag waar tekst staat, zodat die in de lege ruimte valt
    const smal = cam.aspect < 0.8, op = 1 - gl(1.0, 2.0, route), tk = max(gl(7.9, 8.5, route) * (1 - gl(11.3, 11.8, route)), gl(19, 19.7, route)), W = doek.clientWidth, H = doek.clientHeight
    cam.setViewOffset(W, H, (smal ? 0 : -0.13 * hg) * W + (1 - m) * (smal ? 0 : -0.19 * op - 0.09 * bijTafel * klem((cam.aspect - 1.4) / 0.3)) * W, (smal ? 0.24 * hg : 0) * H + (1 - m) * (smal ? 0.17 * op - 0.14 * tk + 0.13 * bijTafel : 0.02 * op - 0.17 * tk + 0.07 * bijTafel) * H, W, H)
    cam.fov = cam.aspect < 0.8 ? 60 : cam.aspect < 1.2 ? 50 : 42
    if (bijTafel) p.lerp(q, -bijTafel * (0.1 + 0.16 * klem((cam.aspect - 1.4) / 0.3) + max(0, min(1.7 / cam.aspect, 1.5) - 1) * 0.75 + 0.06))
    if (route < 3.2 && cam.aspect < 0.8) p.lerp(q, -0.35 * (1 - gl(2, 3.2, route)))
    if (cam.aspect < 0.8) for (const o of panelen) if (o.g.visible) { q2v.copy(o.g.position); q2v.y -= 0.35; q.lerp(q2v, 1 - zacht(0.1, 0.8, Math.abs(route - o.f.bij))) }
    const mee = meerijden(route, kar.st, q2v, smal), dw = smal ? 0.05 : 0.22; if (mee) { p.lerp(q2v, mee); q.lerp(q2v.set(kar.st.x + (VIJVER[0] - kar.st.x) * dw, kar.st.y + (smal ? 0.9 : 0.75), kar.st.z + (VIJVER[1] - kar.st.z) * dw), mee) }
    if (volg) q.lerp(q2v.set(kar.st.x, kar.st.y + 0.5, kar.st.z), volg)   // de camera houdt de kruiwagen in beeld
    cam.position.copy(p); cam.lookAt(q)
    if (m) { p.set(vrij.cx, vrij.cy, vrij.cz); draai.setFromEuler(hoek.set(vrij.ck, vrij.richting, 0, "YXZ")); if (hg) { const o = cam.aspect < 0.8 ? 1 : 0; p.lerp(OVER[o], hg); draai.slerp(overKijk[o], hg) } const ver = p.distanceTo(cam.position); cam.position.lerp(p, m); cam.position.y += sin(PI * m) * min(3, ver * 0.2) * (m < 1 ? 1 : 0); cam.quaternion.slerp(draai, m) }
    cam.updateProjectionMatrix(); cam.updateMatrixWorld(); leven.zet(tijd, u, H, hand)
    const af = U.uWit.value + U.uKleur.value; if (Math.abs(schaduwBij - af) > (af % 1 ? 0.03 : 0)) { schaduwBij = af; r.shadowMap.needsUpdate = true }
    r.render(s, cam)
  }
  const OVER = [new THREE.Vector3(-3.4, 5.4, 8.2), new THREE.Vector3(-3.6, 6.8, 8.6)], overKijk = [[-0.9, 0, -1.8], [-1.1, 0, -1.6]].map((k, i) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(OVER[i], new THREE.Vector3(...k), new THREE.Vector3(0, 1, 0))))   // breed scherm, telefoon
  const draai = new THREE.Quaternion(), hoek = new THREE.Euler()
  const q2 = new THREE.Color(), q2v = new THREE.Vector3(); let schaduwBij = -1; r.shadowMap.autoUpdate = false
  const maat = () => { const w = doek.clientWidth, h = doek.clientHeight; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix() }
  const scherpte = (f) => { r.setPixelRatio(max(0.75, r.getPixelRatio() * f)); maat() }
  const straal = new THREE.Raycaster()
  const raakt = (x, y) => { straal.setFromCamera({ x, y }, cam); const t = straal.intersectObjects(panelen.filter((o) => o.g.visible).map((o) => o.beeld).concat(vel.visible ? velStof.filter((m) => m.userData.lijst) : []))[0]; return !t ? -1 : t.object.userData.lijst ? "lijst" : t.object.userData.foto }
  const opBord = (x, y) => { straal.setFromCamera({ x, y }, cam); return straal.intersectObjects(borden.filter((o) => o.visible).map((o) => o.children[0]))[0]?.object.userData.plek ?? -1 }
  /** waar de grond is onder een tik op het scherm */
  const opGrond3 = (x, y) => { straal.setFromCamera({ x, y }, cam); const { origin: o, direction: d } = straal.ray; for (let t = 0.6; t < 24; t += 0.08) { const a = o.x + d.x * t, b = o.z + d.z * t; if (o.y + d.y * t <= vloer(a, b)) return [a, b] } return null }
  /** welke plant er onder de muis of vinger staat */
  const opPlant = (x, y) => {
    if (U.uKleur.value < 0.9) return null; straal.setFromCamera({ x, y }, cam); const { origin: o, direction: d } = straal.ray; let ver = 26, b = null
    for (let t = 0.4; t < ver; t += 0.08) if (o.y + d.y * t <= vloer(o.x + d.x * t, o.z + d.z * t)) { ver = t + 0.15; break }
    for (const s of SOORTEN) { if (s.id === "waterlelie" && stand.geen) continue
      for (const p of s.plek) { const boom = s.id === "krentenboom", lelie = s.id === "waterlelie", R = boom ? 1.75 : p.r * 0.95, h = lelie ? 0.16 : p.h, cy = (lelie ? WATER : hoogte(p.x, p.z)) + (boom ? h * 0.76 : h * 0.5), H = boom ? h * 0.3 : h * 0.52
        const a = [(o.x - p.x) / R, (o.y - cy) / H, (o.z - p.z) / R], e = [d.x / R, d.y / H, d.z / R], A = e[0] ** 2 + e[1] ** 2 + e[2] ** 2, B = a[0] * e[0] + a[1] * e[1] + a[2] * e[2], C = a[0] ** 2 + a[1] ** 2 + a[2] ** 2 - 1, D = B * B - A * C
        if (D < 0) continue; const t = (-B - Math.sqrt(D)) / A; if (t > 0.3 && t < ver) { ver = t; b = s } } }
    return b
  }
  /** waar het water is onder de muis of vinger */
  const opWater = (x, y) => { if (U.uGeen.value > 0 || U.uKleur.value < 0.5) return null; straal.setFromCamera({ x, y }, cam); const { origin: o, direction: d } = straal.ray, t = (WATER - o.y) / d.y; if (!(t > 0.2 && t < 26)) return null; const a = o.x + d.x * t, b = o.z + d.z * t; return vanOever(a, b) < -0.1 ? [a, b] : null }
  /** het water aanraken: een kring, en de vissen komen kijken */
  const aai = ([x, z]) => { U.uPlons.value[beurt++ % 6].set(x, z, U.uTijd.value); hand.x = x; hand.z = z; hand.tot = U.uTijd.value + 5 }
  const opKar = (x, y) => { straal.setFromCamera({ x, y }, cam); return kar.raakt(straal.ray) }
  const opScherm = (x, y, z) => { const v = new THREE.Vector3(x, y, z).project(cam); return { x: (v.x + 1) / 2, y: (1 - v.y) / 2, voor: v.z < 1 } }
  const botsing = () => { let m = { d: 9 }; for (const { v, u } of baanPunten) { const g = v.y - hoogte(v.x, v.z); if (g < m.d) m = { d: g, u: u * EIND, wat: "grond" }; for (const o of [...STENEN.map((o) => ({ ...o, h: o.r * 1.5, soort: "steen" })), ...PLANTEN]) { const y = v.y - hoogte(o.x, o.z), a = hypot(v.x - o.x, v.z - o.z) - (o.soort === "krentenboom" ? (y > o.h * 0.5 ? 1.75 : 0.4) : o.r); const d = y > o.h ? hypot(max(a, 0), y - o.h) : a; if (d < m.d) m = { d, u: u * EIND, wat: o.soort } } } return m }
  // van drie soorten is er geen foto; die krijgen een beeld uit deze tuin zelf
  {
    const weg = [leven.groep, vel, schrijf, schaduw, lijnen, tekening, ...panelen.map((o) => o.g)], pr = r.getPixelRatio(); weg.forEach((o) => (o.visible = false)); zet(11.9, 20); weg.forEach((o) => (o.visible = false))
    U.uDim.value = 0; U.uKleur.value = U.uWit.value = 1; U.uLucht.value.copy(PAPIER); s.background.set("#d9e2e0"); r.setPixelRatio(1); r.setSize(960, 820, false); cam.clearViewOffset(); cam.aspect = 960 / 820; cam.fov = 34; r.shadowMap.needsUpdate = true
    for (const o of LAMPEN) o.l.visible = true; r.render(s, cam); for (const o of LAMPEN) o.l.visible = false   // avondlicht alvast klaarzetten, dat scheelt een hapering
    for (const o of SOORTEN.filter((o) => o.bron === MODEL)) {
      const boom = o.id === "krentenboom", d = boom ? 7.6 : 2.5; let v, g, beste = -9
      // het exemplaar en de kant kiezen waar niets voor staat
      for (const k of o.plek) for (let i = 0; i < 16; i++) { const hk = i / 16 * TAU, c = [k.x + cos(hk) * d, k.z + sin(hk) * d]; if (hypot(...c) > 11 || vanOever(...c) < -1) continue
        let m = 1.2; for (const q of [...PLANTEN, ...STENEN]) if (q !== k && (!boom || q.soort === "krentenboom")) m = min(m, naarLijn(q.x, q.z, [k.x + cos(hk) * k.r * 1.2, k.z + sin(hk) * k.r * 1.2], c) - q.r); m += k.r * 0.5; if (m > beste) { beste = m; v = k; g = hk } }
      const y = hoogte(v.x, v.z)
      cam.position.set(v.x + cos(g) * d, y + v.h * (boom ? 0.42 : 1.25), v.z + sin(g) * d); cam.lookAt(v.x, y + v.h * (boom ? 0.52 : 0.55), v.z); cam.updateProjectionMatrix(); r.render(s, cam)
      const c = document.createElement("canvas"); c.width = 480; c.height = 410; c.getContext("2d").drawImage(doek, 0, 0, 480, 410); o.foto = c.toDataURL("image/jpeg", 0.88); o.laad()
    }
    weg.forEach((o) => (o.visible = true)); schrijf.visible = false; r.setPixelRatio(pr); schaduwBij = -1; maat()
  }
  return { kar: kar.st, opKar, net, netten: NETTEN, keuze, licht, hand, opPlant, opWater, aai, opBord, opGrond: opGrond3, scherpte, botsing, zet, maat, raakt, opScherm, muis, cam, U, r, s, punt: () => (schrijf.visible ? schrijf.position : null), tellen: () => ({ driehoeken: vlak.p.length / 9, lijnen: lijn.p.length / 6, planten: PLANTEN.length }) }
}
