// WhatsApp in het CRM (Nick, 23 dec 2026: officieel, via Bird). Bird is de
// partner van Meta: Nick blijft appen op zijn telefoon en Bird bewaart de
// één-op-één-gesprekken 30 dagen. Het CRM haalt ze daar op en bewaart alleen
// wat bij het telefoonnummer van een klant hoort. Dit bestand rekent en haalt
// op; bewaren staat in src/lib/beheer/whatsapp.ts.

export type Bericht = {
  id: string
  /** ISO-tijd */
  datum: string
  van: "klant" | "nick"
  /** Getypte tekst of het bijschrift bij een foto; leeg als er geen tekst was. */
  tekst: string
  /** Wat het was als het geen gewone tekst is, bijv. "Foto". Het bestand zelf blijft in WhatsApp. */
  soort?: string
}

/** Zoals een klant zijn nummer opgeeft naar +31612345678; null als het geen bruikbaar nummer is. */
export function naarE164(telefoon: string): string | null {
  const s = telefoon.replace(/\(0\)/g, "").replace(/[^\d+]/g, "")
  const n = s.startsWith("+") ? s.slice(1) : s.startsWith("00") ? s.slice(2) : s.startsWith("0") ? `31${s.slice(1)}` : s.startsWith("31") ? s : ""
  return /^[1-9]\d{8,14}$/.test(n) ? `+${n}` : null
}

const SOORTEN: Record<string, string> = {
  image: "Foto",
  video: "Video",
  audio: "Spraakbericht",
  sticker: "Sticker",
  document: "Document",
  location: "Locatie",
  contact_cards: "Contact",
  interactive_reply: "Antwoord op een knop",
  template: "Sjabloon",
}

const obj = (v: unknown) => (v && typeof v === "object" ? (v as Record<string, unknown>) : undefined)
const str = (v: unknown, n = 5000) => (typeof v === "string" ? v.slice(0, n) : "")

/** Eén bericht van Bird naar onze vorm; null voor een groep of een bericht dat niet verstuurd is. */
export function schoonBericht(ruw: unknown): Bericht | null {
  const r = obj(ruw)
  if (!r || typeof r.id !== "string" || typeof r.created_at !== "string" || Number.isNaN(Date.parse(r.created_at))) return null
  if (obj(r.to)?.group_id || ["failed", "rejected", "canceled", "scheduled"].includes(str(r.status))) return null
  if (r.direction !== "inbound" && r.direction !== "outbound") return null
  const basis = { id: r.id, datum: new Date(r.created_at).toISOString(), van: r.direction === "inbound" ? ("klant" as const) : ("nick" as const) }
  const tekst = obj(r.text)
  if (tekst) return { ...basis, tekst: str(tekst.body) }
  const soort = Object.keys(SOORTEN).find((s) => r[s])
  const inhoud = soort ? obj(r[soort]) : undefined
  return { ...basis, tekst: str(inhoud?.caption) || str(inhoud?.filename, 200) || str(inhoud?.name, 200), soort: soort ? SOORTEN[soort] : "Bericht dat alleen in WhatsApp te lezen is" }
}

/** Oud en nieuw samen, elk bericht één keer, nieuwste eerst. */
export function voegSamen(oud: Bericht[], nieuw: Bericht[]): Bericht[] {
  const alles = new Map([...oud, ...nieuw].map((b) => [b.id, b]))
  return [...alles.values()].sort((a, b) => b.datum.localeCompare(a.datum))
}

/** De sleutel zegt in welke regio het account staat: bk_eu1_… hoort bij eu1. */
export function birdAdres(sleutel: string) {
  const regio = /^bk_([a-z]{2}\d+)_/.exec(sleutel)?.[1]
  return regio ? `https://${regio}.platform.bird.com/v1/whatsapp/messages` : null
}

const MAX_PAGINAS = 10

/** Alles wat Bird nog heeft (30 dagen) van en naar één nummer. Gooit een fout als Bird niet antwoordt. */
export async function haalBerichten(nummer: string, sleutel: string, haal: typeof fetch = fetch): Promise<Bericht[]> {
  const adres = birdAdres(sleutel)
  if (!adres) throw new Error("BIRD_API_KEY heeft niet de vorm bk_eu1_…")
  const kant = async (filter: Record<string, string>) => {
    const uit: Bericht[] = []
    let cursor: string | undefined
    for (let i = 0; i < MAX_PAGINAS; i++) {
      const vraag = new URLSearchParams({ ...filter, limit: "100", ...(cursor ? { starting_after: cursor } : {}) })
      const r = await haal(`${adres}?${vraag}`, { headers: { authorization: `Bearer ${sleutel}` }, cache: "no-store", signal: AbortSignal.timeout(5000) })
      if (!r.ok) throw new Error(`Bird antwoordt met ${r.status}`)
      const d = (await r.json()) as { data?: unknown[]; next_cursor?: string | null }
      uit.push(...(d.data ?? []).map(schoonBericht).filter((b): b is Bericht => b !== null))
      if (!d.next_cursor) break
      cursor = d.next_cursor
    }
    return uit
  }
  const [van, naar] = await Promise.all([kant({ from: nummer, direction: "inbound" }), kant({ to: nummer, direction: "outbound" })])
  return voegSamen(van, naar)
}
