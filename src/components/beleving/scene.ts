// De 3D-laag van de voorpagina (Nick, 8 dec 2026: "kijk naar desteinsemeent.nl
// en zie of we zoiets ook voor gronn.studio kunnen doen"). Eén echte steen met
// mos, zoals de stenen in de vijvers en borders die Nick legt, glijdt met je mee
// over de pagina en draait mee met het scrollen. Om hem heen hangen
// waterdruppels van glas (zie objecten.ts: lelie, druppel, blad of steen). Onderaan, vlak boven de voet, staat een rand van gras
// en bloemen die opzij buigt voor de muis.
//
// Gewone three.js (ADR 0013, 0014), alleen op de voorpagina en pas na de eerste
// verf geladen. Modellen: Poly Haven (CC0), verkleind en gecomprimeerd
// (meshopt, webp). Bij minder beweging staat alles stil op zijn plek.
import * as THREE from "three"
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js"
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js"
import { maak, druppelVorm, glas as glasMat, type Soort } from "./objecten"

const { damp } = THREE.MathUtils

// Een stand per sectie. x en y in halve schermbreedtes en -hoogtes (−1..1),
// z diepte, s schaal, r draaiing (y loopt op, zodat de steen blijft rollen
// zolang je naar beneden gaat), d hoe ver de druppels uitwaaieren (0 = weg).
// m = andere waarden voor de telefoon. Nicks eigen foto's liggen boven deze
// laag (beleving.css), dus de standen zoeken lege plekken en sfeerbeelden op.
type Stand = { x: number; y: number; z: number; s: number; r: [number, number, number]; d: number; m?: Partial<Stand> }

const STANDEN: Record<string, Stand> = {
  top: { x: 0.56, y: 0.38, z: 0, s: 0.85, r: [0.35, 0.5, -0.12], d: 1, m: { x: 0.5, y: 0.5, s: 0.5 } },
  standpunt: { x: 0.34, y: -0.36, z: -0.4, s: 0.6, r: [0.6, 2.2, 0.2], d: 0.8, m: { x: 0.8, y: -0.62, s: 0.36 } },
  schaal: { x: 0.62, y: 0.34, z: -0.6, s: 0.5, r: [0.1, 4, -0.3], d: 0.6, m: { x: 0.8, y: 0.3, s: 0.32 } },
  werk: { x: 0.45, y: 0.22, z: -1.4, s: 0.45, r: [0.5, 5.6, 0.4], d: 0.5, m: { x: 0.8, y: 0.6, s: 0.28 } },
  routes: { x: -0.66, y: -0.5, z: -0.6, s: 0.65, r: [-0.2, 7.4, 0.1], d: 0.8, m: { x: 0.8, y: -0.7, s: 0.32 } },
  water: { x: 0.7, y: 0.62, z: -1, s: 0.55, r: [0.4, 9, -0.2], d: 1.4, m: { x: 0.8, y: 0.72, s: 0.3 } },
  zelf: { x: 0.12, y: -0.52, z: -0.4, s: 0.55, r: [0.15, 10.6, 0], d: 0.7, m: { x: 0.8, y: -0.66, s: 0.3 } },
  werkwijze: { x: -0.55, y: -0.38, z: -0.6, s: 0.6, r: [0.3, 12.2, 0.2], d: 0.9, m: { x: 0.8, y: 0.74, s: 0.28 } },
  studio: { x: 0.02, y: -0.45, z: -0.8, s: 0.5, r: [0.2, 13.8, -0.2], d: 0.6, m: { x: 0.8, y: -0.7, s: 0.3 } },
  merken: { x: 0.74, y: 0.55, z: -0.8, s: 0.5, r: [0.3, 15.2, 0.1], d: 0.9, m: { x: 0.8, y: 0.5, s: 0.3 } },
}
// In de voet ligt de steen tussen de planten (y volgt de rand, zie hieronder).
const VOET: Stand = { x: 0.5, y: 0, z: 0.2, s: 0.62, r: [0.15, 16.6, 0], d: 0.5, m: { x: 0.42, s: 0.42 } }

// Welke sectie (klasse) bij welke stand hoort.
export const SECTIES: [string, string][] = [
  [".ls-hero", "top"], [".ls-standpunt", "standpunt"], [".ls-schaal", "schaal"], [".ls-werk", "werk"],
  [".ls-routes", "routes"], [".ls-water", "water"], [".ls-zelf", "zelf"], [".ls-werkwijze", "werkwijze"],
  [".ls-studio", "studio"], [".ls-merken", "merken"],
]

