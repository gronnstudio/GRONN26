import type * as Mediabunny from "mediabunny"
import { isVideo, uitsnede, type Beeld, type Bestand, type Gezicht, type Kijk, MAX_KIJK } from "@/lib/beheer/montage"

// Het echte monteren, in de browser zelf (ADR 0018): knippen, tekst in beeld en geluid, met WebCodecs
// via mediabunny. De opnames gaan nergens heen; alleen kleine stilstaande beelden gaan naar Claude.

const FPS = 30
const HZ = 48_000
const CREME = "#F5F0E6"
const ZWART = "#141412"
const ORANJE = "#FF5B04"

type M = typeof Mediabunny
type Doek = CanvasRenderingContext2D
/** Het bestand zelf als het net gekozen is, anders het adres in de opslag. */
export type Bron = (pad: string) => Blob | string
export class NietGelukt extends Error {}

const naam = (pad: string) => pad.split("/").pop()
const leesInput = (m: M, bron: Blob | string) =>
  new m.Input({
    source: bron instanceof Blob ? new m.BlobSource(bron) : new m.UrlSource(new URL(bron, location.href), { getRetryDelay: (keer) => (keer < 3 ? 1 : null) }),
    formats: m.ALL_FORMATS,
  })

async function metVideo<T>(bron: Bron, pad: string, f: (m: M, video: Mediabunny.InputVideoTrack, input: Mediabunny.Input) => Promise<T>): Promise<T> {
  const m = await import("mediabunny")
  const input = leesInput(m, bron(pad))
  try {
    const video = await input.getPrimaryVideoTrack()
    if (!video || !(await video.canDecode())) throw new NietGelukt(`Deze browser kan ${naam(pad)} niet openen. Probeer het op je iPhone.`)
    return await f(m, video, input)
  } finally {
    input.dispose()
  }
}

async function foto(bron: Bron, pad: string) {
  const b = bron(pad)
  const blob = b instanceof Blob ? b : await fetch(b).then((r) => (r.ok ? r.blob() : null))
  const beeld = blob && (await createImageBitmap(blob).catch(() => null))
  if (!beeld) throw new NietGelukt(`${naam(pad)} kan niet worden geopend.`)
  return beeld
}

type Plaat = CanvasImageSource & { width: number; height: number }
/** Vult het vak met het beeld, zonder vervormen. */
function vul(d: Doek, beeld: Plaat, b: number, h: number, g?: Gezicht | null) {
  const u = uitsnede(beeld.width, beeld.height, b, h, g)
  d.drawImage(beeld, u.left, u.top, u.width, u.height, 0, 0, b, h)
}

// Alleen de eerste naam: de reserveletter van Next staat niet op elk apparaat en geeft dan een fout bij het laden.
const letter = (soort: "syne" | "montserrat", maat: number) => `700 ${maat}px ${getComputedStyle(document.querySelector(".crm-nieuw")!).getPropertyValue(`--font-${soort}`).split(",")[0] || soort}, sans-serif`

function regels(d: Doek, tekst: string, breed: number) {
  const uit: string[] = []
  for (const alinea of tekst.split("\n")) {
    let nu = ""
    for (const w of alinea.split(/\s+/).filter(Boolean)) {
      if (nu && d.measureText(`${nu} ${w}`).width > breed) {
        uit.push(nu)
        nu = w
      } else nu = nu ? `${nu} ${w}` : w
    }
    if (nu) uit.push(nu)
  }
  return uit
}

/** Zoekt de grootste letter waarbij de tekst in het vak past. */
function passend(d: Doek, tekst: string, breed: number, hoog: number, groot: number) {
  for (let maat = groot; ; maat -= 4) {
    d.font = letter("syne", maat)
    const r = regels(d, tekst, breed)
    if (maat <= 32 || (r.length * maat * 1.14 <= hoog && r.every((x) => d.measureText(x).width <= breed))) return { r, maat, regel: maat * 1.14 }
  }
}

