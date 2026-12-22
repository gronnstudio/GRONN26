// Het natuurgeluid bij de 3D (Nick, 22 dec 2026: "geluid op website die we aan en uit kunnen
// zetten"). Vier opnames die in elkaar overlopen met de scène: vogels, een kleine waterval,
// dezelfde soort waterval onder water, en krekels in de avond. Niets wordt geladen of
// afgespeeld voordat de bezoeker op de knop drukt (geluid.tsx).
// Opnames: BigSoundBank (Joseph Sardin), CC0. Nummers 2749, 0996, 3430 en 0110.

/** hoe hard elk geluid staat: vogels, water, onder water, avond */
export type Mix = [number, number, number, number]
/** naam van het bestand en de lengte van de lus in seconden; elk bestand is 0,7 s langer, zodat de naad niet te horen is */
const OPNAMES: [string, number][] = [["vogels", 24], ["water", 22], ["onder", 24], ["avond", 24]]
const GEWOON: Mix = [0.4, 0, 0, 0]

let ctx: AudioContext | undefined
let hoofd: GainNode | undefined
let kranen: GainNode[] = []
let mix: Mix = GEWOON
let gezet: Mix = GEWOON

export const meng = (a: Mix, b: Mix, m: number) => a.map((x, i) => x + (b[i] - x) * m) as Mix

/** zonder mix: het gewone geluid voor een pagina zonder 3D */
export function zetKlank(nieuw: Mix = GEWOON) {
  mix = nieuw
  if (!ctx || !mix.some((x, i) => Math.abs(x - gezet[i]) > 0.01)) return
  gezet = mix
  kranen.forEach((k, i) => k.gain.setTargetAtTime(mix[i], ctx!.currentTime, 0.35))
}

export async function geluidAan() {
  if (!ctx) {
    const c = new AudioContext()
    ctx = c
    hoofd = c.createGain()
    hoofd.gain.value = 0
    hoofd.connect(c.destination)
    gezet = mix
    kranen = OPNAMES.map((_, i) => {
      const k = c.createGain()
      k.gain.value = mix[i]
      k.connect(hoofd!)
      return k
    })
    OPNAMES.forEach(async ([naam, lus], i) => {
      try {
        const buffer = await c.decodeAudioData(await (await fetch(`/geluid/${naam}.mp3`)).arrayBuffer())
        const bron = c.createBufferSource()
        bron.buffer = buffer
        bron.loop = true
        bron.loopStart = 0.2
        bron.loopEnd = 0.2 + lus
        bron.connect(kranen[i])
        bron.start(0, 0.2)
      } catch {} // zonder dit geluid klinkt de rest gewoon door
    })
  }
  await ctx.resume()
  hoofd!.gain.cancelScheduledValues(ctx.currentTime)
  hoofd!.gain.setTargetAtTime(0.6, ctx.currentTime, 0.6)
}

export function geluidUit() {
  if (!ctx || !hoofd) return
  hoofd.gain.cancelScheduledValues(ctx.currentTime)
  hoofd.gain.setTargetAtTime(0, ctx.currentTime, 0.15)
}

/** een ander tabblad voor: stil, en terug als de bezoeker terug is */
export function pauze(weg: boolean) {
  void (weg ? ctx?.suspend() : ctx?.resume())
}
