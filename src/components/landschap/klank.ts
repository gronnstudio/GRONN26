// Het natuurgeluid bij de 3D (Nick, 22 dec 2026: "geluid op website die we aan en uit kunnen
// zetten"). Opnames die in elkaar overlopen met de scène: vogels, een kleine waterval,
// dezelfde soort waterval onder water, en krekels in de avond. Niets wordt geladen of
// afgespeeld voordat de bezoeker op de knop drukt (geluid.tsx).
// Opnames: BigSoundBank (Joseph Sardin), CC0. Nummers 2749, 0996, 3430, 0110 en 0221.

/** hoe hard elk geluid staat: vogels, water, onder water, avond, en eventueel een potlood op papier */
export type Mix = [number, number, number, number, number?]
/** naam van het bestand en de lengte van de lus in seconden; elk bestand is 0,7 s langer, zodat de naad niet te horen is */
const OPNAMES: [string, number][] = [["vogels", 24], ["water", 22], ["onder", 24], ["avond", 24], ["potlood", 24]]
const GEWOON: Mix = [0.4, 0, 0, 0]

let ctx: AudioContext | undefined
let hoofd: GainNode | undefined
let kranen: GainNode[] = []
let mix: Mix = GEWOON
let gezet: Mix = GEWOON

export const meng = (a: Mix, b: Mix, m: number) => [0, 1, 2, 3, 4].map((i) => { const x = a[i] ?? 0; return x + ((b[i] ?? 0) - x) * m }) as Mix

/** zonder mix: het gewone geluid voor een pagina zonder 3D */
export function zetKlank(nieuw: Mix = GEWOON) {
  mix = nieuw
  if (!ctx || !kranen.some((_, i) => Math.abs((mix[i] ?? 0) - (gezet[i] ?? 0)) > 0.01)) return
  gezet = mix
  laad()
  kranen.forEach((k, i) => k.gain.setTargetAtTime(mix[i] ?? 0, ctx!.currentTime, 0.35))
}

const geladen = new Set<number>()
/** de vier gewone opnames altijd, het potlood pas als een pagina het laat horen */
function laad() {
  const c = ctx!
  OPNAMES.forEach(async ([naam, lus], i) => {
    if (geladen.has(i) || (i > 3 && !mix[i])) return
    geladen.add(i)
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
      k.gain.value = mix[i] ?? 0
      k.connect(hoofd!)
      return k
    })
    laad()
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