export type Bediening = { stand: string; stil: boolean; pointer: [number, number] }

// Zet een model op zijn midden (of met de voet op de grond) en op een vaste maat.
function opMaat(obj: THREE.Object3D, maat: number, opGrond = false) {
  obj.position.set(0, 0, 0)
  obj.updateMatrixWorld(true)
  const box = new THREE.Box3().setFromObject(obj)
  const c = box.getCenter(new THREE.Vector3())
  const s = box.getSize(new THREE.Vector3())
  obj.position.set(-c.x, opGrond ? -box.min.y : -c.y, -c.z)
  const g = new THREE.Group()
  g.add(obj)
  g.scale.setScalar(maat / (opGrond ? Math.max(s.y, s.x * 0.8) : Math.max(s.x, s.y, s.z)))
  return g
}

// Hoe open de lelie staat per sectie: dicht als knop bovenaan, open vanaf het werk.
const OPEN: Record<string, number> = { top: 0.12, standpunt: 0.4, schaal: 0.7 }

// Een eigen omgeving voor de weerspiegelingen: een zachte lichtbak boven, een
// warm oranje vlak links en een koel vlak rechts, dezelfde kleuren als de
// gloed achter de pagina. Zo glanst het glas in de kleuren van de site.
function omgeving() {
  const s = new THREE.Scene()
  s.background = new THREE.Color("#15181b")
  const vlak = (kleur: string, sterkte: number, w: number, h: number, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(kleur).multiplyScalar(sterkte), side: THREE.DoubleSide }))
    m.position.set(x, y, z)
    m.lookAt(0, 0, 0)
    s.add(m)
  }
  vlak("#ffffff", 3, 6, 6, 0, 8, 2)
  vlak("#ffffff", 1.4, 3, 8, 6, 2, 6)
  vlak("#ff5b04", 2.2, 5, 6, -7, 0, 1)
  vlak("#4f8fa3", 1.8, 5, 6, 7, -1, -3)
  vlak("#f8f9fa", 0.6, 10, 3, 0, -6, 4)
  return s
}

