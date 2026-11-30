"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import qrcode from "qrcode-generator"
import * as THREE from "three"
import { T } from "@/components/taal"
import { useTaal } from "@/components/taal-klant"
import { Pijl } from "@/components/pijl"
import type { L } from "@/lib/i18n"

// QR-boom (eigenaar, 30 nov 2026, naar een reel: "Can we build this?", daarna
// "dat is never nooit hetzelfde"). Een link wordt een tuintje van blokjes: de
// grond is de QR-code, met gras op de donkere modules, en in het midden staat
// een boom waarvan de bladeren alleen boven donkere modules hangen. Recht van
// boven is het dus een scanbare code; tik en de camera kantelt en de boom
// vouwt zich open. Tik nog eens en hij vouwt terug. three.js (ADR 0013).

const RAND = 2 // grond rond de code, in modules; de lichte achtergrond doet de rest van de stille zone
const LICHT = "#EFEBE1" // lichte modules en achtergrond

type Seizoen = "lente" | "zomer" | "herfst"
const SEIZOENEN: { id: Seizoen; naam: L; gras: string[]; blad: string }[] = [
  { id: "lente", naam: { nl: "Lente", en: "Spring" }, gras: ["#4F8F3A", "#5A9A41", "#47833A", "#3F7A35"], blad: "#B04A72" },
  { id: "zomer", naam: { nl: "Zomer", en: "Summer" }, gras: ["#3E7A35", "#4A8A3B", "#356B30", "#2F6230"], blad: "#2F6B3A" },
  { id: "herfst", naam: { nl: "Herfst", en: "Autumn" }, gras: ["#6A6A2A", "#5E5A26", "#73622A", "#525C28"], blad: "#C2401F" },
]
const BLADKLEUREN: { hex: string; naam: L }[] = [
  { hex: "#B04A72", naam: { nl: "Bloesem", en: "Blossom" } },
  { hex: "#7A4A9A", naam: { nl: "Paars", en: "Purple" } },
  { hex: "#C2401F", naam: { nl: "Rood", en: "Red" } },
  { hex: "#D9761E", naam: { nl: "Oranje", en: "Orange" } },
  { hex: "#2F6B3A", naam: { nl: "Groen", en: "Green" } },
  { hex: "#2F5D8A", naam: { nl: "Blauw", en: "Blue" } },
]
const SCHORS = ["#5A3E2B", "#4A3222", "#634532"]

function ruis(a: number, b: number, c = 0) {
  const x = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453
  return x - Math.floor(x)
}

function maakCode(tekst: string) {
  const q = qrcode(0, "M")
  q.addData(String.fromCharCode(...new TextEncoder().encode(tekst)))
  q.make()
  const n = q.getModuleCount()
  const donker = (r: number, c: number) => r >= 0 && c >= 0 && r < n && c < n && q.isDark(r, c)
  return { n, donker }
}

type Blok = {
  x: number
  z: number
  /** breedte en diepte: 1 voor de grond, kleiner voor de boom */
  w: number
  /** onderkant en hoogte in de boomstand */
  y: number
  h: number
  /** in de QR-stand: plat op de grond, het hoogste blok bovenop */
  qy: number
  boom: boolean
  /** volgorde van het uitvouwen, 0..1 */
  vouw: number
  kleur: THREE.Color
}

