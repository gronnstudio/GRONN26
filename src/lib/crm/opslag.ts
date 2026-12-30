import "server-only"
import { BlobNotFoundError, BlobPreconditionFailedError, del, get, head, list, put } from "@vercel/blob"

// Eén plek waar het CRM leest en schrijft (ADR 0001, eigenaar 29 okt 2026:
// "Blob nu, Postgres later"). Elk onderdeel is één JSON-document in de privé
// Blob-store. Wie later naar Postgres gaat, vervangt alleen dit bestand.
//
// - Met BLOB_READ_WRITE_TOKEN: Vercel Blob, schrijven met ifMatch op de ETag,
//   zodat twee gelijktijdige wijzigingen elkaar niet stil overschrijven.
// - Met CRM_LOKAAL=1 (tests en lokaal werken): een map op schijf.
// - Zonder beide: lezen geeft de startwaarde, schrijven faalt met een duidelijke fout.

const LOKAAL = () => process.env.CRM_LOKAAL === "1" && process.env.VERCEL !== "1"
export const opslagAan = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN) || LOKAAL()

async function lokaalPad(pad: string) {
  const { join } = await import("node:path")
  return join(process.cwd(), ".crm-data", pad.replace(/[^a-z0-9/._-]/gi, "_"))
}

type Gelezen<T> = { data: T; etag?: string; bestaat: boolean }

async function lees<T>(pad: string, start: () => T): Promise<Gelezen<T>> {
  if (LOKAAL()) {
    const { readFile } = await import("node:fs/promises")
    try {
      return { data: JSON.parse(await readFile(await lokaalPad(pad), "utf8")) as T, bestaat: true }
    } catch {
      return { data: start(), bestaat: false }
    }
  }
  if (!process.env.BLOB_READ_WRITE_TOKEN) return { data: start(), bestaat: false }
  // De ETag voor ifMatch komt uit head(), de API-metadata. De ETag die get()
  // teruggeeft komt van de download en past niet op put({ ifMatch }): elke
  // wijziging faalde daarop (29 okt 2026). Head eerst: schrijft iemand daarna
  // nog, dan faalt put en leest wijzigJson opnieuw.
  const meta = await head(pad).catch((fout) => {
    if (fout instanceof BlobNotFoundError) return null
    throw fout
  })
  if (!meta) return { data: start(), bestaat: false }
  const r = await get(pad, { access: "private", useCache: false })
  if (!r?.stream) return { data: start(), bestaat: false }
  return { data: (await new Response(r.stream).json()) as T, etag: meta.etag, bestaat: true }
}

export async function leesJson<T>(pad: string, start: () => T): Promise<T> {
  try {
    return (await lees(pad, start)).data
  } catch {
    return start()
  }
}

async function schrijf(pad: string, data: unknown, etag?: string, alleenNieuw = false) {
  if (LOKAAL()) {
    const { mkdir, rename, writeFile } = await import("node:fs/promises")
    const { dirname } = await import("node:path")
    const p = await lokaalPad(pad)
    await mkdir(dirname(p), { recursive: true })
    // In één keer op zijn plek: wie net leest, zag anders een half bestand en dus een lege lijst.
    const half = `${p}.${crypto.randomUUID()}`
    await writeFile(half, JSON.stringify(data))
    await rename(half, p)
    return
  }
  if (!process.env.BLOB_READ_WRITE_TOKEN) throw new Error("Opslag staat uit: zet BLOB_READ_WRITE_TOKEN.")
  await put(pad, JSON.stringify(data), {
    access: "private",
    // Bestond het document nog niet, dan alleen aanmaken: wint een ander proces, dan faalt dit en leest wijzig opnieuw (Codex, PR #215).
    allowOverwrite: !alleenNieuw,
    addRandomSuffix: false,
    contentType: "application/json",
    ...(etag ? { ifMatch: etag } : {}),
  })
}

export async function schrijfJson(pad: string, data: unknown) {
  await schrijf(pad, data)
}

/**
 * Lees, pas aan, schrijf terug: als iemand er tussendoor schreef, één keer
 * opnieuw op de nieuwe stand. `f` mag het document muteren of een nieuw teruggeven.
 */
