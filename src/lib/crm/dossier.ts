import { bovenBudget } from "./brein"
import { PLANTGROEP_ICONEN } from "../iconen"
import { isOnderhoud, klusdagen } from "./agenda"
import { DIENSTEN, geld, geplandeUren, isOpen, laatsteCalculatie, type Dienst, type Klant } from "./klant"
import { LOPEND } from "./overzicht"

// Rekenwerk voor het overzicht van 24 dec 2026 (Nicks Master UI Prompt): afstand, seizoen, ruimte en
// wat er nog ontbreekt. Alles wordt uit de klantkaarten uitgerekend. Puur, zonder opslag.

/** Verder dan dit vanaf Stein valt buiten het werkgebied. */
export const STRAAL = 30
export const DOORLICHTING_PRIJS = 19500
/** De doorlichting gaat van de offerte af bij een opdracht boven € 750 (src/lib/data/pricing.ts). */
export const VERREKEN_VANAF = 750

// Hemelsbreed vanaf het midden van Stein, in hele kilometers (PDOK Locatieserver, 24 dec 2026).
const AFSTAND: Record<string, number> = {
  stein: 0, elsloo: 3, urmond: 3, geleen: 3, beek: 5, einighausen: 5, obbicht: 6, guttecoven: 6, sweikhuizen: 6, geulle: 6, limbricht: 7, munstergeleen: 7, spaubeek: 7,
  sittard: 8, born: 8, grevenbicht: 8, papenhoven: 8, puth: 8, ulestraten: 8, bunde: 8, holtum: 9, buchten: 9, schinnen: 9, schimmert: 9, meerssen: 10, nuth: 10, doenrade: 10, nieuwstadt: 10,
  hulsberg: 11, oirsbeek: 11, amstenrade: 12, susteren: 12, hoensbroek: 13, valkenburg: 13, "berg en terblijt": 13, roosteren: 13, maastricht: 14, klimmen: 14, brunssum: 15, "cadier en keer": 16, echt: 16,
  margraten: 17, voerendaal: 17, heerlen: 18, wijlre: 18, gronsveld: 19, landgraaf: 20, gulpen: 21, simpelveld: 21, eijsden: 22, maasbracht: 22, kerkrade: 23, vaals: 28, roermond: 30, weert: 30, venlo: 53,
}

/** Wat Nick zelf invulde, anders de afstand die bij de plaats hoort. */
export const kmVan = (k: Klant): number | undefined => k.dossier.km ?? AFSTAND[k.plaats.trim().toLowerCase()]
export const dienstVan = (k: Klant): Dienst | "" => k.dossier.dienst || (isOnderhoud(k) ? "Onderhoud" : "")
export const groepNaam = (k: Klant) => (k.dossier.groep ? PLANTGROEP_ICONEN[k.dossier.groep].naam.nl : "")

/** Voorjaar is januari tot en met juni, najaar juli tot en met november; december telt voor het volgende voorjaar. */
export function seizoenOp(dag: string) {
  const [jaar, maand] = dag.split("-").map(Number)
  return maand === 12 ? `Voorjaar ${jaar + 1}` : `${maand <= 6 ? "Voorjaar" : "Najaar"} ${jaar}`
}
/** Dit seizoen en de drie erna. */
export function seizoenen(nu: string) {
  const uit = [seizoenOp(nu)]
  while (uit.length < 4) {
    const [naam, jaar] = uit.at(-1)!.split(" ")
    uit.push(naam === "Voorjaar" ? `Najaar ${jaar}` : `Voorjaar ${Number(jaar) + 1}`)
  }
  return uit
}
/** Het seizoen uit het koekje, als dat nog te kiezen is. */
export const gekozenSeizoen = (keuzes: string[], koek = "") => keuzes.find((s) => s === koek) ?? keuzes[0]
export function seizoenVan(k: Klant) {
  if (k.dossier.seizoen) return k.dossier.seizoen
  const eerste = klusdagen([k]).map((d) => d.datum).sort()[0]
  return eerste ? seizoenOp(eerste) : ""
}

/** Bodem, water en licht uit de laatste opname. */
export function plek(k: Klant) {
  const uit = (...ids: string[]) => {
    for (const t of k.tuinen) for (const id of ids) if (t.antwoorden[id]) return [t.antwoorden[id], t.notities[id]].filter(Boolean).join(". ")
    return ""
  }
  return { bodem: uit("grond"), water: uit("afwatering", "water"), licht: uit("zon", "zonSchaduw") }
}

/** Het bedrag van de doorlichting dat nog van de offerte af moet, in euro's. */
export const teVerrekenen = (k: Klant) => (k.dossier.verreken ? k.dossier.doorlichting / 100 : 0)

