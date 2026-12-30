import { moodboardIn, ontwerpPad, type Klant, type OntwerpExt } from "./klant"

// Alle ontwerpen op één plek, elk bij zijn klant (Nick, 30 dec 2026: "dan kunnen we alles ook aan
// klant koppelen"). Een moodboard dat een klant instuurde hoort er vanzelf bij. Puur, zonder opslag.

export const ontwerpBestand = (id: string, ext: OntwerpExt) => `crm/ontwerpen/${id}.${ext}`

export type Ontwerprij = { id: string; naam: string; datum: string; href: string; klant: { id: string; naam: string }; soort: "Ontwerp" | "Moodboard"; /** Wat je ziet in de lijst: het beeld zelf, of een vlak met deze tekst. */ beeld: boolean; vlak: string }

/** Nieuwste eerst. */
export function ontwerpenVan(klanten: Klant[]): Ontwerprij[] {
  return klanten
    .flatMap((k): Ontwerprij[] => {
      const klant = { id: k.id, naam: k.naam }
      const borden = new Map(k.activiteit.flatMap((g) => {
        const href = moodboardIn(g.tekst)
        return href ? [[href, g.datum.slice(0, 10)] as const] : []
      }))
      return [
        ...k.ontwerpen.map((o) => ({ id: o.id, naam: o.naam, datum: o.datum, href: ontwerpPad(o), klant, soort: "Ontwerp" as const, beeld: !!o.ext && o.ext !== "pdf", vlak: o.ext ? "PDF" : "Link" })),
        ...[...borden].map(([href, datum]) => ({ id: `bord-${href}`, naam: "Moodboard", datum, href, klant, soort: "Moodboard" as const, beeld: href.startsWith("/api/"), vlak: "Moodboard" })),
      ]
    })
    .sort((a, b) => b.datum.localeCompare(a.datum))
}

/** Wat bij dezelfde klant op dezelfde dag is gemaakt, ligt op één stapel (Nick, 30 dec 2026). */
export function stapelsVan(rijen: Ontwerprij[]): Ontwerprij[][] {
  const uit = new Map<string, Ontwerprij[]>()
  for (const o of rijen) {
    const sleutel = `${o.datum} ${o.klant.id}`
    uit.set(sleutel, [...(uit.get(sleutel) ?? []), o])
  }
  return [...uit.values()]
}
