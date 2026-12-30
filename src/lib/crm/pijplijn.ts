import { isOnderhoud } from "./agenda"
import { geld, moodboardVan, type Klant, type KlantFase } from "./klant"
import { LEADS, LOPEND, waardeVan } from "./overzicht"

// De hele pijplijn op één bord (Nick, 30 dec 2026: "ik wil een gehele pipeline!"): van het eerste
// bericht tot betaald, nazorg en onderhoud. Waar iemand staat volgt uit de klantkaart; er wordt
// niets extra's bewaard. Puur, zonder opslag.

/** `fase`: wat er op de klantkaart komt te staan als je een kaart hier neerzet. Zonder fase kun je er niets neerzetten.
 *  `kleur`: elke stap zijn eigen (Nick, 30 dec 2026); de naam staat er altijd bij. */
export const KOLOMMEN = [
  { deel: "Binnenhalen", naam: "Nieuw", kleur: "#ff5b04" },
  { deel: "Binnenhalen", naam: "Kennismaken", kleur: "#e3a008", fase: "Aanvraag" },
  { deel: "Binnenhalen", naam: "Doorlichting", kleur: "#1f8fb3", fase: "Opname" },
  { deel: "Binnenhalen", naam: "Offerte", kleur: "#7c5cc4", fase: "Offerte" },
  { deel: "Maken", naam: "Akkoord", kleur: "#4f9d4a", fase: "Akkoord" },
  { deel: "Maken", naam: "Gepland", kleur: "#17917f", fase: "Gepland" },
  { deel: "Maken", naam: "Uitvoering", kleur: "#3b6fd1", fase: "Uitvoering" },
  { deel: "Afronden", naam: "Betalen", kleur: "#d6455d", fase: "Opgeleverd" },
  { deel: "Afronden", naam: "Nazorg", kleur: "#b85a9e", fase: "Opgeleverd" },
  { deel: "Afronden", naam: "Onderhoud", kleur: "#5f7a3a" },
] as const satisfies { deel: string; naam: string; kleur: string; fase?: KlantFase }[]
export type Kolom = (typeof KOLOMMEN)[number]["naam"]

/** Na de oplevering eerst het geld, dan onderhoud of nazorg. Niets meer te doen: van het bord af. */
export function kolomVan(k: Klant): Kolom | undefined {
  if (k.fase === "Verloren") return undefined
  if (k.fase !== "Opgeleverd") return KOLOMMEN.find((c) => "fase" in c && c.fase === k.fase)?.naam
  if (geld(k).open > 0) return "Betalen"
  if (isOnderhoud(k)) return "Onderhoud"
  return k.volgende || k.opvolgen ? "Nazorg" : undefined
}

/** Zonder volgende stap blijft iemand hier liggen. Een open offerte komt na drie dagen vanzelf terug, die telt niet mee. */
const vergeten = (k: Klant, kolom: Kolom) =>
  ["Kennismaken", "Doorlichting", "Offerte", "Akkoord"].includes(kolom) && !k.volgende && !k.opvolgen && !(kolom === "Offerte" && k.stukken.some((s) => s.soort === "Offerte" && !s.rond && !s.archief))

export type Pijpkaart = { id: string; kolom: Kolom; naam: string; wat: string; bedrag: number; href: string; stap: string; dag: string; vergeten?: boolean; moodboard?: string }

/** Wat het langst wacht staat bovenaan; zonder datum onderaan. In Betalen telt wat er nog open staat. */
export function pijpkaarten(klanten: Klant[]): Pijpkaart[] {
  return klanten
    .flatMap((k) => {
      const kolom = kolomVan(k)
      if (!kolom) return []
      return [{ id: k.id, kolom, naam: k.naam, wat: k.wat, bedrag: kolom === "Betalen" ? geld(k).open : kolom === "Onderhoud" || kolom === "Nazorg" ? 0 : (waardeVan(k) ?? 0), href: `/dashboard/${LOPEND.includes(k.fase) ? "projecten" : "klanten"}/${k.id}`, stap: k.volgende, dag: k.opvolgen, vergeten: vergeten(k, kolom), moodboard: moodboardVan(k) }]
    })
    .sort((a, b) => (a.dag || "9").localeCompare(b.dag || "9") || a.naam.localeCompare(b.naam, "nl"))
}

const som = (l: Klant[]) => l.reduce((t, k) => t + (waardeVan(k) ?? 0), 0)

/** De cijfers boven het bord, in euro's. `ja`: van iedereen die besliste, wie er ja zei. */
export function pijpcijfers(klanten: Klant[]) {
  const ja = klanten.filter((k) => LOPEND.includes(k.fase) || k.fase === "Opgeleverd").length
  return {
    onderweg: som(klanten.filter((k) => LEADS.includes(k.fase))),
    afgesproken: som(klanten.filter((k) => LOPEND.includes(k.fase))),
    ja,
    beslist: ja + klanten.filter((k) => k.fase === "Verloren").length,
  }
}

/** Waar klanten vandaan komen, de meeste eerst, met hoeveel er ja zeiden. */
export function perBron(klanten: Klant[]) {
  const uit = new Map<string, { bron: string; n: number; ja: number }>()
  for (const k of klanten) {
    const bron = k.bron.trim() || "Niet ingevuld"
    const r = uit.get(bron) ?? { bron, n: 0, ja: 0 }
    r.n++
    if (LOPEND.includes(k.fase) || k.fase === "Opgeleverd") r.ja++
    uit.set(bron, r)
  }
  return [...uit.values()].sort((a, b) => b.n - a.n)
}