/** Tekst met de oranje punt van de site erachter: zwart op crème, of wit met een zachte schaduw op een foto. */
function kaart(d: Doek, tekst: string, x: number, y: number, breed: number, hoog: number, groot: number, kleur = ZWART) {
  const { r, maat, regel } = passend(d, tekst.replace(/\.$/, ""), breed, hoog, groot)
  d.textAlign = "left"
  d.textBaseline = "alphabetic"
  d.fillStyle = kleur
  const zet = () => r.forEach((t, i) => d.fillText(t, x, y + maat * 0.8 + i * regel))
  if (kleur !== ZWART) {
    d.shadowColor = "rgba(0,0,0,.6)"
    for (const vaag of [60, 24, 8]) {
      d.shadowBlur = vaag
      zet()
    }
    d.shadowColor = "transparent"
  }
  zet()
  if (r.length && !/[?!…:]$/.test(tekst)) {
    d.fillStyle = ORANJE
    d.fillText(".", x + d.measureText(r[r.length - 1]).width, y + maat * 0.8 + (r.length - 1) * regel)
  }
  return r.length * regel
}

function omrand(d: Doek, tekst: string, x: number, y: number, kleur: string, dik: number) {
  d.lineJoin = "round"
  d.lineWidth = dik
  d.strokeStyle = ZWART
  d.strokeText(tekst, x, y)
  d.fillStyle = kleur
  d.fillText(tekst, x, y)
}

type Woord = { tekst: string; van: number }
/** Verdeelt de woorden over de momenten dat er iets te horen is, naar lengte van het woord. */
function verdeel(tekst: string, geluid: [number, number][]): Woord[] {
  const woorden = tekst.split(/\s+/).filter(Boolean)
  const tel = (w: string) => w.length + 2
  const totaal = woorden.reduce((s, w) => s + tel(w), 0)
  const tijd = geluid.reduce((s, [a, z]) => s + z - a, 0)
  let bij = 0
  return woorden.map((w) => {
    let rest = (bij / totaal) * tijd
    bij += tel(w)
    for (const [a, z] of geluid) {
      if (rest < z - a) return { tekst: w, van: a + rest }
      rest -= z - a
    }
    return { tekst: w, van: geluid.at(-1)![1] }
  })
}

/** Woord voor woord, hooguit drie tegelijk; het nieuwste woord is oranje en springt even naar voren. */
function ondertitel(d: Doek, woorden: Woord[], t: number) {
  const nu = woorden.findLastIndex((w) => w.van <= t)
  if (nu < 0) return
  let begin = 0
  for (let i = 0, lang = 0; i <= nu; i++) {
    lang += woorden[i].tekst.length + 1
    if (i > begin && (i - begin >= 3 || lang > 20)) {
      begin = i
      lang = woorden[i].tekst.length + 1
    }
  }
  const groep = woorden.slice(begin, nu + 1)
  d.textAlign = "center"
  d.textBaseline = "middle"
  groep.forEach((w, i) => {
    const nieuw = i === groep.length - 1
    const woord = w.tekst.toUpperCase()
    d.font = letter("montserrat", 100)
    const pop = nieuw ? 1 + 0.14 * Math.max(0, 1 - (t - w.van) / 0.12) : 1
    d.font = letter("montserrat", Math.min(100, (100 * 800) / d.measureText(woord).width) * pop)
    omrand(d, woord, 480, 1230 + (i - (groep.length - 1) / 2) * 112, nieuw ? ORANJE : "#fff", 20)
  })
}

function opening(d: Doek, tekst: string) {
  // Onder zijn gezicht, op dezelfde plek als de woorden die daarna komen.
  const { r, maat, regel } = passend(d, tekst, 900, 480, 104)
  const y = 1230 - (r.length * regel) / 2
  d.textAlign = "left"
  d.textBaseline = "alphabetic"
  r.forEach((t, i) => omrand(d, t, 80, y + maat * 0.8 + i * regel, "#fff", 16))
}

