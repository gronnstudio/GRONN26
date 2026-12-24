import "server-only"
import { DIENSTEN, type Dienst } from "@/lib/crm/klant"
import { leesJson, wijzigJson } from "@/lib/crm/opslag"

// Vaste begin- en slottekst op elke nieuwe offerte (idee uit Plancraft,
// "Textvorlagen", 5 nov 2026). {naam} wordt de naam van de klant. Een offerte
// bewaart de tekst bij het maken, dus later aanpassen verandert oude niet.
const PAD = "dashboard/teksten.json"
/** `review`: de link van Google waarmee een klant een review schrijft (Bedrijfsprofiel, "Om reviews vragen"). */
export type Teksten = { begin: string; slot: string; review: string; /** Uren die Nick per seizoen heeft, per dienst; 0 is niet ingevuld. */ capaciteit: Record<Dienst, number> }
export const STANDAARD_TEKSTEN: Teksten = {
  begin: "Beste {naam},\n\nDank je wel voor je aanvraag. Hieronder lees je wat ik voorstel, hoe ik het aanpak en wat het kost. De prijs staat vast.",
  slot: "Vragen of iets anders zien? Bel of app me gerust. Ben je akkoord, dan plannen we samen de start.\n\nGroet,\nNick Peters",
  review: "",
  capaciteit: { Ontwerp: 0, Aanleg: 0, Onderhoud: 0 },
}

/** Alleen een adres van Google zelf, want het gaat zo naar klanten. */
export const isReviewLink = (v: unknown): v is string => typeof v === "string" && v.length < 300 && /^https:\/\/(g\.page|maps\.app\.goo\.gl|search\.google\.com|www\.google\.(com|nl))\/\S+$/.test(v)

export async function leesTeksten(): Promise<Teksten> {
  const d = await leesJson<Partial<Teksten>>(PAD, () => STANDAARD_TEKSTEN)
  return { begin: typeof d.begin === "string" ? d.begin : STANDAARD_TEKSTEN.begin, slot: typeof d.slot === "string" ? d.slot : STANDAARD_TEKSTEN.slot, review: isReviewLink(d.review) ? d.review : "", capaciteit: Object.fromEntries(DIENSTEN.map((x) => [x, Number(d.capaciteit?.[x]) || 0])) as Record<Dienst, number> }
}

export async function bewaarTeksten(t: Partial<Teksten>) {
  await wijzigJson<Teksten>(PAD, () => STANDAARD_TEKSTEN, (oud) => ({ ...STANDAARD_TEKSTEN, ...oud, ...t }))
}

export const metNaam = (tekst: string, naam: string) => tekst.replaceAll("{naam}", naam)
