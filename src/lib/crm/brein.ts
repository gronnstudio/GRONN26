import { geld, isOpen, laatsteCalculatie, type Klant, type KlantFase } from "./klant"
import { waardeVan } from "./overzicht"

// Het tweede brein (Nick, 31 dec 2026: "Zodat we niks vergeten"): vaste punten per fase van een klus.
// Dit is de enige plek waar de lijst staat. Een punt erbij is één regel; geef het een nieuw id en
// gebruik een oud id nooit opnieuw, want de vinkjes bij klanten wijzen daarnaar.

/** `af`: het dashboard ziet zelf al dat dit gedaan is. */
export type Breinpunt = { id: string; naam: string; uitleg?: string; af?: (k: Klant) => boolean }
export type Breindeel = { id: string; naam: string; fasen: KlantFase[]; punten: Breinpunt[] }

export const BREIN: Breindeel[] = [
  {
    id: "nieuw",
    naam: "Nieuwe klant",
    fasen: ["Aanvraag", "Opname"],
    punten: [
      { id: "budget", naam: "Vraag naar het budget", uitleg: "Met btw. Vul het in, dan waarschuwt het dashboard als je erboven komt.", af: (k) => k.budget > 0 },
      { id: "wensen", naam: "Schrijf de wensen op", uitleg: "Wat willen ze, en wat moet blijven?", af: (k) => k.tuinen.some((t) => t.antwoorden.doelen) },
      { id: "fotos", naam: "Vraag of maak foto's van de tuin", af: (k) => k.tuinen.some((t) => t.fotos.length > 0) },
    ],
  },
  {
    id: "offerte",
    naam: "Offerte",
    fasen: ["Offerte"],
    punten: [
      { id: "termijnen", naam: "Betaaltermijnen 10, 40, 30 en 20%", uitleg: "Bij akkoord, voor materiaal, als de helft klaar is en bij oplevering. Kleine klus: twee termijnen." },
      { id: "onvoorzien", naam: "Onvoorzien: 5% apart noemen", uitleg: "Buiten het totaal. Je rekent het alleen door na akkoord van de klant." },
      { id: "meerwerkregel", naam: "Meerwerkregel erin", uitleg: "Tot 5% extra uren neem jij. Daarboven € 50 per uur zonder btw, plus materiaal." },
      { id: "voorwaarden", naam: "Voorwaarden meesturen" },
    ],
  },
  {
    id: "uitvoering",
    naam: "Uitvoering",
    fasen: ["Akkoord", "Gepland", "Uitvoering"],
    punten: [
      { id: "materiaal", naam: "10 en 40% binnen voordat je materiaal bestelt" },
      { id: "klic", naam: "KLIC-melding", uitleg: "Altijd voordat je met een machine graaft.", af: (k) => k.projecten.some((p) => p.taken.some((t) => t.klaar && /klic/i.test(t.naam))) },
      { id: "meerwerk", naam: "Meerwerk eerst melden", uitleg: "Ga pas verder na akkoord via WhatsApp of mail." },
      { id: "helft", naam: "Is de helft klaar? Stuur de factuur van 30%" },
    ],
  },
  {
    id: "oplevering",
    naam: "Oplevering",
    fasen: ["Opgeleverd"],
    punten: [
      { id: "laatste", naam: "Laatste 20% factureren" },
      { id: "garantie", naam: "Garantie en verzorging uitleggen" },
      { id: "review", naam: "Om een review vragen" },
      { id: "online", naam: "Foto's online: eerst toestemming", uitleg: "En nooit een straat of postcode erbij." },
    ],
  },
]

/** Komt erbij zodra er een partner meewerkt. */
export const PARTNERPUNTEN: Breinpunt[] = [
  { id: "p-overeenkomst", naam: "Overeenkomst en projectblad getekend" },
  { id: "p-verzekering", naam: "Verzekering gecontroleerd", uitleg: "Je hebt zijn polis gezien, en jouw polis dekt een onderaannemer." },
  { id: "p-btw", naam: "Btw verlegd bevestigd door je boekhouder" },
  { id: "p-betalen", naam: "Hij factureert aan jou", uitleg: "Je betaalt hem pas nadat de klant jou heeft betaald." },
]

export const breinIds = new Set([...BREIN.flatMap((d) => d.punten), ...PARTNERPUNTEN].map((p) => p.id))
export const deelVan = (fase: KlantFase) => BREIN.find((d) => d.fasen.includes(fase))
export const isAf = (k: Klant, p: Breinpunt) => k.brein.includes(p.id) || !!p.af?.(k)

/** Hoeveel euro de klus boven het budget van de klant zit, allebei met btw. 0 als het past of als er niets te vergelijken is. */
export function bovenBudget(k: Klant): number {
  if (!k.budget || !isOpen(k.fase)) return 0
  // Een geschatte waarde is zonder btw; een offerte en een calculatie zijn met.
  const geschat = !geld(k).offerte && !laatsteCalculatie(k)
  const waarde = (waardeVan(k) ?? 0) * (geschat ? 1.21 : 1)
  return Math.max(0, Math.round(waarde * 100 - k.budget) / 100)
}