export function wijzigJson<T>(pad: string, start: () => T, f: (d: T) => T | void): Promise<T> {
  // Binnen één proces na elkaar: de schijf (CRM_LOKAAL) kent geen ETag, en zonder
  // deze rij overschreven twee gelijktijdige tests elkaars wijziging (29 okt 2026).
  const klaar = (rij.get(pad) ?? Promise.resolve()).then(() => wijzig(pad, start, f))
  rij.set(pad, klaar.catch(() => undefined))
  return klaar
}
// Via globalThis: Next laadt deze module apart voor API-routes en voor schermen, en de rij moet dezelfde zijn.
const rij = ((globalThis as { crmRij?: Map<string, Promise<unknown>> }).crmRij ??= new Map())

async function wijzig<T>(pad: string, start: () => T, f: (d: T) => T | void): Promise<T> {
  for (let poging = 0; poging < 2; poging++) {
    const { data, etag, bestaat } = await lees(pad, start)
    const nieuw = (f(data) ?? data) as T
    try {
      await schrijf(pad, nieuw, etag, !bestaat)
      return nieuw
    } catch (fout) {
      // Een eerste schrijf die faalt omdat een ander net aanmaakte: opnieuw lezen. Was het iets anders, dan faalt de tweede poging ook.
      if ((fout instanceof BlobPreconditionFailedError || !bestaat) && poging === 0) continue
      throw fout
    }
  }
  throw new Error("Kon niet bewaren: de gegevens veranderden tegelijk. Probeer het opnieuw.")
}

/** Binaire bestanden (foto's): privé, alleen via een route achter de inlog te zien. */
export async function bewaarBestand(pad: string, inhoud: Buffer, type: string) {
  if (LOKAAL()) {
    const { mkdir, writeFile } = await import("node:fs/promises")
    const { dirname } = await import("node:path")
    const p = await lokaalPad(pad)
    await mkdir(dirname(p), { recursive: true })
    await writeFile(p, inhoud)
    return
  }
  if (!process.env.BLOB_READ_WRITE_TOKEN) throw new Error("Opslag staat uit.")
  await put(pad, inhoud, { access: "private", addRandomSuffix: false, contentType: type })
}

export async function leesBestand(pad: string): Promise<ReadableStream<Uint8Array> | null> {
  if (LOKAAL()) {
    const { readFile } = await import("node:fs/promises")
    try {
      const b = await readFile(await lokaalPad(pad))
      return new Response(b).body
    } catch {
      return null
    }
  }
  if (!process.env.BLOB_READ_WRITE_TOKEN) return null
  const r = await get(pad, { access: "private" }).catch(() => null)
  return r?.stream ?? null
}

/** Een bijlage weghalen (bijv. bij een verwijderde inkoopfactuur). Bestaat hij niet, dan gebeurt er niets. */
export async function verwijderBestand(pad: string) {
  if (LOKAAL()) {
    const { rm } = await import("node:fs/promises")
    await rm(await lokaalPad(pad), { force: true })
    return
  }
  if (!process.env.BLOB_READ_WRITE_TOKEN) return
  // Een fout gaat door: een werkbon die niet weg is, moet ook niet als weg gemeld worden (Codex, PR #215).
  await del(pad)
}

/** Alle bestanden onder een map (eindigt op /), met hun laatste wijziging. */
export async function lijstBestanden(map: string): Promise<{ pad: string; datum: Date }[]> {
  if (LOKAAL()) {
    const { readdir, stat } = await import("node:fs/promises")
    const { join } = await import("node:path")
    const basis = await lokaalPad(map)
    const namen = await readdir(basis, { recursive: true, withFileTypes: true }).catch(() => [])
    return Promise.all(
      namen
        .filter((n) => n.isFile())
        .map(async (n) => {
          const heel = join(n.parentPath, n.name)
          return { pad: map + heel.slice(basis.length).replace(/^\/+/, ""), datum: (await stat(heel)).mtime }
        }),
    )
  }
  if (!process.env.BLOB_READ_WRITE_TOKEN) return []
  const uit: { pad: string; datum: Date }[] = []
  let cursor: string | undefined
  do {
    const r = await list({ prefix: map, limit: 1000, cursor })
    uit.push(...r.blobs.map((b) => ({ pad: b.pathname, datum: new Date(b.uploadedAt) })))
    cursor = r.hasMore ? r.cursor : undefined
  } while (cursor)
  return uit
}
