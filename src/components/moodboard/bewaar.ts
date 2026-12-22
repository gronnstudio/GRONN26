// Het moodboard blijft in de browser van de bezoeker (IndexedDB, want foto's
// passen niet in localStorage). Naar de server gaat het pas bij Bewaar online
// (online.ts) of bij versturen.
//
// Onder "los" staat het bord zonder link, onder zijn sleutel elk bord met een
// link. Zo overschrijft een geopende link nooit het bord dat hier al stond.

export type Foto = { id: string; soort: "foto"; x: number; y: number; b: number; h: number; naam: string; beeld: Blob }
export type Notitie = { id: string; soort: "notitie"; x: number; y: number; b: number; h: number; tekst: string }
export type Stuk = Foto | Notitie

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
export type Bewaard = { stukken: Stuk[]; link: Link | null; vuil: boolean }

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
