// De kruiwagen: de rode draad van de scroll. Hij rijdt voorop, brengt per hoofdstuk iets anders
// en je kunt hem vastpakken om zelf te sturen (dan bepaalt index.html waar hij staat).
import * as THREE from "three"
const { PI, sin, cos, atan2, max, min, abs, hypot } = Math
const klem = (x, a = 0, b = 1) => max(a, min(b, x))
const zacht = (a, b, x) => { const t = klem((x - a) / (b - a)); return t * t * (3 - 2 * t) }

// [camerapunt, x, z]. Tot punt 11 is de grond nog leeg en kan hij overal rijden; daarna blijft hij op het pad en het terras.
const RIT = [
  [2.7, -0.2, 12.5], [3.4, -1.1, 8.4], [4, -2.4, 5.9], [5, -4.5, 3.6], [5.7, -5.2, 1.6], [6.2, -4.9, 0.2], [6.7, -4.0, -0.3], [7.2, -3.3, 0.7], [7.7, -3.1, 2.4], [8.3, -2.0, 4.5],
  [9, 2.0, 5.2], [9.5, 5.2, 3.9], [9.75, 6.4, 2.5], [9.9, 7.3, 2.4], [10.05, 7.4, 3.4], [10.25, 6.3, 4.6], [10.5, 3.8, 5.4], [10.85, 0.4, 5.9], [11.2, -2.2, 5.9],
  [13.9, -2.4, 5.8], [14.3, -3.7, 4.8], [14.65, -4.8, 4.0], [15, -5.0, 3.5], [15.5, -5.0, 2.2], [15.9, -5.0, 0.6], [16.2, -4.5, -0.6], [16.5, -3.5, -1.3], [16.8, -3.15, -2.4], [17, -2.95, -3.5],
  [18.4, -3.0, -3.6], [18.55, -3.5, -4.4], [18.7, -4.6, -4.4], [18.8, -6.2, -3.9], [18.9, -6.55, -2.4], [19, -6.3, -1.0], [19.2, -5.3, 0.2], [19.55, -4.95, 1.4], [20, -4.9, 2.6],
]
const lijn = new THREE.CatmullRomCurve3(RIT.map(([, x, z]) => new THREE.Vector3(x, 0, z)), false, "centripetal"), N = RIT.length - 1, STUK = 24
const PUNT = lijn.getPoints(N * STUK), AF = [0]; for (let i = 1; i < PUNT.length; i++) AF.push(AF[i - 1] + PUNT[i].distanceTo(PUNT[i - 1]))
const afstandBij = (u) => { if (u <= RIT[0][0]) return 0; for (let i = 0; i < N; i++) if (u <= RIT[i + 1][0]) { const k = (u - RIT[i][0]) / (RIT[i + 1][0] - RIT[i][0]); return AF[i * STUK] + (AF[(i + 1) * STUK] - AF[i * STUK]) * k } return AF.at(-1) }
const opAfstand = (s) => { s = klem(s, 0, AF.at(-1)); let a = 0, b = AF.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (AF[m] <= s) a = m; else b = m } const k = (s - AF[a]) / (AF[b] - AF[a] || 1); return [PUNT[a].x + (PUNT[b].x - PUNT[a].x) * k, PUNT[a].z + (PUNT[b].z - PUNT[a].z) * k] }
/** waar de kruiwagen staat bij camerapunt u, welke kant hij op wijst en hoe ver hij gereden heeft */
export function ritBij(u) {
  let s = 0; for (let i = -3; i <= 3; i++) s += afstandBij(u + i * 0.05); s /= 7   // rustig optrekken en remmen
  const [x, z] = opAfstand(s), a = opAfstand(s - 0.35), b = opAfstand(s + 0.35)
  return { x, z, h: atan2(b[0] - a[0], b[1] - a[1]), s }
}

// de camera rijdt mee zolang de tuin wordt gemaakt: [camerapunt, richting vanaf de kar in graden (0 = zuid, 90 = oost), afstand, hoogte]
const MEE = [[3.2, 62, 5.4, 2.2], [4, 38, 4.4, 1.9], [5, 58, 4.4, 1.9], [6, 22, 4.4, 2], [6.7, -20, 4.6, 2.3], [7.3, -58, 4.8, 2.7], [8.3, -18, 5, 2.9], [9, 10, 5.2, 3], [9.5, 34, 5, 2.9], [9.9, 58, 4.6, 2.7], [10.3, 68, 4.6, 3.1], [10.9, 86, 4.6, 2.7], [11.6, 80, 4.6, 2.1]]
const meeLijn = new THREE.CatmullRomCurve3(MEE.map(([, a, d, h]) => new THREE.Vector3(a / 20, d, h)), false, "catmullrom", 0.5)
/** waar de camera staat als hij meerijdt, en hoe sterk dat telt */
export function meerijden(u, kar, uit, smal) {
  const sterk = zacht(2.7, 3.5, u) * (1 - zacht(10.75, 11.6, u)); if (!sterk) return 0
  let i = 0; while (i < MEE.length - 2 && u > MEE[i + 1][0]) i++
  const v = meeLijn.getPoint((i + klem((u - MEE[i][0]) / (MEE[i + 1][0] - MEE[i][0]))) / (MEE.length - 1)), a = v.x * 20 * PI / 180, d = v.y * (smal ? 1.12 : 1)
  uit.set(kar.x + sin(a) * d, max(kar.y, 0) + v.z, kar.z + cos(a) * d); return sterk
}