function bouwTuin(tekst: string, gras: string[], blad: string) {
  const { n, donker } = maakCode(tekst)
  const blokken: Blok[] = []
  const zijde = n + 2 * RAND
  const half = zijde / 2
  const grasKleuren = gras.map((g) => new THREE.Color(g))
  const licht = new THREE.Color(LICHT)
  const basis = new THREE.Color(blad)
  const hsl = { h: 0, s: 0, l: 0 }
  basis.getHSL(hsl)

  // De grond: elke module een blokje, gras iets hoger dan de lichte modules.
  for (let r = -RAND; r < n + RAND; r++)
    for (let c = -RAND; c < n + RAND; c++) {
      const d = donker(r, c)
      const h = d ? 1 : 0.55
      blokken.push({
        x: c + RAND - half + 0.5,
        z: r + RAND - half + 0.5,
        y: 0,
        w: 1,
        h,
        qy: 0,
        boom: false,
        vouw: 0,
        kleur: d ? grasKleuren[Math.floor(ruis(r, c) * grasKleuren.length)] : licht,
      })
    }

  // De boom, in blokjes van een derde module (eigenaar, 30 nov 2026: "subtieler met meer pixels").
  // Stam en kruin staan alleen boven donkere modules, dus recht van boven blijft het een code.
  const K = 3
  const s = 1 / K
  const mid = n / 2
  const stamHoogte = Math.max(4, Math.round(n * 0.3))
  const R = n * 0.3
  const Ry = R * 0.72
  const kruinY = 1 + stamHoogte + Ry * 0.55
  const top = kruinY + Ry
  const lagen = Math.ceil((top - 1) / s) + 1
  const vol = new Set<string>()
  const soort = new Map<string, boolean>() // true = schors
  const sleutel = (i: number, j: number, k: number) => `${i},${j},${k}`
  for (let i = 0; i < n * K; i++)
    for (let k = 0; k < n * K; k++) {
      const c = Math.floor(i / K)
      const r = Math.floor(k / K)
      if (!donker(r, c)) continue
      const x = (i + 0.5) * s
      const z = (k + 0.5) * s
      // stam: een dunne ronde kolom in het midden
      const stam = Math.hypot(x - mid, z - mid) < 0.75
      const dx = (x - mid) / R
      const dz = (z - mid) / R
      const rest = 1 - dx * dx - dz * dz + (ruis(i, k, 9) - 0.5) * 0.12
      const span = rest > 0 ? Ry * Math.sqrt(rest) : -1
      const onder = kruinY - span * (0.65 + ruis(k, i) * 0.25)
      const boven = kruinY + span * (0.96 + ruis(i, k, 3) * 0.08)
      for (let j = 0; j < lagen; j++) {
        const y = 1 + (j + 0.5) * s
        if (span > 0 && y >= onder && y <= boven) {
          vol.add(sleutel(i, j, k))
          soort.set(sleutel(i, j, k), false)
        } else if (stam && y < kruinY) {
          vol.add(sleutel(i, j, k))
          soort.set(sleutel(i, j, k), true)
        }
      }
    }
  const toren: Blok[] = []
  for (const key of vol) {
    const [i, j, k] = key.split(",").map(Number)
    // Alleen de buitenkant: een blokje dat aan alle kanten ingesloten zit, zie je nooit.
    if (vol.has(sleutel(i + 1, j, k)) && vol.has(sleutel(i - 1, j, k)) && vol.has(sleutel(i, j + 1, k)) && vol.has(sleutel(i, j - 1, k)) && vol.has(sleutel(i, j, k + 1)) && vol.has(sleutel(i, j, k - 1))) continue
    const y = 1 + j * s
    const hoogte = (y - 1) / (top - 1)
    const schors = soort.get(key)
    const kleur = schors
      ? new THREE.Color(SCHORS[Math.floor(ruis(i, k, j) * SCHORS.length)])
      : new THREE.Color().setHSL(
          hsl.h + (ruis(i, k, j) - 0.5) * 0.02,
          hsl.s * 0.9,
          Math.min(0.5, Math.max(0.16, hsl.l + (hoogte - 0.6) * 0.1 + (ruis(k, j, i) - 0.5) * 0.06)),
        )
    toren.push({ x: (i + 0.5) * s - half + RAND, z: (k + 0.5) * s - half + RAND, w: s, y, h: s, qy: 1 + j * 0.0004, boom: true, vouw: hoogte, kleur })
  }
  blokken.push(...toren)
  return { n, zijde, blokken, top }
}

/** Zacht windgeruis met af en toe een vogeltje, alleen gemaakt in de browser. */
function maakGeluid() {
  const ctx = new AudioContext()
  const buf = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate)
  const d = buf.getChannelData(0)
  let laatste = 0
  for (let i = 0; i < d.length; i++) {
    laatste = (laatste + 0.02 * (Math.random() * 2 - 1)) / 1.02
    d[i] = laatste * 3.5
  }
  const bron = ctx.createBufferSource()
  bron.buffer = buf
  bron.loop = true
  const filter = ctx.createBiquadFilter()
  filter.type = "lowpass"
  filter.frequency.value = 500
  const volume = ctx.createGain()
  volume.gain.value = 0.25
  bron.connect(filter).connect(volume).connect(ctx.destination)
  bron.start()
  const fluit = setInterval(() => {
    if (Math.random() < 0.5) return
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    const t = ctx.currentTime
    o.frequency.setValueAtTime(2600 + Math.random() * 1200, t)
    o.frequency.exponentialRampToValueAtTime(3800 + Math.random() * 800, t + 0.08)
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(0.03, t + 0.02)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.15)
    o.connect(g).connect(ctx.destination)
    o.start(t)
    o.stop(t + 0.16)
  }, 1800)
  return () => {
    clearInterval(fluit)
    void ctx.close()
  }
}

