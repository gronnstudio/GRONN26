import { bewaarFilm, leesFilm, type Link, type Stuk, type Video } from "./bewaar"
import type { Antwoorden } from "@/lib/data/moodboard-vragen"
import { DEEL } from "./video"

// Praat met /api/moodboard/bord. De sleutel gaat in een kop mee, nooit in het adres.

const ADRES = "/api/moodboard/bord"
const kop = (sleutel: string) => ({ "x-moodboard": sleutel })

/** De sleutel achter # in het adres, of null. */
export function sleutelUitAdres() {
  const h = location.hash.slice(1)
  return /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(h) ? h : null
}
export const adresVan = (sleutel: string) => `${location.origin}/moodboard#${sleutel}`

/** Het bord achter een link, of "weg" als het niet (meer) bestaat. Foto's die hier al staan worden niet opnieuw opgehaald. */
export async function haalOp(sleutel: string, hier: Stuk[]): Promise<{ stukken: Stuk[]; antwoorden: Antwoorden; link: Link } | "weg"> {
  const r = await fetch(ADRES, { headers: kop(sleutel), cache: "no-store" })
  if (r.status === 404) return "weg"
  if (!r.ok) throw new Error(String(r.status))
  const { versie, stukken, antwoorden = {} } = (await r.json()) as { versie: number; stukken: Stuk[]; antwoorden?: Antwoorden }
  const compleet = await Promise.all(
    stukken.map(async (s): Promise<Stuk> => {
      if (s.soort === "notitie") return s
      const al = hier.find((x) => x.id === s.id)
      if (al && al.soort !== "notitie") return { ...s, beeld: al.beeld }
      const f = await fetch(`${ADRES}?foto=${s.id}`, { headers: kop(sleutel) })
      if (!f.ok) throw new Error(String(f.status))
      return { ...s, beeld: await f.blob() }
    }),
  )
  return { stukken: compleet, antwoorden, link: { sleutel, versie } }
}

/** Bewaart het bord. `gedeeld`: op de pagina staat dat Nick een online bord ook ziet. Zonder link maakt dit er een. `botst` geeft de versie die een ander intussen bewaarde. */
export async function zetOnline(stukken: Stuk[], antwoorden: Antwoorden, link: Link | null): Promise<{ link: Link } | { botst: number }> {
  const plat = stukken.map((s) => (s.soort === "notitie" ? s : { ...s, beeld: undefined }))
  let nu = link
  for (let ronde = 0; ronde < 4; ronde++) {
    if (!nu) {
      const r = await fetch(ADRES, { method: "POST" })
      if (!r.ok) throw new Error(String(r.status))
      nu = (await r.json()) as Link
    }
    const { sleutel, versie } = nu
    const r = await fetch(ADRES, { method: "PUT", headers: { ...kop(sleutel), "Content-Type": "application/json" }, body: JSON.stringify({ versie, stukken: plat, antwoorden, gedeeld: true }) })
    if (r.ok) return { link: { sleutel, versie: ((await r.json()) as { versie: number }).versie } }
    if (r.status === 404) {
      nu = null // verlopen: het bord krijgt een nieuwe link
      continue
    }
    if (r.status === 409) return { botst: ((await r.json()) as { versie: number }).versie }
    if (r.status !== 422) throw new Error(String(r.status))
    const { ontbreekt } = (await r.json()) as { ontbreekt: string[] }
    // vier tegelijk, zodat een telefoon op 4G het bijhoudt
    const rij = [...ontbreekt]
    await Promise.all(
      Array.from({ length: 4 }, async () => {
        for (let id = rij.shift(); id; id = rij.shift()) {
          // een foto heet naar zijn id, een deel van een film naar id-nummer
          const [stuk, deel] = [stukken.find((s) => s.id === id!.slice(0, 36)), id.slice(37)]
          if (!stuk || stuk.soort === "notitie") continue
          const film = deel ? await leesFilm(stuk.id) : null
          if (deel && !film) throw new Error("film niet in deze browser")
          const inhoud = film ? film.slice(Number(deel) * DEEL, (Number(deel) + 1) * DEEL) : stuk.beeld
          const f = await fetch(`${ADRES}?foto=${id}`, { method: "PUT", headers: { ...kop(sleutel), "Content-Type": film ? "application/octet-stream" : "image/jpeg" }, body: inhoud })
          if (!f.ok) throw new Error(String(f.status))
        }
      }),
    )
  }
  throw new Error("niet gelukt")
}

/** De film bij een video: uit deze browser, anders van de server. */
export async function haalFilm(video: Video, sleutel: string | undefined): Promise<Blob> {
  const hier = await leesFilm(video.id)
  if (hier) return hier
  if (!sleutel) throw new Error("weg")
  const delen = await Promise.all(
    Array.from({ length: video.delen }, async (_, n) => {
      const r = await fetch(`${ADRES}?foto=${video.id}-${n}`, { headers: kop(sleutel) })
      if (!r.ok) throw new Error(String(r.status))
      return r.blob()
    }),
  )
  const film = new Blob(delen, { type: "video/mp4" })
  void bewaarFilm(video.id, film)
  return film
}
