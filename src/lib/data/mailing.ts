import type { Lijst } from "../mailinglijst"

// De mails aan lezers (Nick, 28 dec 2026). Elke gratis mail krijgt onderaan een blok voor de
// maandmail en de shop ("In elke gratis mail een upsell plaatsen naar betaald abonnement, en
// een upsell naar de shop"); dat regelt lezersMail in bevestiging.ts. De tips komen uit het
// eigen journaal. Nieuwe mail: hier een blok bij, dan staat hij in Dashboard › Mailing.
/** Foto in de mail: public/brand/mail/foto/<naam>.jpg, 1120 × 700, zonder metadata. */
export type Mailfoto = { naam: string; alt: string }

export type Lezersmail = {
  id: string
  lijst: Lijst
  /** Wanneer hij de deur uit gaat, voor Nick. */
  wanneer: string
  onderwerp: string
  kop: string
  foto: Mailfoto
  intro: string
  delen: { kop: string; tekst: string[]; foto?: Mailfoto }[]
  lees?: { tekst: string; pad: string }
}

export const WELKOM: Lezersmail = {
  id: "welkom",
  lijst: "Mailinglijst",
  wanneer: "Vanzelf, meteen na het bevestigen",
  onderwerp: "Welkom, dit kun je verwachten",
  kop: "Leuk dat je meeleest",
  foto: { naam: "nick-bij-de-vijver", alt: "Nick tussen de planten bij een vijver" },
  intro: "Ik ben Nick, van GRØNN Studio. Vier keer per jaar mail ik je wat er te doen is in je tuin en vijver, op het moment dat je er iets aan hebt.",
  delen: [
    { kop: "Eén ding dat je nu al kunt doen", tekst: ["Laat uitgebloeide planten staan tot het voorjaar. In de holle stengels overwinteren wilde bijen en andere insecten, en vogels eten de zaden. Knip ze pas in maart of april, en dan niet alles tegelijk."], foto: { naam: "zonnehoed", alt: "Zonnehoed, asters en duizendknoop in een border" } },
    { kop: "Heb je zelf een vraag", tekst: ["Stuur een foto van je vijver of tuin via WhatsApp naar 06 181 180 14. Dan kijk ik mee."] },
  ],
  lees: { tekst: "Lees het journaal", pad: "/journaal" },
}

export const MAILS: Lezersmail[] = [
  WELKOM,
  {
    id: "2027-01",
    lijst: "Maandmail",
    wanneer: "Januari 2027",
    onderwerp: "Januari: vorst op de vijver en een haag de grond in",
    kop: "Januari in je tuin en vijver",
  foto: { naam: "roodborst", alt: "Een roodborst op een tak met sneeuw" },
    intro: "Je tuin ligt stil, maar dit is de beste maand voor drie klussen. Kies een dag zonder vorst.",
    delen: [
      { kop: "Vijver: houd één plek open", tekst: ["Ligt je vijver dicht, dan kunnen de gassen van rottend blad niet weg. Dat is gevaarlijker voor vissen dan de kou. Een wak van een paar handbreedtes is genoeg.", "Hak het ijs nooit open: de klap schrikt vissen op uit hun winterrust. Zet een pan heet water op het ijs en laat het smelten."] },
      { kop: "Fruit: appel en peer snoeien", tekst: ["De boom is in rust en je ziet de vorm goed. Haal dood hout, kruisende takken en waterloten weg, met een scherpe, schone schaar.", "Laat kers en pruim staan. Die snoei je in de zomer, na de oogst."] },
      { kop: "Haag: nu planten met wortelgoed", tekst: ["Planten zonder pot zijn alleen in de winter te koop en veel goedkoper. Zet de wortels een paar uur in water, graaf een sleuf van een spade diep en plant ze dezelfde dag.", "Voor haagbeuk en beuk reken je op vier tot vijf planten per meter."] },
      { kop: "Laat nog even staan", tekst: ["Riet, lisdodde en biezen. Hun holle stengels steken door het ijs en laten gassen ontsnappen."], foto: { naam: "berijpte-border", alt: "Siergrassen en schermbloemen met rijp" } },
    ],
  },
  {
    id: "2027-voorjaar",
    lijst: "Mailinglijst",
    wanneer: "Begin maart 2027",
    onderwerp: "Je vijver wordt straks groen. Dit helpt",
    kop: "Groen water in het voorjaar",
  foto: { naam: "jonge-waterplant", alt: "Een hand houdt een jonge waterplant met een klein blauw bloemetje vast" },
    intro: "Het eerste zonnetje, en een week later is je vijver groen als erwtensoep. Dat gebeurt in bijna elke vijver. Vaak klaart het vanzelf op zodra de planten gaan groeien.",
    delen: [
      { kop: "Wat helpt", tekst: ["Vervang de lamp van je UV-filter. Na een seizoen brandt hij nog wel, maar geeft hij veel minder UV.", "Haal een deel van het slib van de bodem, niet alles. Het mag zo de border in.", "Wacht met voeren tot het water boven de 10 °C is, en begin dan met weinig."], foto: { naam: "slib", alt: "Een hand vol slib uit een vijverfilter" } },
      { kop: "Wat je beter laat", tekst: ["Al het water verversen. Binnen een paar weken is het weer groen.", "Het filter onder de kraan schoonspoelen. Doe dat in een emmer vijverwater, dan blijven de goede bacteriën leven."] },
    ],
    lees: { tekst: "Lees het hele stuk", pad: "/journaal/groen-water-in-het-voorjaar" },
  },
]
