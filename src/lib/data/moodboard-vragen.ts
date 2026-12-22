import type { L } from "@/lib/i18n"

/** De vragen onder elk moodboard. Alles mag open blijven; het id staat bij bewaarde antwoorden, dus dat verandert niet. */
export const MOODBOARD_VRAGEN: { kop: L; vragen: { id: string; vraag: L }[] }[] = [
  {
    kop: { nl: "De tuin nu", en: "The garden now" },
    vragen: [
      { id: "adres", vraag: { nl: "Waar ligt de tuin? Straat, huisnummer, postcode en plaats", en: "Where is the garden? Street, number, postcode and town" } },
      { id: "woning", vraag: { nl: "Is het een koopwoning of huurwoning, en uit welk jaar is het huis ongeveer?", en: "Do you own or rent the house, and roughly what year was it built?" } },
      { id: "maat", vraag: { nl: "Hoe groot is de tuin ongeveer?", en: "Roughly how big is the garden?" } },
      { id: "stoort", vraag: { nl: "Wat stoort je nu het meest?", en: "What bothers you most right now?" } },
      { id: "zon", vraag: { nl: "Waar is te veel zon of juist te weinig, en hoe laat?", en: "Where is there too much sun or too little, and at what time?" } },
      { id: "regen", vraag: { nl: "Waar blijft na flinke regen water staan?", en: "Where does water stay after heavy rain?" } },
      { id: "blijft", vraag: { nl: "Wat blijft staan en wat mag weg? Denk aan bomen, bestrating, schuur en meubels", en: "What stays and what can go? Think of trees, paving, shed and furniture" } },
    ],
  },
  {
    kop: { nl: "Zo wil je hem gebruiken", en: "How you want to use it" },
    vragen: [
      { id: "ideaal", vraag: { nl: "Hoe ziet een ideale dag of avond in je nieuwe tuin eruit?", en: "What does an ideal day or evening in your new garden look like?" } },
      { id: "mensen", vraag: { nl: "Met hoeveel mensen zit je meestal buiten, en met hoeveel als er bezoek is?", en: "How many of you usually sit outside, and how many with guests?" } },
      { id: "rekening", vraag: { nl: "Met wie houd ik rekening? Denk aan kinderen, huisdieren of iemand die slecht ter been is", en: "Who should I keep in mind? Think of children, pets or someone who has trouble walking" } },
      { id: "voorzieningen", vraag: { nl: "Wil je buiten licht, stroom, een kraan of een plek voor vuur?", en: "Would you like light, power, a tap or a place for fire outside?" } },
      { id: "berging", vraag: { nl: "Wat moet je kunnen opbergen? Denk aan fietsen, gereedschap en kussens", en: "What do you need to store? Think of bikes, tools and cushions" } },
    ],
  },
  {
    kop: { nl: "Je wensen", en: "Your wishes" },
    vragen: [
      { id: "zeker", vraag: { nl: "Wat moet er zeker in komen?", en: "What must be in it?" } },
      { id: "niet", vraag: { nl: "Wat wil je juist niet?", en: "What do you not want?" } },
      { id: "planten", vraag: { nl: "Van welke planten, kleuren of geuren houd je?", en: "Which plants, colours or scents do you like?" } },
      { id: "onderhoud", vraag: { nl: "Hoeveel tijd per maand wil je aan de tuin besteden?", en: "How much time a month do you want to spend on the garden?" } },
    ],
  },
  {
    kop: { nl: "Bereikbaarheid en buren", en: "Access and neighbours" },
    vragen: [
      { id: "doorgang", vraag: { nl: "Hoe kom ik in de tuin, en hoe breed is de smalste doorgang?", en: "How do I get into the garden, and how wide is the narrowest passage?" } },
      { id: "plek", vraag: { nl: "Is er plek om tijdelijk materiaal of een container neer te zetten?", en: "Is there room to put materials or a skip for a while?" } },
      { id: "buren", vraag: { nl: "Heb je plannen met de buren, bijvoorbeeld voor een schutting?", en: "Do you have plans with your neighbours, for a fence for example?" } },
    ],
  },
  {
    kop: { nl: "Budget en planning", en: "Budget and planning" },
    vragen: [
      { id: "budget", vraag: { nl: "Wat is je budget, en wat moet daar allemaal in passen?", en: "What is your budget, and what does it need to cover?" } },
      { id: "eerst", vraag: { nl: "Als niet alles in één keer kan, wat komt dan eerst?", en: "If not everything fits at once, what comes first?" } },
      { id: "zelf", vraag: { nl: "Wat wil je zelf doen?", en: "What do you want to do yourself?" } },
      { id: "klaar", vraag: { nl: "Wanneer wil je de tuin graag kunnen gebruiken?", en: "When would you like to be able to use the garden?" } },
      { id: "bezoek", vraag: { nl: "Op welke dagen kan ik langskomen? Overdag zie ik het meest", en: "On which days can I visit? I see most in daylight" } },
    ],
  },
]

export type Antwoorden = Record<string, string>
export const MAX_ANTWOORD = 600

const IDS = new Set(MOODBOARD_VRAGEN.flatMap((g) => g.vragen.map((v) => v.id)))

/** Alleen bekende vragen met een ingevuld antwoord. */
export function schoneAntwoorden(invoer: unknown): Antwoorden {
  if (!invoer || typeof invoer !== "object") return {}
  return Object.fromEntries(Object.entries(invoer).flatMap(([id, a]) => (IDS.has(id) && typeof a === "string" && a.trim() ? [[id, a.trim().slice(0, MAX_ANTWOORD)]] : [])))
}

/** Voor de aanvraag in het dashboard: per groep de vraag met het antwoord eronder. */
export const alsTekst = (antwoorden: Antwoorden) =>
  MOODBOARD_VRAGEN.flatMap((g) => g.vragen.filter((v) => antwoorden[v.id]).map((v) => `${v.vraag.nl}${v.vraag.nl.endsWith("?") ? "" : ":"}\n${antwoorden[v.id]}`)).join("\n\n")