export function maakKar(vloer) {
  const g = new THREE.Group(), stoffen = []
  const stof = (c) => { const m = new THREE.MeshLambertMaterial({ color: c, flatShading: true, side: THREE.DoubleSide }); m.userData.kleur = m.color.clone(); stoffen.push(m); return m }
  const oranje = stof("#ff5b04"), donker = stof("#2b2d30"), hout = stof("#a27a50"), staal = stof("#aeb4b9")
  const erbij = (geo, m, x = 0, y = 0, z = 0, in_ = g) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); in_.add(o); return o }
  const balk = (a, b, d, m, in_ = g) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), o = erbij(new THREE.CylinderGeometry(d, d, A.distanceTo(B), 8), m, 0, 0, 0, in_); o.position.copy(A).add(B).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize()); return o }
  // de bak: onder smal, boven breed, voorkant schuin. Voorkant is +z
  const o = [[-0.17, 0.3, -0.2], [0.17, 0.3, -0.2], [0.15, 0.32, 0.22], [-0.15, 0.32, 0.22]], b = [[-0.31, 0.6, -0.36], [0.31, 0.6, -0.36], [0.27, 0.64, 0.52], [-0.27, 0.64, 0.52]], p = []
  const vier = (a, c, d, e) => p.push(...a, ...c, ...d, ...a, ...d, ...e); vier(...o); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; vier(o[i], o[j], b[j], b[i]) }
  const bak = new THREE.BufferGeometry(); bak.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); bak.computeVertexNormals(); erbij(bak, oranje)
  for (let i = 0; i < 4; i++) balk(b[i], b[(i + 1) % 4], 0.014, oranje)
  for (const k of [-1, 1]) { balk([k * 0.08, 0.2, 0.56], [k * 0.29, 0.5, -0.95], 0.02, hout); balk([k * 0.292, 0.5, -0.82], [k * 0.306, 0.53, -1.0], 0.027, donker); balk([k * 0.2, 0.34, -0.3], [k * 0.23, 0.02, -0.34], 0.016, donker) }
  const wiel = new THREE.Group(); wiel.position.set(0, 0.2, 0.56); g.add(wiel)
  erbij(new THREE.TorusGeometry(0.155, 0.045, 10, 26), donker, 0, 0, 0, wiel).rotation.y = PI / 2
  for (let i = 0; i < 3; i++) erbij(new THREE.BoxGeometry(0.02, 0.29, 0.03), staal, 0, 0, 0, wiel).rotation.x = i * PI / 3
  // zachte schaduw; de grote schaduwkaart van de tuin blijft stilstaan
  const c = document.createElement("canvas"); c.width = c.height = 128; { const x = c.getContext("2d"), q = x.createRadialGradient(64, 64, 6, 64, 64, 62); q.addColorStop(0, "rgba(16,18,14,.55)"); q.addColorStop(1, "rgba(16,18,14,0)"); x.fillStyle = q; x.fillRect(0, 0, 128, 128) }
  const vlek = erbij(new THREE.PlaneGeometry(1.05, 2.1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }), 0, 0.03, -0.1); vlek.rotation.x = -PI / 2

  // de lading per hoofdstuk: [van, tot] in camerapunten
  const lading = (van, tot) => { const l = new THREE.Group(); l.position.y = 0.42; l.userData = { van, tot }; g.add(l); return l }
  const gereedschap = lading(-9, 5), stenen = lading(5, 8.7), water = lading(8.7, 9.95), planten = lading(9.95, 99)
  { const l = gereedschap                                          // schop, piketten en het opgerolde plan
    balk([0.1, 0.16, 0.5], [0.16, 0.34, -0.75], 0.017, hout, l); const blad = erbij(new THREE.BoxGeometry(0.17, 0.02, 0.26), staal, 0.09, 0.13, 0.62, l); blad.rotation.x = 0.15; balk([0.09, 0.34, -0.76], [0.23, 0.34, -0.76], 0.017, hout, l)
    for (let i = 0; i < 5; i++) balk([-0.2 + i * 0.05, 0.1 + (i % 2) * 0.04, -0.28], [-0.17 + i * 0.045, 0.14 + (i % 2) * 0.04, 0.42], 0.014, hout, l)
    balk([-0.19, 0.26, -0.3], [-0.1, 0.28, 0.4], 0.045, stof("#fbfaf7"), l) }
  { const s = [stof("#a08d77"), stof("#8d7d6b"), stof("#b3a18a")]   // ronde keien, zoals langs de vijver
    ;[[-0.13, 0.06, -0.16, 0.15], [0.13, 0.05, -0.14, 0.14], [0, 0.05, 0.1, 0.16], [-0.14, 0.08, 0.3, 0.12], [0.14, 0.08, 0.3, 0.13], [0.01, 0.24, -0.02, 0.14], [-0.03, 0.22, 0.24, 0.1]].forEach(([x, y, z, r], i) => { const q = erbij(new THREE.IcosahedronGeometry(r, 1), s[i % 3], x, y, z, stenen); q.scale.set(1.12, 0.8, 1); q.rotation.set(i, i * 2, i * 3) }) }
  { const v = new THREE.BufferGeometry(), y = 0.12; v.setAttribute("position", new THREE.Float32BufferAttribute([-0.265, y, -0.31, 0.265, y, -0.31, 0.235, y, 0.43, -0.265, y, -0.31, 0.235, y, 0.43, -0.235, y, 0.43], 3)); v.computeVertexNormals()
    const m = new THREE.MeshPhongMaterial({ color: "#7f9aa3", specular: "#ffffff", shininess: 90, side: THREE.DoubleSide }); m.userData.kleur = m.color.clone(); stoffen.push(m); erbij(v, m, 0, 0, 0, water) }
  { const l = planten, groen = stof("#6f8c54"), paars = stof("#7d6cc4"), roze = stof("#d88aa8"), wit = stof("#f4efe0"), pot = stof("#8c5a3c")
    ;[[-0.14, -0.18, paars, 0.36], [0.14, -0.14, roze, 0.42], [-0.1, 0.14, wit, 0.34], [0.13, 0.2, paars, 0.33], [0, 0.38, roze, 0.26]].forEach(([x, z, kleur, h], n) => {
      erbij(new THREE.CylinderGeometry(0.085, 0.065, 0.13, 10), pot, x, 0.09, z, l)
      for (let i = 0; i < 11; i++) { const a = i * 2.4 + n, r = 0.03 + 0.1 * Math.sqrt(i / 11), t = [x + cos(a) * r, 0.14 + h * (0.78 + 0.22 * sin(i * 5 + n)), z + sin(a) * r]; balk([x + cos(a) * r * 0.3, 0.14, z + sin(a) * r * 0.3], t, 0.006, groen, l); kleur === paars ? erbij(new THREE.ConeGeometry(0.02, 0.13, 5), kleur, ...t, l) : erbij(new THREE.IcosahedronGeometry(0.036, 0), kleur, ...t, l) }
      for (let i = 0; i < 6; i++) { const a = i * 1.05 + n, q = erbij(new THREE.ConeGeometry(0.03, 0.17, 4), groen, x + cos(a) * 0.075, 0.2, z + sin(a) * 0.075, l); q.rotation.set(sin(a) * 0.7, 0, -cos(a) * 0.7) }
    }) }
  g.scale.setScalar(1.15); g.traverse((o) => { o.castShadow = false })

  const st = { x: 0, y: 0, z: 0, h: 0 }
  /** zet de kar neer: plek, richting, gereden meters, camerapunt voor de lading en hoeveel licht hij krijgt */
  function zet({ x, z, h, s }, u, licht) {
    const y = (a) => vloer(x + sin(h) * a, z + cos(h) * a), voor = y(0.6), na = y(-0.4)
    Object.assign(st, { x, z, h, y: (voor + na) / 2 }); g.position.set(x, st.y + 0.01, z); g.rotation.set(-klem(atan2(voor - na, 1), -0.35, 0.35), h, 0, "YXZ"); wiel.rotation.x = s / 0.23
    g.visible = u > 2.75
    for (const l of [gereedschap, stenen, water, planten]) { const { van, tot } = l.userData, a = zacht(van - 0.2, van, u) * (1 - zacht(tot - 0.2, tot, u)); l.visible = a > 0.01; l.scale.setScalar(max(0.01, a)) }
    for (const m of stoffen) m.color.copy(m.userData.kleur).multiplyScalar(licht); vlek.material.opacity = licht
  }
  /** raakt de straal de kar? */
  const raakt = ({ origin: o, direction: d }) => { if (!g.visible) return false; const c = [st.x - o.x, st.y + 0.45 - o.y, st.z - o.z], t = c[0] * d.x + c[1] * d.y + c[2] * d.z; return t > 0 && hypot(c[0] - d.x * t, c[1] - d.y * t, c[2] - d.z * t) < max(0.75, t * 0.045) }
  return { g, st, zet, raakt }
}
