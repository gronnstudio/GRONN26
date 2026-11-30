"use client"

import { useMemo, useState } from "react"
import qrcode from "qrcode-generator"
import { T } from "@/components/taal"
import { useTaal } from "@/components/taal-klant"
import { Pijl } from "@/components/pijl"
import type { L } from "@/lib/i18n"
import "./qr-boom.css"

// QR-boom (eigenaar, 30 nov 2026, naar een reel: "Can we build this?"): een
// link wordt een QR-code van bladeren en aarde. Tik erop en dezelfde blokjes
// vouwen zich tot een boom; tik nog eens en het is weer een scanbare code.
// Eigen versie in 2D: geen 3D-bibliotheek, geen geluid, geen kleurkiezer
// (gouden regel); de seizoenen geven de kleur. De code staat altijd op een
// vaste lichte grond, los van het thema, anders scant hij niet.

const GROND = "#F8F9FA"
const RAND = 4 // stille zone rond de code, in modules

type Seizoen = "lente" | "zomer" | "herfst"
const SEIZOENEN: { id: Seizoen; naam: L; blad: string[] }[] = [
  { id: "lente", naam: { nl: "Lente", en: "Spring" }, blad: ["#2F6B3A", "#3B7A35", "#245A33", "#9C3D5E"] },
  { id: "zomer", naam: { nl: "Zomer", en: "Summer" }, blad: ["#23483A", "#1F5A3A", "#2E6B45", "#174030"] },
  { id: "herfst", naam: { nl: "Herfst", en: "Autumn" }, blad: ["#A14312", "#B84000", "#7A4A14", "#8C2F14"] },
]
const SCHORS = ["#5A3E2B", "#4A3222"]

// Een vaste "willekeur" per cel, zodat de kleuren niet verspringen bij elke render.
function ruis(a: number, b: number) {
  const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453
  return x - Math.floor(x)
}

function maakCode(tekst: string) {
  const q = qrcode(0, "M")
  const bytes = new TextEncoder().encode(tekst)
  q.addData(String.fromCharCode(...bytes))
  q.make()
  const n = q.getModuleCount()
  const cellen: { r: number; c: number }[] = []
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) cellen.push({ r, c })
  return { n, cellen }
}

/** Evenveel plekken in een boom als er donkere modules zijn: eerst de stam, dan de kruin van binnen naar buiten. */
function boomPlekken(aantal: number, n: number) {
  const breedte = Math.max(2, Math.round(n * 0.09))
  const hoogte = Math.round(n * 0.32)
  const stam: { x: number; y: number }[] = []
  for (let y = 0; y < hoogte; y++) for (let x = 0; x < breedte; x++) stam.push({ x: x - Math.floor(breedte / 2), y })
  const kruinAantal = Math.max(0, aantal - stam.length)
  const straal = Math.sqrt(kruinAantal / Math.PI)
  const midden = hoogte + straal * 0.75
  const kandidaten: { x: number; y: number; d: number }[] = []
  const bereik = Math.ceil(straal * 1.6) + 2
  for (let y = hoogte - 1; y <= midden + bereik; y++)
    for (let x = -bereik; x <= bereik; x++) {
      const d = Math.hypot(x / 1.15, y - midden) + ruis(x, y) * 1.4
      kandidaten.push({ x, y, d })
    }
  kandidaten.sort((a, b) => a.d - b.d)
  const bezet = new Set(stam.map((p) => `${p.x},${p.y}`))
  const kruin: { x: number; y: number }[] = []
  for (const k of kandidaten) {
    if (kruin.length >= kruinAantal) break
    if (bezet.has(`${k.x},${k.y}`)) continue
    kruin.push(k)
  }
  return { stam: stam.slice(0, aantal), kruin }
}

