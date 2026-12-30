// Het moodboard blijft in de browser van de bezoeker (IndexedDB, want foto's
// passen niet in localStorage). Naar de server gaat het pas bij Bewaar online
// (online.ts) of bij versturen.
//
// Onder "los" staat het bord zonder link, onder zijn sleutel elk bord met een
// link. Zo overschrijft een geopende link nooit het bord dat hier al stond.

import type { Antwoorden } from "@/lib/data/moodboard-vragen"

export type Foto = { id: string; soort: "foto"; x: number; y: number; b: number; h: number; naam: string; beeld: Blob; groep?: string }
/** `beeld` is het stilstaande beeld. De film zelf staat apart, want het bord wordt bij elke verschuiving opnieuw bewaard. */
export type Video = { id: string; soort: "video"; x: number; y: number; b: number; h: number; naam: string; beeld: Blob; delen: number; groep?: string }
/** `rol`: het kernwoord in het midden, of de naam van een groep eromheen. Een foto wijst met `groep` naar het id van die naam. */
export type Notitie = { id: string; soort: "notitie"; x: number; y: number; b: number; h: number; tekst: string; rol?: "hart" | "groep" }
export type Stuk = Foto | Video | Notitie

const NAAM = "gronn-moodboard"

function open(): Promise<IDBDatabase> {
  return new Promise((klaar, mis) => {
    const v = indexedDB.open(NAAM, 1)
    v.onupgradeneeded = () => v.result.createObjectStore("bord")
    v.onsuccess = () => klaar(v.result)
    v.onerror = () => mis(v.error)
  })
}

export type Link = { sleutel: string; versie: number }
/** `vuil`: hier gewijzigd, maar nog niet online bewaard. */
export type Bewaard = { stukken: Stuk[]; antwoorden?: Antwoorden; link: Link | null; vuil: boolean }

async function metWinkel<T>(soort: IDBTransactionMode, f: (w: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> {
  const db = await open()
  try {
    return await new Promise((klaar, mis) => {
      const t = db.transaction("bord", soort)
      const v = f(t.objectStore("bord"))
      t.oncomplete = () => klaar(v ? v.result : undefined)
      t.onerror = () => mis(t.error)
      t.onabort = () => mis(t.error)
    })
  } finally {
    db.close()
  }
}

export const leesBord = (sleutel: string) => metWinkel<Bewaard | undefined>("readonly", (w) => w.get(sleutel))
export const leesLaatste = () => metWinkel<string | undefined>("readonly", (w) => w.get("laatste"))

export async function schrijfBord(bord: Bewaard): Promise<void> {
  await metWinkel("readwrite", (w) => {
    w.put(bord, bord.link?.sleutel ?? "los")
    if (bord.link) w.put(bord.link.sleutel, "laatste")
  })
}

/** Het losse bord kreeg een link: het staat voortaan onder zijn sleutel. */
export async function wordtOnline(bord: Bewaard): Promise<void> {
  await schrijfBord(bord)
  await metWinkel("readwrite", (w) => {
    w.delete("los")
  })
}

const films = new Map<string, Blob>() // ook als de browser niets mag bewaren, zolang de pagina open is

export async function bewaarFilm(id: string, film: Blob) {
  films.set(id, film)
  await metWinkel("readwrite", (w) => {
    w.put(film, `film:${id}`)
  }).catch(() => {})
}

export async function leesFilm(id: string): Promise<Blob | null> {
  const film = films.get(id) ?? (await metWinkel<Blob | undefined>("readonly", (w) => w.get(`film:${id}`)).catch(() => undefined)) ?? null
  if (film) films.set(id, film)
  return film
}

/** Films die op geen enkel bord in deze browser meer staan. */
export async function ruimFilmsOp() {
  const sleutels = ((await metWinkel<IDBValidKey[]>("readonly", (w) => w.getAllKeys())) ?? []).map(String)
  const nodig = new Set<string>()
  for (const k of sleutels) {
    if (k === "laatste" || k.startsWith("film:")) continue
    for (const s of (await leesBord(k))?.stukken ?? []) nodig.add(`film:${s.id}`)
  }
  const weg = sleutels.filter((k) => k.startsWith("film:") && !nodig.has(k) && !films.has(k.slice(5)))
  if (weg.length) await metWinkel("readwrite", (w) => weg.forEach((k) => w.delete(k)))
}
