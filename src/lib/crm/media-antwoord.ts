import "server-only"
import { get } from "@vercel/blob"

/** Stuurt een bestand uit de privé-opslag door. Byte ranges gaan mee, zodat een video niet steeds heel opgehaald wordt. */
export async function mediaAntwoord(pad: string, range: string | null, cache: string) {
  const r = await get(pad, { access: "private", ...(range ? { headers: { range } } : {}) }).catch(() => null)
  if (!r?.stream) return new Response("Niet gevonden", { status: 404 })
  const kop = new Headers({ "Content-Type": r.blob.contentType ?? "application/octet-stream", "Cache-Control": cache, "Accept-Ranges": "bytes" })
  for (const k of ["content-length", "content-range"]) {
    const v = r.headers.get(k)
    if (v) kop.set(k, v)
  }
  return new Response(r.stream, { status: r.headers.get("content-range") ? 206 : 200, headers: kop })
}