export async function start(houder: HTMLElement, bed: Bediening, rand: HTMLElement | null, soort: Soort) {
  const telefoon = () => innerWidth < 760
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "high-performance" })
  renderer.setPixelRatio(Math.min(devicePixelRatio, telefoon() ? 1.5 : 1.75))
  renderer.setSize(innerWidth, innerHeight)
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05
  renderer.setClearColor(0x000000, 0)
  houder.appendChild(renderer.domElement)

  const scene = new THREE.Scene()
  const pmrem = new THREE.PMREMGenerator(renderer)
  scene.environment = pmrem.fromScene(omgeving(), 0.02).texture
  scene.environmentIntensity = 1
  pmrem.dispose()

  const camera = new THREE.PerspectiveCamera(30, innerWidth / innerHeight, 0.1, 50)
  camera.position.set(0, 0, 8)
  const hoogte = () => 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))

  const licht = new THREE.DirectionalLight("#fff1dc", 2.4)
  licht.position.set(3, 4, 5)
  const rim = new THREE.DirectionalLight("#cfe6ff", 1.2)
  rim.position.set(-4, 1, -2)
  scene.add(licht, rim)

  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const laad = (n: string) => loader.loadAsync(`/beleving/${n}.glb`).then((g) => g.scene)
  const [grasM, palmM, kruidM, steenM] = await Promise.all(["gras", "maagdenpalm", "speenkruid", ...(soort === "steen" ? ["steen"] : [])].map(laad))

  // ── het object en zijn druppels ────────────────────────────────────────
  const obj = maak(soort, steenM ? opMaat(steenM, 2.2) : undefined)
  const steen = new THREE.Group()
  const draai = new THREE.Group()
  const maat = new THREE.Group()
  maat.scale.setScalar({ lelie: 1.05, druppel: 1.5, blad: 1.15, steen: 1 }[soort])
  maat.add(obj.groep)
  draai.add(maat)
  steen.add(draai)
  scene.add(steen)

  const glas = glasMat()
  const vorm = druppelVorm()
  const DRUPPELS = [
    { r: 1.55, h: 0.55, v: 0.32, f: 0, s: 0.2 }, { r: 1.25, h: -0.45, v: -0.24, f: 1.7, s: 0.13 },
    { r: 1.8, h: 0.1, v: 0.2, f: 3.1, s: 0.16 }, { r: 1.4, h: -0.75, v: 0.28, f: 4.4, s: 0.09 },
    { r: 2.05, h: 0.8, v: -0.18, f: 5.4, s: 0.11 },
  ]
  const druppels = DRUPPELS.map((d) => {
    const m = new THREE.Mesh(vorm, glas)
    m.userData = d
    m.visible = obj.druppels
    scene.add(m)
    return m
  })

  // ── de rand onderaan: gras, maagdenpalm en speenkruid ──────────────────
  const stukken = (m: THREE.Object3D) => {
    const uit: THREE.Object3D[] = []
    m.traverse((o) => { if (o instanceof THREE.Mesh) uit.push(o) })
    return uit
  }
  const soorten = [stukken(grasM), stukken(palmM), stukken(kruidM)]
  const randGroep = new THREE.Group()
  scene.add(randGroep)
  const N = 21
  const planten: THREE.Group[] = []
  for (let i = 0; i < N; i++) {
    const soort = soorten[[0, 1, 0, 2, 0, 1, 0, 0, 2, 0, 1, 0, 2, 0, 0, 1, 0, 2, 0, 1, 0][i]]
    const bron = soort[(i * 5) % soort.length]
    const kloon = bron.clone()
    kloon.position.set(0, 0, 0)
    kloon.rotation.set(0, 0, 0)
    kloon.scale.set(1, 1, 1)
    const p = new THREE.Group()
    const binnen = opMaat(kloon, soort === soorten[0] ? 0.85 : 0.6, true)
    binnen.rotation.y = i * 1.7
    p.add(binnen)
    p.rotation.x = 0.08
    randGroep.add(p)
    planten.push(p)
  }

  // ── kringen in het water als de druppel bij de voet landt ────────────────
  const kringen = soort === "druppel" ? [0, 1, 2, 3].map(() => {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.96, 1, 96), new THREE.MeshBasicMaterial({ color: "#f8f9fa", transparent: true, opacity: 0, depthWrite: false }))
    m.rotation.x = -Math.PI / 2 + 0.28
    scene.add(m)
    return m
  }) : []

  // ── beweging ──────────────────────────────────────────────────────────
  let scrollV = 0
  let laatsteY = scrollY
  const opScroll = () => { scrollV += scrollY - laatsteY; laatsteY = scrollY }
  addEventListener("scroll", opScroll, { passive: true })
  const opMaatVenster = () => {
    renderer.setPixelRatio(Math.min(devicePixelRatio, telefoon() ? 1.5 : 1.75))
    renderer.setSize(innerWidth, innerHeight)
    camera.aspect = innerWidth / innerHeight
    camera.updateProjectionMatrix()
  }
  addEventListener("resize", opMaatVenster)

  const klok = new THREE.Clock()
  let t = 0
  let spin = 0
  let eerste = true
  let frame = 0

  const stap = () => {
    frame = requestAnimationFrame(stap)
    if (document.hidden) return
    const dt = Math.min(klok.getDelta(), 0.1)
    const stil = bed.stil
    if (!stil) t += dt
    const k = stil || eerste ? 1000 : telefoon() ? 2 : 1.7
    const h = hoogte()
    const w = h * camera.aspect
    const tel = telefoon()
    const [px, py] = bed.pointer

    // waar de rand staat: de onderkant van het lege vlak boven de voet
    let randY = -h / 2 - 3
    let randZichtbaar = false
    let voet = false
    if (rand) {
      const b = rand.getBoundingClientRect()
      if (b.bottom > -200 && b.top < innerHeight + 200) {
        randY = (0.5 - b.bottom / innerHeight) * h
        randZichtbaar = true
      }
      // de steen landt in de rand zodra die helemaal in beeld is
      voet = b.bottom < innerHeight * 0.98 && b.bottom > innerHeight * 0.2
    }

    // de steen
    let doel: Stand = voet ? { ...VOET, y: 0 } : STANDEN[bed.stand] ?? STANDEN.top
    if (tel && doel.m) doel = { ...doel, ...doel.m }
    const tx = (doel.x * w) / 2
    const ty = voet ? randY + 0.45 * (tel ? 0.7 : 1) : (doel.y * h) / 2
    steen.position.x = damp(steen.position.x, tx, k, dt)
    steen.position.y = damp(steen.position.y, ty, k, dt)
    steen.position.z = damp(steen.position.z, doel.z, k, dt)
    steen.scale.setScalar(damp(steen.scale.x, doel.s, k, dt))
    steen.rotation.x = damp(steen.rotation.x, obj.basis[0] + obj.kantel * doel.r[0] + py * 0.25, k, dt)
    steen.rotation.y = damp(steen.rotation.y, obj.basis[1] + doel.r[1] + px * 0.4, k, dt)
    steen.rotation.z = damp(steen.rotation.z, obj.basis[2] + obj.kantel * doel.r[2], k, dt)
    const voortgang = scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)
    obj.stap(t, voortgang, voet ? 1 : OPEN[bed.stand] ?? 1, stil ? 1000 : dt)
    // meedraaien met het scrollen, en heel langzaam uit zichzelf
    if (!stil) {
      spin += scrollV * 0.0016 + dt * 0.08
      draai.rotation.y = spin
      draai.position.y = Math.sin(t * 1.1) * 0.06
    }
    scrollV = 0

    // de druppels draaien om de steen
    const spreid = (steen.userData.d = damp((steen.userData.d as number) ?? doel.d, doel.d, stil ? 1000 : 1.4, dt))
    druppels.forEach((m) => {
      const d = m.userData as (typeof DRUPPELS)[number]
      const a = d.f + t * d.v + spin * 0.15
      const r = d.r * steen.scale.x * (0.6 + 0.4 * spreid)
      m.position.set(
        steen.position.x + Math.cos(a) * r,
        steen.position.y + d.h * steen.scale.x + Math.sin(t * 0.9 + d.f) * 0.06,
        steen.position.z + Math.sin(a) * r * 0.7,
      )
      m.scale.setScalar(d.s * steen.scale.x * Math.min(1, spreid * 1.4) * (tel ? 1.1 : 1))
      m.rotation.set(Math.sin(t + d.f) * 0.2, a, Math.cos(t * 0.8 + d.f) * 0.2)
      m.visible = obj.druppels && spreid > 0.02
    })

    // de kringen: alleen als de druppel boven het water hangt
    kringen.forEach((m, i) => {
      const fase = stil ? 0.5 + i * 0.12 : (t * 0.35 + i / kringen.length) % 1
      m.position.set(steen.position.x, randY + 0.02, 0.3)
      m.scale.setScalar(0.2 + fase * 2.6 * steen.scale.x)
      ;(m.material as THREE.MeshBasicMaterial).opacity = voet ? (1 - fase) * 0.5 : 0
      m.visible = voet
    })

    // de rand: groeit omhoog als hij in beeld komt, buigt weg van de muis
    randGroep.visible = randZichtbaar
    if (randZichtbaar) {
      randGroep.position.y = randY
      const groei = (randGroep.userData.g = damp((randGroep.userData.g as number) ?? 0, voet ? 1 : 0.2, stil ? 1000 : 2, dt))
      const muisX = (px * w) / 2
      const muisY = (-py * h) / 2
      planten.forEach((p, i) => {
        const x = (i / (N - 1) - 0.5) * w * 1.06 + Math.sin(i * 12.9) * 0.08
        p.position.set(x, 0, 0.4 + ((i * 3) % 4) * 0.12)
        const maat = (tel ? 0.7 : 1) * (0.8 + (0.4 * ((i * 7) % 5)) / 4)
        p.scale.set(maat, maat * groei, maat)
        const dx = x - muisX
        const dy = randY + 0.4 - muisY
        const nabij = Math.max(0, 1 - Math.hypot(dx, dy * 1.4) / 1.3)
        const buig = (stil ? 0 : Math.sin(t * 1.3 + i) * 0.05) + Math.sign(dx || 1) * -nabij * 0.75
        p.rotation.z = damp(p.rotation.z, buig, stil ? 1000 : 6, dt)
      })
    }

    renderer.render(scene, camera)
    eerste = false
  }
  stap()
  houder.dataset.klaar = ""

  return () => {
    cancelAnimationFrame(frame)
    removeEventListener("scroll", opScroll)
    removeEventListener("resize", opMaatVenster)
    renderer.dispose()
    renderer.domElement.remove()
  }
}
