import { gehoor } from "@/lib/crm/greun"

// Luisteren en praten in de browser, zonder scherm eromheen. Opnemen gaat met MediaRecorder en stopt
// vanzelf als Nick even stil is; dat werkt ook op de iPhone. Staat spraak op de server uit, dan
// gebruiken we de herkenning en de stem van het apparaat zelf.

type Uitslag = { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>; resultIndex: number }
type Herkenning = {
  lang: string
  continuous: boolean
  interimResults: boolean
  onresult: (e: Uitslag) => void
  onend: () => void
  onerror: (e: { error: string }) => void
  start: () => void
  stop: () => void
  abort: () => void
}
const herkenner = () => {
  const w = window as unknown as { SpeechRecognition?: new () => Herkenning; webkitSpeechRecognition?: new () => Herkenning }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition
}
export const kanMeeluisteren = () => typeof window !== "undefined" && Boolean(herkenner())

let geluid: AudioContext | undefined
/** Aanroepen in een tik of klik: anders blijft het geluid op de iPhone stil. */
export function wekGeluid() {
  geluid ??= new AudioContext()
  if (geluid.state !== "running") void geluid.resume()
}

const STIL_NA = 1400
const NIETS_NA = 8000
const LANGST = 90_000

/** Op de iPhone: praten klinkt ook als het schuifje op stil staat, en opnemen mag er weer tussendoor. */
function zetIphone(type: "playback" | "play-and-record") {
  const sessie = (navigator as unknown as { audioSession?: { type: string } }).audioSession
  if (sessie) sessie.type = type
}

export class GeenMicrofoon extends Error {}

/** Neemt op tot Nick stil is, `klaar` afgaat of het te lang duurt. Geeft niets terug als hij niets zei. */
export async function neemOp(stop: AbortSignal, klaar: AbortSignal): Promise<Blob | undefined> {
  zetIphone("play-and-record")
  const stroom = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }).catch(() => {
    throw new GeenMicrofoon()
  })
  try {
    if (stop.aborted) return
    const type = ["audio/webm;codecs=opus", "audio/mp4"].find((t) => MediaRecorder.isTypeSupported(t))
    const recorder = new MediaRecorder(stroom, { mimeType: type, audioBitsPerSecond: 48_000 })
    const delen: Blob[] = []
    recorder.ondataavailable = (e) => delen.push(e.data)
    const af = new Promise<void>((r) => { recorder.onstop = () => r() })
    const meter = geluid!.createAnalyser()
    const bron = geluid!.createMediaStreamSource(stroom)
    bron.connect(meter)
    const golf = new Float32Array(meter.fftSize)
    recorder.start()
    const begin = performance.now()
    let laatst = 0
    const hoort = gehoor()
    await new Promise<void>((uit) => {
      const klok = setInterval(() => {
        const nu = performance.now()
        meter.getFloatTimeDomainData(golf)
        if (hoort(Math.sqrt(golf.reduce((t, x) => t + x * x, 0) / golf.length))) laatst = nu
        const genoeg = laatst ? nu - laatst > STIL_NA : nu - begin > NIETS_NA
        if (!genoeg && nu - begin < LANGST && !stop.aborted && !klaar.aborted) return
        clearInterval(klok)
        uit()
      }, 60)
    })
    bron.disconnect()
    recorder.stop()
    await af
    if (stop.aborted || (!laatst && !klaar.aborted)) return
    return new Blob(delen, { type: recorder.mimeType })
  } finally {
    stroom.getTracks().forEach((t) => t.stop())
  }
}

/** Eén zin met de herkenning van de browser zelf. */
export function verstaMetBrowser(stop: AbortSignal, klaar: AbortSignal): Promise<string> {
  const Klasse = herkenner()
  if (!Klasse) return Promise.reject(new Error("Spraak werkt in deze browser nog niet. Typ je vraag maar."))
  return new Promise((goed, mis) => {
    const h = new Klasse()
    h.lang = "nl-NL"
    h.continuous = false
    h.interimResults = false
    let gehoord = ""
    h.onresult = (e) => { gehoord = Array.from(e.results).map((r) => r[0].transcript).join(" ") }
    h.onerror = (e) => { if (e.error === "not-allowed") mis(new GeenMicrofoon()) }
    h.onend = () => goed(stop.aborted ? "" : gehoord.trim())
    stop.addEventListener("abort", () => h.abort())
    klaar.addEventListener("abort", () => h.stop())
    h.start()
  })
}

/** Blijft meeluisteren en geeft elke zin door, tot `stop`. */
export function luisterMee(stop: AbortSignal, zin: (tekst: string) => void, geweigerd: () => void) {
  const Klasse = herkenner()
  if (!Klasse) return geweigerd()
  const h = new Klasse()
  h.lang = "nl-NL"
  h.continuous = true
  h.interimResults = false
  h.onresult = (e) => {
    for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) zin(e.results[i][0].transcript.trim())
  }
  let dicht = false
  h.onerror = (e) => {
    if (e.error !== "not-allowed" && e.error !== "service-not-allowed") return
    dicht = true
    geweigerd()
  }
  // De browser stopt er na een tijdje stilte zelf mee; dan begint hij opnieuw.
  h.onend = () => { if (!dicht) setTimeout(() => { if (!stop.aborted) h.start() }, 300) }
  stop.addEventListener("abort", () => h.abort())
  h.start()
}

/** Speelt een geluidsbestand af tot het klaar is of `stop` afgaat. */
export async function speel(mp3: ArrayBuffer, stop: AbortSignal) {
  zetIphone("playback")
  if (geluid!.state !== "running") await geluid!.resume()
  const klank = await geluid!.decodeAudioData(mp3)
  if (stop.aborted) return
  const bron = geluid!.createBufferSource()
  bron.buffer = klank
  bron.connect(geluid!.destination)
  await new Promise<void>((af) => {
    bron.onended = () => af()
    stop.addEventListener("abort", () => bron.stop())
    bron.start()
  })
}

/** Chrome kent zijn stemmen pas na een moment; zonder wachten praat hij met de eerste de beste. */
const stemmen = () =>
  new Promise<SpeechSynthesisVoice[]>((goed) => {
    const nu = speechSynthesis.getVoices()
    if (nu.length) return goed(nu)
    const klaar = () => goed(speechSynthesis.getVoices())
    speechSynthesis.addEventListener("voiceschanged", klaar, { once: true })
    setTimeout(klaar, 1000)
  })

/** Leest voor met de beste Nederlandse stem van het apparaat. */
export async function leesVoor(tekst: string, stop: AbortSignal) {
  if (!("speechSynthesis" in window)) return
  const punten = (v: SpeechSynthesisVoice) => (/natural|online|neural|premium|enhanced|verbeterd/i.test(v.name) ? 4 : 0) + (/google/i.test(v.name) ? 2 : 0) + (v.lang === "nl-NL" ? 1 : 0)
  const u = new SpeechSynthesisUtterance(tekst)
  u.lang = "nl-NL"
  u.voice = (await stemmen()).filter((v) => v.lang.toLowerCase().startsWith("nl")).sort((a, b) => punten(b) - punten(a))[0] ?? null
  if (stop.aborted) return
  await new Promise<void>((af) => {
    u.onend = u.onerror = () => af()
    stop.addEventListener("abort", () => { speechSynthesis.cancel(); af() })
    speechSynthesis.cancel()
    speechSynthesis.speak(u)
  })
}
