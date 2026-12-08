// De vier objecten die over de voorpagina kunnen reizen. Nick kiest er één uit
// op de preview (8 dec 2026); de rest gaat daarna weg.
//
// - lelie: een waterlelie op haar blad die opengaat terwijl je scrollt
// - druppel: een grote waterdruppel van glas die bij de voet in het water valt
// - blad: een blad dat van lentegroen naar herfstoranje verkleurt
// - steen: een steen met mos (Poly Haven, CC0), de eerste versie
//
// Elk object geeft een groep terug en een `stap` die per beeld wordt
// aangeroepen met de tijd, hoe ver je op de pagina bent (0..1) en hoe open
// het object in deze sectie hoort te staan (0..1).
import * as THREE from "three"

export type Soort = "lelie" | "druppel" | "blad" | "steen"
export const SOORTEN: Soort[] = ["lelie", "druppel", "blad", "steen"]
export const NAMEN: Record<Soort, string> = { lelie: "Waterlelie", druppel: "Druppel", blad: "Blad", steen: "Steen" }

export type Obj = {
  groep: THREE.Object3D
  /** grondhouding, bovenop de stand per sectie */
  basis: [number, number, number]
  /** hoeveel van de kanteling per sectie dit object volgt (0..1) */
  kantel: number
  /** waterdruppels eromheen */
  druppels: boolean
  stap: (t: number, voortgang: number, open: number, dt: number) => void
}

const { damp, lerp } = THREE.MathUtils

// Een waterdruppel: rond onder, spits boven.
export function druppelVorm(segmenten = 48) {
  const p: THREE.Vector2[] = []
  for (let i = 0; i <= 32; i++) {
    const t = Math.PI - (i / 32) * Math.PI
    p.push(new THREE.Vector2(Math.sin(t) * Math.pow(Math.sin(t / 2), 1.3), Math.cos(t) * 1.25))
  }
  return new THREE.LatheGeometry(p, segmenten)
}

export const glas = (helder = false) =>
  new THREE.MeshPhysicalMaterial({
    color: "#f4feff", transmission: 1, roughness: 0.02, thickness: 0.9, ior: 1.33,
    clearcoat: 1, clearcoatRoughness: 0.02, attenuationColor: new THREE.Color(helder ? "#bfe9ee" : "#5fb8c2"), attenuationDistance: helder ? 3 : 0.55,
    envMapIntensity: 2, specularIntensity: 1, dispersion: 0.4,
  })

// ── waterlelie ──────────────────────────────────────────────────────────
function bloemblad(lengte: number, breedte: number) {
  const g = new THREE.PlaneGeometry(1, 1, 8, 16)
  const pos = g.attributes.position
  const kleur: number[] = []
  const punt = new THREE.Color("#f6b8c8"), voet = new THREE.Color("#fffaf6")
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i) // -0.5..0.5 dwars
    const v = pos.getY(i) + 0.5 // 0 = voet, 1 = punt
    const w = Math.pow(Math.sin(Math.PI * Math.min(1, v * 0.92 + 0.04)), 0.75) * (1 - 0.15 * v)
    const x = u * breedte * w
    // bol als een lepel, en naar boven gebogen aan de punt
    const omhoog = v * v * 0.28 * lengte + (u * 2) * (u * 2) * 0.12 * breedte
    pos.setXYZ(i, x, omhoog, v * lengte)
    const c = voet.clone().lerp(punt, Math.pow(v, 2.2))
    kleur.push(c.r, c.g, c.b)
  }
  g.setAttribute("color", new THREE.Float32BufferAttribute(kleur, 3))
  g.computeVertexNormals()
  return g
}

