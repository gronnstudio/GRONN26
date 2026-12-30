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

const groepeer = (rijen: Ontwerprij[], sleutel: (o: Ontwerprij) => string) => {
  const uit = new Map<string, Ontwerprij[]>()
  for (const o of rijen) uit.set(sleutel(o), [...(uit.get(sleutel(o)) ?? []), o])
  return [...uit.values()]
}

/** Per klant en dag een kader, met daarin per ontwerp een stapel (Nick, 30 dec 2026). Stukken horen bij
 *  hetzelfde ontwerp als hun naam tot de dubbele punt gelijk is: "Versie 2: avond" en "Versie 2: pdf". */
export const kadersVan = (rijen: Ontwerprij[]): Ontwerprij[][][] =>
  groepeer(rijen, (o) => `${o.datum} ${o.klant.id}`).map((dag) => groepeer(dag, (o) => o.naam.split(":")[0].trim().toLowerCase()))

/** Wat je als eerste wilt zien: het nieuwste ontwerp met alles wat erbij hoort. Losse stukken zonder dubbele
 *  punt in de naam horen bij elkaar als ze van dezelfde dag zijn. Is er alleen een moodboard, dan dat. */
export function nieuwsteVan(rijen: Ontwerprij[]): Ontwerprij[] {
  const dag = kadersVan(rijen.filter((o) => o.soort === "Ontwerp"))[0]
  if (!dag) return rijen.slice(0, 1)
  return dag[0][0].naam.includes(":") ? dag[0] : dag.filter((s) => !s[0].naam.includes(":")).flat()
}