/** De offerte met btw en wat de klant overhoudt te betalen als de doorlichting eraf gaat. */
export function vastePrijs(k: Klant) {
  const offerte = geld(k).offerte ?? 0
  const eraf = offerte > VERREKEN_VANAF ? teVerrekenen(k) : 0
  return { offerte, eraf, totaal: Math.round((offerte - eraf) * 100) / 100 }
}

/** Wat er nog ontbreekt of te laat is, in gewone zinnen. Leeg is in orde. */
export function letOp(k: Klant, nu: string): string[] {
  const uit: string[] = []
  const d = k.dossier
  const km = kmVan(k)
  if (isOpen(k.fase)) {
    if (!k.volgende && !k.opvolgen) uit.push("Geen volgende stap")
    if (bovenBudget(k)) uit.push("Boven het budget van de klant")
    if (km !== undefined && km > STRAAL) uit.push(`Buiten ${STRAAL} km`)
    const leeg = [km === undefined && "afstand", !dienstVan(k) && "dienst"].filter(Boolean)
    if (leeg.length) uit.push(`Nog invullen: ${leeg.join(" en ")}`)
    if (k.fase === "Offerte") {
      const p = plek(k)
      const mist = [!p.bodem && "bodem", !p.water && "water", !p.licht && "licht", !geld(k).offerte && "prijs"].filter(Boolean)
      if (mist.length) uit.push(`Offerte mist: ${mist.join(", ")}`)
    }
  }
  if (k.opvolgen && k.opvolgen < nu && k.fase !== "Verloren") uit.push("Volgende stap is te laat")
  if (d.beeld === "Echt werk" && !d.akkoord) uit.push("Geen toestemming voor foto's")
  if (d.beeld && d.beeld !== "Echt werk" && !d.akkoord) uit.push("Label ontbreekt bij het beeld")
  if (d.beeld && !d.schoon) uit.push("Locatie zit nog in de foto's")
  return uit
}

/** De vijf plekken waar iemand kan staan, met het scherm dat erbij hoort. */
export const PLEKKEN = [
  { naam: "Kennismaken", href: "/dashboard/aanvragen" },
  { naam: "Doorlichting", href: "/dashboard/doorlichtingen" },
  { naam: "Offerte", href: "/dashboard/offertes" },
  { naam: "Aanleg", href: "/dashboard/projecten" },
  { naam: "Onderhoud", href: "/dashboard/onderhoud" },
] as const
export type Plek = (typeof PLEKKEN)[number]["naam"]
/** Lopend werk gaat voor: iemand met onderhoud én een nieuwe klus telt bij die klus. */
export function plekVanKlant(k: Klant): Plek | undefined {
  if (k.fase === "Aanvraag") return "Kennismaken"
  if (k.fase === "Opname") return "Doorlichting"
  if (k.fase === "Offerte") return "Offerte"
  if (LOPEND.includes(k.fase)) return "Aanleg"
  return isOnderhoud(k) ? "Onderhoud" : undefined
}
/** Op het scherm Doorlichtingen: wie nu een opname heeft, en wie er een betaalde die nog verrekend moet worden. */
export const isDoorlichting = (k: Klant) => k.fase === "Opname" || (k.fase !== "Verloren" && teVerrekenen(k) > 0)

/** Uren van afgesproken werk in een seizoen, per dienst. */
export function urenIn(klanten: Klant[], seizoen: string): Record<Dienst, number> {
  const uit = Object.fromEntries(DIENSTEN.map((d) => [d, 0])) as Record<Dienst, number>
  for (const k of klanten) {
    const d = dienstVan(k)
    if (d && LOPEND.includes(k.fase) && seizoenVan(k) === seizoen) uit[d] += geplandeUren(k) || (laatsteCalculatie(k)?.v.uren ?? 0) / 1000
  }
  return uit
}

export type Klantrij = {
  id: string; naam: string; fase: string; plaats: string; km?: number; dienst: string; groep: Klant["dossier"]["groep"]; groepNaam: string; seizoen: string; zakelijk: boolean; open: boolean
  letOp: string[]; doorlichting: number; verreken: boolean; prijs: number; schuld: number; beeld: string; akkoord: boolean; stap: string; wanneer: string
}
/** Een regel voor de klantentabel. Zonder telefoon, mail of adres. */
export function klantrij(k: Klant, nu: string): Klantrij {
  const d = k.dossier
  return {
    id: k.id, naam: k.naam, fase: k.fase, plaats: k.plaats, km: kmVan(k), dienst: dienstVan(k), groep: d.groep, groepNaam: groepNaam(k), seizoen: seizoenVan(k), zakelijk: k.soort === "Zakelijk" || !!k.bedrijf, open: isOpen(k.fase),
    letOp: letOp(k, nu), doorlichting: d.doorlichting / 100, verreken: d.verreken, prijs: geld(k).offerte ?? 0, schuld: geld(k).open, beeld: d.beeld, akkoord: d.akkoord, stap: k.volgende || (k.opvolgen ? "Opvolgen" : ""), wanneer: k.opvolgen,
  }
}
