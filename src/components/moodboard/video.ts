import type { Conversion } from "mediabunny"
import { verklein } from "./beeld"

// Een video op het moodboard (ADR 0017). De browser maakt er zelf een mp4 van,
// hooguit 1280px en drie minuten, met H.264: dat speelt op elke telefoon en
// computer. De plaatsbepaling die een telefoon in een video zet, gaat niet mee.
// mediabunny wordt pas geladen als iemand een video kiest.

export const MAX_MINUTEN = 3
export const MAX_VIDEOS = 5
const MAX_BYTES = 60_000_000
/** Vercel neemt hooguit 4,5 MB per verzoek aan, dus een video gaat in delen naar de server. */
export const DEEL = 4_000_000

const EXTENSIE = /\.(mp4|m4v|mov|webm|mkv|3gp|3g2|ts|mts|m2ts|avi|wmv|mpe?g|ogv)$/i
export const isVideo = (f: File) => f.type.startsWith("video/") || EXTENSIE.test(f.name)

export type VideoFout = "formaat" | "groot"
export class NietGelukt extends Error {
  constructor(readonly reden: VideoFout) {
    super(reden)
  }
}

export async function maakVideo(bestand: File, voortgang: (deel: number) => void): Promise<{ film: Blob; beeld: Blob; b: number; h: number; ingekort: boolean }> {
  const m = await import("mediabunny")
  const input = new m.Input({ source: new m.BlobSource(bestand), formats: m.ALL_FORMATS })
  try {
    if (!(await input.canRead())) throw new NietGelukt("formaat") // avi en wmv
    const beeldspoor = await input.getPrimaryVideoTrack()
    if (!beeldspoor) throw new NietGelukt("formaat")
    const duur = await input.computeDuration()
    const einde = MAX_MINUTEN * 60
    const breed = await beeldspoor.getDisplayWidth()
    const hoog = await beeldspoor.getDisplayHeight()
    const codec = await beeldspoor.getCodec()
    const zwaar = Math.max(breed, hoog) > 1280 || (bestand.size * 8) / Math.max(1, duur) > 4_000_000

    // Een kleine H.264-video (WhatsApp) wordt niet opnieuw gecodeerd, alleen netjes ingepakt.
    const doel = await m.getFirstEncodableVideoCodec(["avc", "vp9"], { width: 1280, height: 720 })
    const omzetten = (codec !== "avc" || zwaar) && doel !== null && (await beeldspoor.canDecode())
    // Zonder omzetten moet het formaat zelf al in een mp4 passen.
    if (!omzetten && codec !== "avc" && codec !== "hevc" && codec !== "vp9" && codec !== "av1") throw new NietGelukt("formaat")

    const geluid = await m.getFirstEncodableAudioCodec(["aac", "opus"])
    const output = new m.Output({ format: new m.Mp4OutputFormat({ fastStart: "in-memory" }), target: new m.BufferTarget() })
    const werk: Conversion = await m.Conversion.init({
      input,
      output,
      tracks: "primary",
      tags: {},
      showWarnings: false,
      trim: duur > einde ? { end: einde } : undefined,
      video: omzetten ? { codec: doel, bitrate: 2_500_000, forceTranscode: true, ...(Math.max(breed, hoog) > 1280 ? (breed >= hoog ? { width: 1280 } : { height: 1280 }) : {}) } : {},
      audio: async (spoor) => ({ codec: (await spoor.getCodec()) === "aac" ? "aac" : (geluid ?? undefined) }),
    })
    // Zonder leesbaar geluid mag, zonder beeld niet.
    if (!werk.isValid || !werk.utilizedTracks.some((s) => s.isVideoTrack())) throw new NietGelukt("formaat")
    werk.onProgress = voortgang
    await werk.execute()
    const film = new Blob([output.target.buffer!], { type: "video/mp4" })
    if (film.size > MAX_BYTES) throw new NietGelukt("groot")
    return { film, ...(await stilstaand(film)), ingekort: duur > einde }
  } finally {
    input.dispose()
  }
}

/** Het eerste beeld als JPG: dat staat op het bord en in de afbeelding die verstuurd wordt. */
async function stilstaand(film: Blob) {
  const m = await import("mediabunny")
  const input = new m.Input({ source: new m.BlobSource(film), formats: m.ALL_FORMATS })
  try {
    const spoor = await input.getPrimaryVideoTrack()
    if (spoor && (await spoor.canDecode())) {
      const begin = await spoor.getFirstTimestamp()
      const duur = await spoor.computeDuration()
      // net na het begin: het allereerste beeld is vaak zwart of bewogen
      const beeld = await new m.CanvasSink(spoor).getCanvas(Math.max(begin, Math.min(0.5, duur / 2)))
      if (beeld) return await vanCanvas(beeld.canvas)
    }
  } finally {
    input.dispose()
  }
  // Zonder WebCodecs (Firefox op Android) doet het gewone videovak het.
  const video = document.createElement("video")
  const url = URL.createObjectURL(film)
  try {
    video.muted = true
    video.playsInline = true
    video.preload = "auto"
    await new Promise<void>((klaar, mis) => {
      const nee = () => mis(new NietGelukt("formaat"))
      const klok = setTimeout(nee, 15_000)
      video.onseeked = () => {
        clearTimeout(klok)
        klaar()
      }
      video.onerror = nee
      video.onloadedmetadata = () => (video.currentTime = Math.min(0.5, video.duration / 2))
      video.src = url
    })
    const doek = document.createElement("canvas")
    doek.width = video.videoWidth
    doek.height = video.videoHeight
    doek.getContext("2d")!.drawImage(video, 0, 0)
    return await vanCanvas(doek)
  } finally {
    video.removeAttribute("src")
    URL.revokeObjectURL(url)
  }
}

async function vanCanvas(doek: HTMLCanvasElement | OffscreenCanvas) {
  const blob = doek instanceof HTMLCanvasElement ? await new Promise<Blob | null>((k) => doek.toBlob(k)) : await doek.convertToBlob()
  if (!blob) throw new NietGelukt("formaat")
  return verklein(blob)
}