export function QrBoom() {
  const en = useTaal() === "en"
  const [link, setLink] = useState("https://gronn.studio")
  const [seizoen, setSeizoen] = useState<Seizoen>("zomer")
  const [bladkleur, setBladkleur] = useState<string | null>(null)
  const [boom, setBoom] = useState(false)
  const [geluid, setGeluid] = useState(false)
  const houder = useRef<HTMLDivElement>(null)
  const scene = useRef<{ zet: (tuin: ReturnType<typeof bouwTuin>) => void; naar: (boom: boolean) => void; png: () => string } | null>(null)

  const z = SEIZOENEN.find((s) => s.id === seizoen)!
  const blad = bladkleur ?? z.blad
  const tekst = link.trim() || "https://gronn.studio"
  const tuin = useMemo(() => bouwTuin(tekst, z.gras, blad), [tekst, z.gras, blad])

  // De scène: één keer opgezet, daarna alleen nieuwe blokjes of een nieuwe stand.
  useEffect(() => {
    const el = houder.current
    if (!el) return
    const stil = matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("stil")
    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
    renderer.setClearColor(LICHT)
    el.appendChild(renderer.domElement)
    renderer.domElement.style.display = "block"
    renderer.domElement.style.width = "100%"
    renderer.domElement.style.height = "100%"

    const wereld = new THREE.Scene()
    // Licht zo afgesteld dat een bovenvlak precies zijn eigen kleur krijgt: het bovenaanzicht is de QR-code.
    wereld.add(new THREE.AmbientLight(0xffffff, Math.PI * 0.55))
    const zon = new THREE.DirectionalLight(0xffffff, Math.PI * 0.5)
    zon.position.set(0.5, 1, 0.35).normalize()
    wereld.add(zon)
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 500)
    const geo = new THREE.BoxGeometry(1, 1, 1)
    const mat = new THREE.MeshLambertMaterial()
    let mesh: THREE.InstancedMesh | null = null
    let huidig: ReturnType<typeof bouwTuin> | null = null

    let stand = 0 // 0 = QR, 1 = boom
    let doel = 0
    let draai = 0
    let frame = 0
    const m = new THREE.Matrix4()
    const pos = new THREE.Vector3()
    const schaal = new THREE.Vector3()
    const rust = new THREE.Quaternion()
    const zacht = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
    const klem = (t: number) => Math.min(1, Math.max(0, t))

    function maat() {
      const w = el!.clientWidth
      renderer.setSize(w, w, false)
    }

    function teken() {
      if (!huidig || !mesh) return
      const { zijde, blokken, top } = huidig
      const t = zacht(stand)
      blokken.forEach((b, i) => {
        if (b.boom) {
          const lok = zacht(klem((stand - b.vouw * 0.45) / 0.55))
          const y = b.qy + (b.y - b.qy) * lok
          const h = 0.002 + (b.h - 0.002) * lok
          pos.set(b.x, y + h / 2, b.z)
          schaal.set(b.w, h, b.w)
        } else {
          pos.set(b.x, b.h / 2, b.z)
          schaal.set(1, b.h, 1)
        }
        m.compose(pos, rust, schaal)
        mesh!.setMatrixAt(i, m)
      })
      mesh.instanceMatrix.needsUpdate = true
      // Camera: recht van boven in de QR-stand, schuin (isometrisch) in de boomstand.
      const kanteling = t * 0.95
      const hoek = t * (Math.PI / 4) + draai
      const afstand = 200
      const midY = t * top * 0.4
      camera.position.set(Math.sin(kanteling) * Math.sin(hoek) * afstand, midY + Math.cos(kanteling) * afstand, Math.sin(kanteling) * Math.cos(hoek) * afstand)
      // De bovenkant van het beeld: recht van boven is dat de bovenrand van de code, schuin is het de lucht.
      camera.up.set(-Math.sin(hoek) * Math.cos(kanteling), Math.sin(kanteling), -Math.cos(hoek) * Math.cos(kanteling)).normalize()
      camera.lookAt(0, midY, 0)
      const blik = (zijde / 2 + 2) * (1 + t * 0.25) // +2: samen met RAND vier modules stille zone
      camera.left = -blik
      camera.right = blik
      camera.top = blik
      camera.bottom = -blik
      camera.updateProjectionMatrix()
      renderer.render(wereld, camera)
    }

    let vorige = 0
    function lus(nu: number) {
      // Op de klok, niet per beeld: een trage telefoon is net zo snel klaar.
      const dt = vorige ? Math.min(0.1, (nu - vorige) / 1000) : 1 / 60
      vorige = nu
      const stap = stil ? 1 : dt / 1.1
      if (stand !== doel) stand = doel > stand ? Math.min(doel, stand + stap) : Math.max(doel, stand - stap)
      if (doel === 1 && stand === 1 && !stil) draai += dt * 0.15
      teken()
      if (stand !== doel || (doel === 1 && !stil)) frame = requestAnimationFrame(lus)
      else {
        frame = 0
        vorige = 0
      }
    }
    function start() {
      if (!frame) frame = requestAnimationFrame(lus)
    }

    scene.current = {
      zet(tuin) {
        huidig = tuin
        if (mesh) {
          wereld.remove(mesh)
          mesh.dispose()
        }
        mesh = new THREE.InstancedMesh(geo, mat, tuin.blokken.length)
        tuin.blokken.forEach((b, i) => mesh!.setColorAt(i, b.kleur))
        wereld.add(mesh)
        teken()
      },
      naar(b) {
        doel = b ? 1 : 0
        if (!b) draai = 0
        start()
      },
      png: () => renderer.domElement.toDataURL("image/png"),
    }
    maat()
    const ro = new ResizeObserver(() => {
      maat()
      teken()
    })
    ro.observe(el)
    return () => {
      cancelAnimationFrame(frame)
      ro.disconnect()
      mesh?.dispose()
      geo.dispose()
      mat.dispose()
      renderer.dispose()
      renderer.domElement.remove()
      scene.current = null
    }
  }, [])

  useEffect(() => scene.current?.zet(tuin), [tuin])
  useEffect(() => scene.current?.naar(boom), [boom])
  useEffect(() => (geluid ? maakGeluid() : undefined), [geluid])

  function download() {
    const url = scene.current?.png()
    if (!url) return
    const a = document.createElement("a")
    a.href = url
    a.download = `gronn-qr-${boom ? "boom" : "code"}-${seizoen}.png`
    a.click()
  }

  return (
    <section className="w-sectie mx-auto flex max-w-[640px] flex-col gap-5" aria-label={en ? "QR tree" : "QR-boom"}>
      <button
        type="button"
        onClick={() => setBoom((b) => !b)}
        aria-pressed={boom}
        className="block w-full cursor-pointer overflow-hidden rounded-[16px] border border-lijn p-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-inkt"
        style={{ background: LICHT }}
      >
        <div ref={houder} data-qr-boom className="aspect-square w-full" aria-hidden />
        <span className="lbl block pb-4 text-center text-[#212529]">
          {boom ? <T t={{ nl: "Tik en hij wordt weer een QR-code", en: "Tap to fold it back into a QR code" }} /> : <T t={{ nl: "Tik en zie de boom", en: "Tap to see the tree" }} />}
        </span>
      </button>

      <div className="flex items-end gap-2">
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <label htmlFor="qr-link" className="lbl">
            <T t={{ nl: "Link", en: "Link" }} />
          </label>
          <input
            id="qr-link"
            type="url"
            inputMode="url"
            maxLength={400}
            value={link}
            onChange={(e) => setLink(e.target.value)}
            className="block w-full min-w-0 rounded-[12px] border border-gedempt bg-veld px-4 py-3 text-[18px] text-inkt outline-none focus:border-inkt"
          />
        </div>
        <button type="button" onClick={download} className="knop bg-oranje text-antraciet">
          PNG
          <Pijl richting="s" />
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {SEIZOENEN.map((s) => (
          <button
            key={s.id}
            type="button"
            aria-pressed={seizoen === s.id}
            onClick={() => {
              setSeizoen(s.id)
              setBladkleur(null)
            }}
            className={`knop-klein flex-1 border ${seizoen === s.id ? "border-inkt bg-inkt text-grond" : "border-lijn text-inkt"}`}
          >
            <T t={s.naam} />
          </button>
        ))}
        <button type="button" aria-pressed={geluid} onClick={() => setGeluid((g) => !g)} className={`knop-klein border ${geluid ? "border-inkt bg-inkt text-grond" : "border-lijn text-inkt"}`}>
          <T t={geluid ? { nl: "Geluid aan", en: "Sound on" } : { nl: "Geluid uit", en: "Sound off" }} />
        </button>
      </div>

      <fieldset className="m-0 flex flex-wrap items-center gap-3 border-0 p-0">
        <legend className="lbl mb-2 p-0">
          <T t={{ nl: "Bladkleur", en: "Leaf colour" }} />
        </legend>
        {BLADKLEUREN.map((k) => (
          <button
            key={k.hex}
            type="button"
            aria-pressed={blad === k.hex}
            aria-label={en ? k.naam.en : k.naam.nl}
            title={en ? k.naam.en : k.naam.nl}
            onClick={() => setBladkleur(k.hex)}
            className={`size-[32px] cursor-pointer rounded-full border-2 p-0 ${blad === k.hex ? "border-inkt" : "border-transparent"}`}
            style={{ background: k.hex, boxShadow: `inset 0 0 0 3px ${blad === k.hex ? "var(--grond)" : "transparent"}` }}
          />
        ))}
      </fieldset>
    </section>
  )
}