/** Het geluid van één stuk, omgerekend naar één vorm. */
async function geluidVan(m: M, input: Mediabunny.Input, van: number, duur: number, hz: number, kanalen: number) {
  const doek = new OfflineAudioContext(kanalen, Math.max(1, Math.round(duur * hz)), hz)
  const spoor = await input.getPrimaryAudioTrack()
  if (spoor && (await spoor.canDecode())) {
    // Aan het begin en einde heel kort zachter, anders tikt elke knip.
    const vol = doek.createGain()
    vol.gain.setValueAtTime(0, 0)
    vol.gain.linearRampToValueAtTime(1, 0.02)
    vol.gain.setValueAtTime(1, Math.max(0.02, duur - 0.03))
    vol.gain.linearRampToValueAtTime(0, duur)
    vol.connect(doek.destination)
    for await (const { buffer, timestamp } of new m.AudioBufferSink(spoor).buffers(van, van + duur)) {
      const b = doek.createBufferSource()
      b.buffer = buffer
      b.connect(vol)
      const op = timestamp - van
      if (op >= 0) b.start(op)
      else if (-op < buffer.duration) b.start(0, -op)
    }
  }
  return doek.startRendering()
}

/** De momenten waarop er iets te horen is; bij een ononderbroken geluid (een zaag) het hele stuk. */
function hoorbaar(buffer: AudioBuffer): [number, number][] {
  const data = buffer.getChannelData(0)
  const stap = Math.round(buffer.sampleRate * 0.05)
  const luid: number[] = []
  for (let i = 0; i + stap <= data.length; i += stap) {
    let s = 0
    for (let j = i; j < i + stap; j++) s += data[j] * data[j]
    luid.push(Math.sqrt(s / stap))
  }
  const piek = Math.max(0, ...luid)
  if (piek < 0.004) return []
  const grens = Math.max(piek * 0.1, (luid.toSorted((a, b) => a - b)[Math.floor(luid.length * 0.1)] ?? 0) * 1.6)
  const uit: [number, number][] = []
  luid.forEach((l, i) => {
    if (l < Math.min(grens, piek * 0.5)) return
    const laatste = uit.at(-1)
    if (laatste && i * 0.05 - laatste[1] < 0.35) laatste[1] = (i + 1) * 0.05
    else uit.push([i * 0.05, (i + 1) * 0.05])
  })
  return uit.filter(([a, z]) => z - a > 0.12)
}

/** Een klein stilstaand beeld als JPG in base64, om naar Claude te sturen. */
function jpg(beeld: Plaat, maat = 480) {
  const doek = document.createElement("canvas")
  const s = Math.min(1, maat / Math.max(beeld.width, beeld.height))
  doek.width = Math.round(beeld.width * s)
  doek.height = Math.round(beeld.height * s)
  doek.getContext("2d")!.drawImage(beeld, 0, 0, doek.width, doek.height)
  return doek.toDataURL("image/jpeg", 0.65).split(",")[1]
}

/** Eén beeld uit een opname of foto, om te zien waar het gezicht zit. */
export async function stilbeeld(pad: string, tijd: number, bron: Bron) {
  if (!isVideo(pad)) {
    const beeld = await foto(bron, pad)
    const uit = jpg(beeld, 768)
    beeld.close()
    return uit
  }
  return metVideo(bron, pad, async (m, video) => {
    const f = await new m.CanvasSink(video).getCanvas(Math.max(await video.getFirstTimestamp(), tijd))
    return f && jpg(f.canvas, 768)
  })
}

const wacht = () => new Promise((r) => setTimeout(r))

