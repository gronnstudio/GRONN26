import { leesJson, lijstBestanden } from "@/lib/crm/opslag"
import type { Antwoorden } from "@/lib/data/moodboard-vragen"

// Moodboards die een klant online bewaarde (/moodboard), privé in Blob onder
// moodborden/<sleutel>/bord.json. De route in api/moodboard/bord schrijft ze.

export const DAGEN = 90 // na de laatste keer bewaren (privacyverklaring)
export const verlopen = (datum: string | Date) => Date.now() - new Date(datum).getTime() > DAGEN * 86_400_000

export type Stuk = { id: string; soort: "foto" | "video" | "notitie"; x: number; y: number; b: number; h: number; naam?: string; tekst?: string; delen?: number; groep?: string; rol?: "hart" | "groep" }
export type Bord = {
  versie: number
  bewaard: string
  stukken: Stuk[]
  antwoorden?: Antwoorden
  /** De klant las bij het bewaren dat Nick meekijkt. Oudere borden hebben dit niet en blijven buiten het dashboard. */
  gedeeld?: boolean
}

const MAX = 30

/** De laatst bewaarde borden voor het dashboard, nieuwste eerst. */
export async function bewaardeBorden() {
  const paden = (await lijstBestanden("moodborden/")).filter((b) => b.pad.endsWith("/bord.json")).sort((a, b) => b.datum.getTime() - a.datum.getTime())
  const borden = await Promise.all(paden.slice(0, 100).map(async ({ pad }) => ({ sleutel: pad.split("/")[1], bord: await leesJson<Bord | null>(pad, () => null).catch(() => null) })))
  return borden
    .flatMap(({ sleutel, bord }) => {
      if (!bord?.gedeeld || verlopen(bord.bewaard)) return []
      const antwoorden = Object.values(bord.antwoorden ?? {}).filter((a) => a.trim())
      if (!bord.stukken.length && !antwoorden.length) return []
      const aantal = (soort: Stuk["soort"]) => bord.stukken.filter((s) => s.soort === soort && !s.rol).length
      return [{
        sleutel,
        bewaard: bord.bewaard,
        fotos: aantal("foto"),
        videos: aantal("video"),
        notities: aantal("notitie"),
        antwoorden: antwoorden.length,
        // waaraan Nick het bord herkent
        herken: (bord.antwoorden?.adres?.trim() || bord.stukken.find((s) => s.tekst?.trim() && s.rol !== "groep")?.tekst || "").slice(0, 120),
      }]
    })
    .slice(0, MAX)
}