export function QrBoom() {
  const en = useTaal() === "en"
  const [link, setLink] = useState("https://gronn.studio")
  const [seizoen, setSeizoen] = useState<Seizoen>("zomer")
  const [boom, setBoom] = useState(false)

  const tekst = link.trim() || "https://gronn.studio"
  const { n, blokken } = useMemo(() => {
    const { n, cellen } = maakCode(tekst)
    const { stam, kruin } = boomPlekken(cellen.length, n)
    // Onderste rijen van de code worden de stam, de rest de kruin: zo groeit de boom uit de grond.
    const code = [...cellen].sort((a, b) => b.r - a.r || a.c - b.c)
    const plekken = [...stam, ...kruin].sort((a, b) => a.y - b.y || a.x - b.x)
    const xs = plekken.map((p) => p.x)
    const ys = plekken.map((p) => p.y)
    const minX = Math.min(...xs)
    const w = Math.max(...xs) - minX + 1
    const h = Math.max(...ys) + 1
    const vak = n + 2 * RAND - 2
    const s = Math.min(1, vak / w, vak / h)
    const ox = (n + 2 * RAND - w * s) / 2
    const vloer = n + 2 * RAND - 1
    const stamSet = new Set(stam.map((p) => `${p.x},${p.y}`))
    const blokken = code.map((cel, i) => {
      const p = plekken[i]
      return {
        sleutel: `${cel.r}-${cel.c}`,
        qx: cel.c + RAND,
        qy: cel.r + RAND,
        bx: +(ox + (p.x - minX) * s).toFixed(3),
        by: +(vloer - (p.y + 1) * s).toFixed(3),
        s: +s.toFixed(4),
        schors: stamSet.has(`${p.x},${p.y}`),
        kleur: ruis(cel.r + 0.5, cel.c + 0.5),
        vertraging: Math.round((i / code.length) * 500),
      }
    })
    return { n, blokken }
  }, [tekst])

  const blad = SEIZOENEN.find((z) => z.id === seizoen)!.blad
  const kleurVan = (b: (typeof blokken)[number]) =>
    b.schors ? SCHORS[Math.floor(b.kleur * SCHORS.length)] : blad[Math.floor(b.kleur * blad.length)]
  const zijde = n + 2 * RAND

  function download() {
    const px = 16
    const doek = document.createElement("canvas")
    doek.width = doek.height = zijde * px
    const ctx = doek.getContext("2d")
    if (!ctx) return
    ctx.fillStyle = GROND
    ctx.fillRect(0, 0, doek.width, doek.height)
    for (const b of blokken) {
      ctx.fillStyle = kleurVan(b)
      ctx.fillRect(b.qx * px, b.qy * px, px, px)
    }
    const a = document.createElement("a")
    a.href = doek.toDataURL("image/png")
    a.download = `gronn-qr-${seizoen}.png`
    a.click()
  }

  return (
    <section className="w-sectie grid gap-8 md:grid-cols-[minmax(0,1fr)_320px] md:items-start" aria-label={en ? "QR tree" : "QR-boom"}>
      <div>
        <button
          type="button"
          onClick={() => setBoom((b) => !b)}
          aria-pressed={boom}
          className="block w-full max-w-[560px] cursor-pointer rounded-[16px] border border-lijn p-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-inkt"
          style={{ background: GROND }}
        >
          <svg data-qr-boom viewBox={`0 0 ${zijde} ${zijde}`} className="block h-auto w-full" shapeRendering="crispEdges" aria-hidden>
            {blokken.map((b) => (
              <rect
                key={b.sleutel}
                width={1}
                height={1}
                fill={kleurVan(b)}
                className="qr-blok"
                style={{
                  transform: boom ? `translate(${b.bx}px, ${b.by}px) scale(${b.s})` : `translate(${b.qx}px, ${b.qy}px)`,
                  transitionDelay: `${boom ? b.vertraging : 500 - b.vertraging}ms`,
                }}
              />
            ))}
          </svg>
          <span className="lbl block border-t border-lijn py-3 text-center text-[#212529]">
            {boom ? <T t={{ nl: "Tik voor de QR-code", en: "Tap for the QR code" }} /> : <T t={{ nl: "Tik en hij groeit uit tot een boom", en: "Tap and it grows into a tree" }} />}
          </span>
        </button>
      </div>

      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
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

        <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
          <legend className="lbl mb-2 p-0">
            <T t={{ nl: "Seizoen", en: "Season" }} />
          </legend>
          <div className="flex flex-wrap gap-2">
            {SEIZOENEN.map((z) => (
              <button
                key={z.id}
                type="button"
                aria-pressed={seizoen === z.id}
                onClick={() => setSeizoen(z.id)}
                className={`knop-klein border ${seizoen === z.id ? "border-inkt bg-inkt text-grond" : "border-lijn text-inkt"}`}
              >
                <T t={z.naam} />
              </button>
            ))}
          </div>
        </fieldset>

        <button type="button" onClick={download} className="knop self-start bg-oranje text-antraciet">
          <T t={{ nl: "Download als PNG", en: "Download as PNG" }} />
          <Pijl richting="s" />
        </button>
        <p className="m-0 text-[14px] leading-relaxed text-gedempt">
          <T
            t={{
              nl: "De download is altijd de QR-code, scherp genoeg voor een bord of kaartje. Test hem even met je telefoon voor je drukt.",
              en: "The download is always the QR code, sharp enough for a sign or a card. Give it a quick scan with your phone before printing.",
            }}
          />
        </p>
      </div>
    </section>
  )
}