function lelie(): Obj {
  const groep = new THREE.Group()
  // het blad: een schijf met een inkeping, iets bol, nat glanzend
  const bladG = new THREE.RingGeometry(0.002, 1.15, 72, 14, 0.22, Math.PI * 2 - 0.44)
  bladG.rotateX(-Math.PI / 2)
  const bp = bladG.attributes.position
  const bk: number[] = []
  const donker = new THREE.Color("#2c5426"), licht = new THREE.Color("#5f9445"), rand = new THREE.Color("#7a3b2a")
  for (let i = 0; i < bp.count; i++) {
    const x = bp.getX(i), z = bp.getZ(i)
    const r = Math.hypot(x, z)
    bp.setY(i, r * r * 0.07 - 0.04 + Math.sin(r * 9) * 0.006)
    // nerven vanuit het midden, donkerder hart en een roodbruine rand
    const nerf = Math.pow(Math.abs(Math.cos(Math.atan2(z, x) * 14)), 18)
    const c = donker.clone().lerp(licht, Math.min(1, r * 0.9)).lerp(new THREE.Color("#8fae5a"), nerf * 0.35 * r)
    if (r > 1.08) c.lerp(rand, (r - 1.08) / 0.07)
    bk.push(c.r, c.g, c.b)
  }
  bladG.setAttribute("color", new THREE.Float32BufferAttribute(bk, 3))
  bladG.computeVertexNormals()
  const blad = new THREE.Mesh(bladG, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.4, clearcoat: 0.25, clearcoatRoughness: 0.3, envMapIntensity: 0.3, side: THREE.DoubleSide }))
  blad.rotation.y = 0.6
  blad.position.y = -0.05
  groep.add(blad)

  const mat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.5, sheen: 0.6, sheenColor: new THREE.Color("#ffd6e0"), transmission: 0.15, thickness: 0.15, side: THREE.DoubleSide })
  const kransen = [
    { n: 11, l: 0.78, b: 0.34, dicht: 1.25, open: 0.18, y: 0 },
    { n: 9, l: 0.66, b: 0.3, dicht: 1.38, open: 0.55, y: 0.03 },
    { n: 7, l: 0.52, b: 0.26, dicht: 1.48, open: 0.95, y: 0.06 },
  ]
  const bladeren: { pivot: THREE.Group; dicht: number; open: number }[] = []
  kransen.forEach((k, ki) => {
    const geo = bloemblad(k.l, k.b)
    for (let i = 0; i < k.n; i++) {
      const arm = new THREE.Group()
      arm.rotation.y = (i / k.n) * Math.PI * 2 + ki * 0.4
      arm.position.y = k.y
      const pivot = new THREE.Group()
      pivot.position.z = 0.06
      pivot.add(new THREE.Mesh(geo, mat))
      arm.add(pivot)
      groep.add(arm)
      bladeren.push({ pivot, dicht: k.dicht, open: k.open })
    }
  })
  // het hart: geel, met meeldraden
  const hart = new THREE.Mesh(new THREE.SphereGeometry(0.11, 24, 16), new THREE.MeshStandardMaterial({ color: "#f2b632", roughness: 0.6 }))
  hart.scale.y = 0.6
  hart.position.y = 0.1
  groep.add(hart)
  const meeldraadG = new THREE.CylinderGeometry(0.008, 0.012, 0.16, 5)
  meeldraadG.translate(0, 0.08, 0)
  const meeldraadM = new THREE.MeshStandardMaterial({ color: "#f5c542", roughness: 0.5 })
  for (let i = 0; i < 26; i++) {
    const m = new THREE.Mesh(meeldraadG, meeldraadM)
    const a = (i / 26) * Math.PI * 2
    m.position.set(Math.cos(a) * 0.13, 0.08, Math.sin(a) * 0.13)
    m.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5)
    groep.add(m)
  }
  let o = 0
  return {
    groep, basis: [0.55, 0, 0], kantel: 0.25, druppels: false,
    stap: (t, _v, open, dt) => {
      o = damp(o, open, 1.6, dt)
      bladeren.forEach((b, i) => { b.pivot.rotation.x = -lerp(b.dicht, b.open, o) + Math.sin(t * 1.2 + i) * 0.015 })
      blad.rotation.z = Math.sin(t * 0.6) * 0.02
    },
  }
}