/** Kleine beelden en stiltes uit de opnames, zodat Claude kan kiezen waar er geknipt wordt. */
export async function bekijk(paden: string[], bron: Bron, voortgang: (deel: number) => void): Promise<{ bestanden: Bestand[]; kijk: Kijk[] }> {
  const bestanden: Bestand[] = []
  const kijk: Kijk[] = []
  const films = paden.filter(isVideo).length
  const perFilm = films ? Math.max(1, Math.min(8, Math.floor((MAX_KIJK - (paden.length - films)) / films))) : 0
  for (const [i, pad] of paden.entries()) {
    const nr = i + 1
    if (isVideo(pad)) {
      await metVideo(bron, pad, async (m, video, input) => {
        const duur = await video.computeDuration()
        const eerste = await video.getFirstTimestamp()
        const tijden = Array.from({ length: perFilm }, (_, k) => Math.max(eerste, (duur * (k + 0.5)) / perFilm))
        const breed = await video.getDisplayWidth()
        const hoog = await video.getDisplayHeight()
        const sink = new m.CanvasSink(video, breed > hoog ? { width: 480 } : { height: 480 })
        for await (const b of sink.canvasesAtTimestamps(tijden)) if (b) kijk.push({ nr, tijd: b.timestamp, jpg: jpg(b.canvas) })
        const geluid = hoorbaar(await geluidVan(m, input, 0, Math.min(duur, 300), 16_000, 1))
        bestanden.push({ nr, soort: "video", pad, duur, geluid })
      })
    } else {
      kijk.push({ nr, tijd: 0, jpg: jpg(await foto(bron, pad)) })
      bestanden.push({ nr, soort: "foto", pad, duur: 0, geluid: [] })
    }
    voortgang(nr / paden.length)
  }
  return { bestanden, kijk }
}

function nieuwDoek(b: number, h: number) {
  const doek = document.createElement("canvas")
  doek.width = b
  doek.height = h
  return { doek, d: doek.getContext("2d", { alpha: false })! }
}
const lettersKlaar = () => Promise.all([document.fonts.load(letter("syne", 40)), document.fonts.load(letter("montserrat", 40))])

/** De reel: 1080 × 1920, 30 beelden per seconde. */
export async function maakVideo(beelden: Beeld[], metGeluid: boolean, bron: Bron, gezichten: (Gezicht | null)[], voortgang: (deel: number) => void): Promise<{ bestand: File; stil: boolean }> {
  const m = await import("mediabunny")
  await lettersKlaar()
  const { doek, d } = nieuwDoek(1080, 1920)
  const codec = await m.getFirstEncodableVideoCodec(["avc", "vp9"], { width: 1080, height: 1920 })
  if (!codec) throw new NietGelukt("Deze browser kan geen video maken. Werk je iPhone bij, of gebruik Chrome op de computer.")
  const audio = metGeluid ? await m.getFirstEncodableAudioCodec(["aac", "opus"], { numberOfChannels: 2, sampleRate: HZ }) : null
  const output = new m.Output({ format: new m.Mp4OutputFormat({ fastStart: "in-memory" }), target: new m.BufferTarget() })
  const beeldspoor = new m.CanvasSource(doek, { codec, bitrate: 10_000_000 })
  output.addVideoTrack(beeldspoor, { frameRate: FPS })
  const geluidspoor = audio ? new m.AudioBufferSource({ codec: audio, bitrate: 160_000 }) : null
  if (geluidspoor) output.addAudioTrack(geluidspoor)

  const tellen = beelden.map((b) => Math.max(1, Math.round((b.tot - b.van) * FPS)))
  const totaal = tellen.reduce((a, b) => a + b, 0)
  let klaar = 0
  const zet = async () => {
    await beeldspoor.add(klaar / FPS, 1 / FPS)
    klaar++
    if (klaar % 10 === 0) {
      voortgang(klaar / totaal)
      await wacht()
    }
  }
  await output.start()
  try {
    for (const [i, b] of beelden.entries()) {
      const n = tellen[i]
      const duur = n / FPS
      if (b.soort === "video") {
        await metVideo(bron, b.pad, async (mb, video, input) => {
          const stuk = await geluidVan(mb, input, b.van, duur, HZ, 2)
          await geluidspoor?.add(stuk)
          const hoor = hoorbaar(stuk)
          // De eerste tekst staat er meteen helemaal; daarna komen de woorden mee met het geluid.
          const woorden = i > 0 && b.tekst ? verdeel(b.tekst, hoor.length ? hoor : [[0, duur * 0.8]]) : []
          const eerste = await video.getFirstTimestamp()
          const tijden = Array.from({ length: n }, (_, k) => Math.max(eerste, b.van + k / FPS))
          const u = uitsnede(await video.getDisplayWidth(), await video.getDisplayHeight(), 1080, 1920, gezichten[i])
          // mediabunny wil hele pixels.
          const crop = { left: Math.round(u.left), top: Math.round(u.top), width: Math.round(u.width), height: Math.round(u.height) }
          let k = 0
          for await (const f of new mb.CanvasSink(video, { crop, width: 1080, height: 1920, fit: "fill", poolSize: 3 }).canvasesAtTimestamps(tijden)) {
            if (f) d.drawImage(f.canvas, 0, 0)
            if (i === 0 && b.tekst) opening(d, b.tekst)
            else ondertitel(d, woorden, k / FPS)
            await zet()
            k++
          }
        })
        continue
      }
      await geluidspoor?.add(new AudioBuffer({ numberOfChannels: 2, length: Math.round(duur * HZ), sampleRate: HZ }))
      const beeld = b.soort === "foto" ? await foto(bron, b.pad) : null
      const woorden = beeld && i > 0 && b.tekst ? verdeel(b.tekst, [[0, duur * 0.7]]) : []
      for (let k = 0; k < n; k++) {
        if (beeld) {
          vul(d, beeld, 1080, 1920, gezichten[i])
          if (i === 0 && b.tekst) opening(d, b.tekst)
          else ondertitel(d, woorden, k / FPS)
        } else tekstbeeld(d, b.tekst, 1080, 1920)
        await zet()
      }
      beeld?.close()
    }
    await output.finalize()
  } catch (fout) {
    await output.cancel().catch(() => {})
    throw fout
  }
  return { bestand: new File([output.target.buffer!], "gronn-reel.mp4", { type: "video/mp4" }), stil: metGeluid && !audio }
}

