import type { Stuk } from "./bewaar"
import { hartLetter, lijnen } from "./hart"

export const PAPIER = "#f8f9fa"
export const INKT = "#212529"
const ORANJE = "#ff5b04"
/** Zelfde hoek als elke foto op de site (--foto-hoek in landschap.css). */
const HOEK = 24
export const NOTITIE = { rand: 16, letter: 18, regel: 26 }

function naarJpg(doek: HTMLCanvasElement, kwaliteit: number): Promise<Blob> {
  return new Promise((klaar, mis) => doek.toBlob((b) => (b ? klaar(b) : mis(new Error("leeg"))), "image/jpeg", kwaliteit))
}

/** Een gekozen foto, hooguit 1800px, als JPG. Dat haalt ook de locatie uit de foto. */
export async function verklein(bestand: Blob): Promise<{ beeld: Blob; b: number; h: number }> {
  const bron = await createImageBitmap(bestand)
  const schaal = Math.min(1, 1800 / Math.max(bron.width, bron.height))
  const doek = document.createElement("canvas")
  doek.width = Math.max(1, Math.round(bron.width * schaal))
  doek.height = Math.max(1, Math.round(bron.height * schaal))
  const c = doek.getContext("2d")!
  c.fillStyle = "#fff" // doorzichtige PNG's worden anders zwart
  c.fillRect(0, 0, doek.width, doek.height)
  c.drawImage(bron, 0, 0, doek.width, doek.height)
  bron.close()
  return { beeld: await naarJpg(doek, 0.86), b: doek.width, h: doek.height }
}

export function omvang(stukken: Stuk[]) {
  const x = Math.min(...stukken.map((s) => s.x))
  const y = Math.min(...stukken.map((s) => s.y))
  return { x, y, b: Math.max(...stukken.map((s) => s.x + s.b)) - x, h: Math.max(...stukken.map((s) => s.y + s.h)) - y }
}

function regels(c: CanvasRenderingContext2D, tekst: string, breedte: number) {
  const uit: string[] = []
  for (const alinea of tekst.split("\n")) {
    let regel = ""
    for (const woord of alinea.split(" ")) {
      let rest = woord
      if (regel && c.measureText(`${regel} ${rest}`).width <= breedte) {
        regel += ` ${rest}`
        continue
      }
      if (regel) uit.push(regel)
      // een lange link breekt midden in het woord
      while (c.measureText(rest).width > breedte && rest.length > 1) {
        let n = rest.length - 1
        while (n > 1 && c.measureText(rest.slice(0, n)).width > breedte) n--
        uit.push(rest.slice(0, n))
        rest = rest.slice(n)
      }
      regel = rest
    }
    uit.push(regel)
  }
  return uit
}

/** Zo is op de afbeelding te zien dat hier een video ligt. */
function speelteken(c: CanvasRenderingContext2D, x: number, y: number) {
  c.fillStyle = INKT
  c.beginPath()
  c.arc(x, y, 28, 0, Math.PI * 2)
  c.fill()
  c.fillStyle = PAPIER
  c.beginPath()
  c.moveTo(x - 8, y - 12)
  c.lineTo(x + 13, y)
  c.lineTo(x - 8, y + 12)
  c.fill()
}

/** Het hele bord als één JPG, onder de 4 MB zodat het verstuurd kan worden. */
export async function tekenBord(stukken: Stuk[], letter: string, kop: string): Promise<Blob> {
  const rand = 60
  const o = omvang(stukken)
  const b = o.b + rand * 2
  // een notitie kan op het canvas net een regel meer krijgen dan in de browser
  const h = o.h + rand * 2 + NOTITIE.regel
  let schaal = Math.min(3, 3600 / Math.max(b, h))
  await document.fonts.load(`500 18px ${letter}`).catch(() => {})
  await document.fonts.load(`700 84px ${kop}`).catch(() => {})
  for (;;) {
    const doek = document.createElement("canvas")
    doek.width = Math.round(b * schaal)
    doek.height = Math.round(h * schaal)
    const c = doek.getContext("2d")!
    c.fillStyle = PAPIER
    c.fillRect(0, 0, doek.width, doek.height)
    c.scale(schaal, schaal)
    c.translate(rand - o.x, rand - o.y)
    c.strokeStyle = INKT
    c.lineWidth = 3
    const draden = lijnen(stukken)
    for (const { d } of draden) c.stroke(new Path2D(d))
    for (const s of stukken) {
      if (s.soort !== "notitie") {
        const bron = await createImageBitmap(s.beeld)
        c.save()
        c.beginPath()
        c.roundRect(s.x, s.y, s.b, s.h, HOEK)
        c.clip()
        c.drawImage(bron, s.x, s.y, s.b, s.h)
        c.restore()
        if (s.soort === "video") speelteken(c, s.x + s.b / 2, s.y + s.h / 2)
        bron.close()
        continue
      }
      c.textBaseline = "middle"
      if (s.rol === "hart") {
        const g = hartLetter(s.tekst, s.b)
        c.fillStyle = ORANJE
        c.beginPath()
        c.arc(s.x + s.b / 2, s.y + s.b / 2, s.b / 2, 0, Math.PI * 2)
        c.fill()
        c.fillStyle = INKT
        c.font = `700 ${g}px ${kop}`
        c.textAlign = "center"
        const w = regels(c, s.tekst, s.b - 40)
        w.forEach((t, i) => c.fillText(t, s.x + s.b / 2, s.y + s.b / 2 + (i - (w.length - 1) / 2) * g * 1.05))
        c.textAlign = "left"
        continue
      }
      if (s.rol === "groep") {
        const rechts = draden.find((d) => d.id === s.id)?.links
        c.fillStyle = INKT
        c.font = `600 ${s.h * 0.75}px ${letter}`
        c.textAlign = rechts ? "right" : "left"
        c.fillText(s.tekst, rechts ? s.x + s.b : s.x, s.y + s.h / 2)
        c.textAlign = "left"
        continue
      }
      c.font = `500 ${NOTITIE.letter}px ${letter}`
      const r = regels(c, s.tekst, s.b - NOTITIE.rand * 2)
      c.fillStyle = INKT
      c.fillRect(s.x, s.y, s.b, Math.max(s.h, r.length * NOTITIE.regel + NOTITIE.rand * 2))
      c.fillStyle = PAPIER
      c.textBaseline = "middle"
      r.forEach((t, i) => c.fillText(t, s.x + NOTITIE.rand, s.y + NOTITIE.rand + NOTITIE.regel * (i + 0.5)))
    }
    const jpg = await naarJpg(doek, 0.86)
    if (jpg.size < 3_900_000) return jpg
    schaal *= 0.8
  }
}