// ── druppel ─────────────────────────────────────────────────────────────
function druppel(): Obj {
  const groep = new THREE.Group()
  const m = new THREE.Mesh(druppelVorm(64), glas(true))
  m.scale.setScalar(0.72)
  groep.add(m)
  return {
    groep, basis: [0, 0, 0], kantel: 0.35, druppels: true,
    stap: (t) => {
      // ademt een beetje, alsof hij net los wil laten
      const a = Math.sin(t * 1.4) * 0.025
      m.scale.set(0.72 * (1 + a), 0.72 * (1 - a), 0.72 * (1 + a))
    },
  }
}

// ── blad dat verkleurt ──────────────────────────────────────────────────
const SEIZOENEN = ["#7fb045", "#3d7a2c", "#c9a227", "#d9731f", "#a5401b"].map((c) => new THREE.Color(c))

function nerven() {
  const c = document.createElement("canvas")
  c.width = 256
  c.height = 512
  const g = c.getContext("2d")!
  g.fillStyle = "#ffffff"
  g.fillRect(0, 0, 256, 512)
  g.strokeStyle = "rgba(255,255,230,0.9)"
  g.lineCap = "round"
  // de hoofdnerf, en zijnerven die naar de rand lopen
  g.lineWidth = 7
  g.beginPath(); g.moveTo(128, 512); g.lineTo(128, 10); g.stroke()
  g.strokeStyle = "rgba(0,0,0,0.16)"
  g.lineWidth = 3
  for (let i = 1; i < 9; i++) {
    const y = 470 - i * 52
    ;[-1, 1].forEach((k) => { g.beginPath(); g.moveTo(128, y); g.quadraticCurveTo(128 + k * 60, y - 30, 128 + k * 120, y - 70); g.stroke() })
  }
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function blad(): Obj {
  const groep = new THREE.Group()
  const g = new THREE.PlaneGeometry(1, 1, 14, 28)
  const pos = g.attributes.position
  const L = 1.9, B = 1.0
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i)
    const v = pos.getY(i) + 0.5
    const w = Math.pow(Math.sin(Math.PI * Math.min(1, v * 0.97 + 0.03)), 0.65) * (1 - 0.25 * v)
    const x = u * B * w
    // een licht gekromd blad: hol over de nerf en een golf in de lengte
    const z = -(u * 2) * (u * 2) * 0.12 + Math.sin(v * Math.PI) * 0.12
    pos.setXYZ(i, x, v * L - L / 2, z)
  }
  g.computeVertexNormals()
  const mat = new THREE.MeshPhysicalMaterial({ map: nerven(), color: SEIZOENEN[0].clone(), roughness: 0.55, sheen: 0.35, sheenColor: new THREE.Color("#fff3c4"), side: THREE.DoubleSide })
  const m = new THREE.Mesh(g, mat)
  groep.add(m)
  const steel = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.028, 0.45, 8), new THREE.MeshStandardMaterial({ color: "#6b5a2a", roughness: 0.7 }))
  steel.position.y = -L / 2 - 0.2
  groep.add(steel)
  const kleur = new THREE.Color()
  return {
    groep, basis: [0, 0, -0.35], kantel: 1, druppels: false,
    stap: (t, voortgang, _o, dt) => {
      const f = Math.min(0.999, Math.max(0, voortgang)) * (SEIZOENEN.length - 1)
      const i = Math.floor(f)
      kleur.copy(SEIZOENEN[i]).lerp(SEIZOENEN[i + 1], f - i)
      mat.color.lerp(kleur, 1 - Math.exp(-3 * dt))
      m.rotation.y = Math.sin(t * 0.9) * 0.12
    },
  }
}

// ── steen met mos ───────────────────────────────────────────────────────
function steen(model: THREE.Object3D): Obj {
  return { groep: model, basis: [0, 0, 0], kantel: 1, druppels: true, stap: () => {} }
}

export function maak(soort: Soort, steenModel?: THREE.Object3D): Obj {
  if (soort === "druppel") return druppel()
  if (soort === "blad") return blad()
  if (soort === "steen" && steenModel) return steen(steenModel)
  return lelie()
}