function tekstbeeld(d: Doek, tekst: string, b: number, h: number) {
  d.fillStyle = CREME
  d.fillRect(0, 0, b, h)
  const { r, regel } = passend(d, tekst, b - 180, h * 0.6, 112)
  kaart(d, tekst, 90, (h - r.length * regel) / 2, b - 180, h * 0.6, 112)
}

/** Carrousel of foto: 1080 × 1350, de foto over het hele beeld en de tekst erop, onder zijn gezicht (eigenaar, 30 dec 2026). */
export async function maakBeelden(beelden: Beeld[], bron: Bron, gezichten: (Gezicht | null)[], voortgang: (deel: number) => void): Promise<File[]> {
  await lettersKlaar()
  const uit: File[] = []
  for (const [i, b] of beelden.entries()) {
    const { doek, d } = nieuwDoek(1080, 1350)
    if (b.soort === "tekst") tekstbeeld(d, b.tekst, 1080, 1350)
    else {
      if (b.soort === "foto") {
        const beeld = await foto(bron, b.pad)
        vul(d, beeld, 1080, 1350, gezichten[i])
        beeld.close()
      } else
        await metVideo(bron, b.pad, async (m, video) => {
          const f = await new m.CanvasSink(video).getCanvas(Math.max(await video.getFirstTimestamp(), b.van))
          if (f) vul(d, f.canvas, 1080, 1350, gezichten[i])
        })
      if (b.tekst) {
        const { r, regel } = passend(d, b.tekst, 940, 430, 88)
        kaart(d, b.tekst, 70, 1270 - r.length * regel, 940, 430, 88, "#fff")
      }
    }
    const blob = await new Promise<Blob | null>((k) => doek.toBlob(k, "image/jpeg", 0.92))
    if (!blob) throw new NietGelukt("Het beeld kon niet worden gemaakt.")
    uit.push(new File([blob], `gronn-${i + 1}.jpg`, { type: "image/jpeg" }))
    voortgang((i + 1) / beelden.length)
  }
  return uit
}
