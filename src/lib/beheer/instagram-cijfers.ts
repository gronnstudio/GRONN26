// De Instagram-weekbrief (eigenaar, 13 dec 2026: "Kunnen we dit als website
// uitbouwen?"). Bewust een stand en geen live koppeling: de Metricool-API
// vraagt een duurder abonnement en een sleutel op de server. Claude werkt
// deze stand elke zondag bij vanuit Metricool (brand GRONN), samen met het
// zondagbericht van de INSTA manager. Alleen eigen, openbare posts; geen
// klantgegevens.

export type Soort = "Reel" | "Foto" | "Carrousel"
export type IgPost = {
  datum: string
  soort: Soort
  /** eerste regel van de caption */
  hook: string
  /** code uit instagram.com/reel/<code> of /p/<code> */
  code: string
  weergaven: number
  likes: number
  reacties: number
  bewaard: number
  gedeeld: number
  /** reels: hoeveel procent binnen drie seconden wegveegt */
  weg?: number
}

export const STAND = "2026-12-30"

export const VOLGERS: { datum: string; aantal: number }[] = [
  { datum: "2026-10-29", aantal: 17 },
  { datum: "2026-11-01", aantal: 23 },
  { datum: "2026-11-09", aantal: 27 },
  { datum: "2026-11-22", aantal: 41 },
  { datum: "2026-11-28", aantal: 52 },
  { datum: "2026-12-12", aantal: 64 },
  { datum: "2026-12-21", aantal: 69 },
  { datum: "2026-12-29", aantal: 75 },
]

const r = (datum: string, code: string, hook: string, weergaven: number, likes: number, reacties = 0, bewaard = 0, gedeeld = 0, weg?: number): IgPost =>
  ({ datum, soort: "Reel", code, hook, weergaven, likes, reacties, bewaard, gedeeld, weg })
const p = (soort: Soort, datum: string, code: string, hook: string, weergaven: number, likes: number, reacties = 0, bewaard = 0, gedeeld = 0): IgPost =>
  ({ datum, soort, code, hook, weergaven, likes, reacties, bewaard, gedeeld })

export const POSTS: IgPost[] = [
  r("2026-12-21", "DhNMYvzhI5g", "Hovenier is maar één van mijn banen", 1349, 17, 2, 0, 3, 43),
  p("Foto", "2026-12-06", "DgnEKxruC-g", "Waar zit die Ø eigenlijk op je toetsenbord? Laat maar.", 142, 4, 2, 0, 0),
  r("2026-12-04", "DgiSPBHu_p1", "Geen tijd voor de trilplaat? Dan heb je straks vast tijd om het opnieuw te leggen.", 594, 9, 0, 0, 0, 51),
  r("2026-12-04", "DgiRlD-OEZm", "Wil je een terras dat op een parkeerplaats lijkt? Leg dan vooral alles in één kleur.", 211, 4, 1, 0, 0, 65),
  r("2026-12-04", "DghUaGDOTXR", "Deze kerst geef je alvast een stukje voorjaar.", 169, 4, 0, 0, 1, 80),
  r("2026-12-02", "DgdaB-hhBty", "Welke kant is mens, en welke kant is landschap?", 89, 4, 0, 0, 0, 63),
  r("2026-11-28", "DgTDz1hPtUZ", "Je ziet het niet, maar dit is het belangrijkste deel van je oprit", 305, 3, 0, 0, 0, 58),
  r("2026-11-28", "DgS12CkBWgB", "Als je machine niet wil starten…", 689, 14, 0, 1, 1, 52),
  r("2026-11-28", "DgSQ3z8os75", "Als je doet waar je van houdt, voelt een zaterdag in de modder niet als werk", 1097, 19, 2, 1, 0, 45),
  p("Carrousel", "2026-11-28", "DgTAIDfFdA6", "Je oprit zakt niet zomaar", 151, 3, 0, 0, 0),
  r("2026-11-23", "DgGGrtIh_BG", "Je ziet het niet, maar dit is het belangrijkste deel van je oprit", 3330, 19, 2, 2, 2, 60),
  r("2026-11-23", "DgE-0I0unQt", "Eerst groen tanken. Dan 77 m² klinkers", 162, 2, 0, 0, 0, 76),
  p("Carrousel", "2026-11-20", "Df91gbYDvzl", "Je schutting rot weg. Deze niet. Nooit.", 146, 5, 0, 0, 0),
  p("Foto", "2026-11-20", "Df904HLuiEP", "Eén dag zon, en die heb ik goed gebruikt", 244, 8, 1, 0, 0),
  r("2026-11-17", "Df2hbqUhwa2", "Worteldoek is voor mensen die niet begrijpen hoe een bodem werkt!", 234, 8, 0, 0, 0, 62),
  r("2026-11-09", "Dfh-N8KOFX5", "POV: je loopt een uur door een betoverd bos in Arcen.", 125, 3, 0, 0, 0, 68),
  p("Carrousel", "2026-11-07", "DfdGrV0FTrh", "Deze laarzen hebben nog nooit klei gezien. Dat verandert maandag.", 132, 4, 0, 0, 0),
  p("Carrousel", "2026-11-04", "DfU60NSjg9s", "Twee buren, één plan: van tuin naar parkeerplek", 163, 5, 1, 0, 0),
  p("Foto", "2026-10-30", "DfHlt9ViI-r", "Ruim je tuin deze herfst helemaal op? Dan haal je het eten van je bodem weg.", 154, 3, 0, 0, 0),
  r("2026-10-27", "De_rJ1jueQ5", "Dit was gisteren nog een zandbak.", 227, 3, 0, 0, 0, 60),
  p("Carrousel", "2026-10-22", "De0HN3UF4cV", "Je hoeft je tuin niet op te ruimen om hem winterklaar te maken.", 226, 4, 2, 1, 1),
  p("Foto", "2026-10-22", "Dew-OiquJUD", "In maart wil iedereen tegelijk zijn vijver en tuin op orde hebben.", 121, 3, 0, 0, 0),
  p("Carrousel", "2026-10-21", "Dew1PGJjpxF", "Vandaag gingen honderden websites op slot voor een beveiligingsupdate.", 248, 6, 0, 0, 0),
  p("Foto", "2026-10-17", "Delm-hoOmuQ", "Je tuin hoort bij jouw leven te passen, niet andersom.", 78, 2, 1, 0, 0),
  p("Carrousel", "2026-10-17", "DelmEESDnAu", "Een tuin moet passen bij wie er woont.", 152, 3, 0, 0, 0),
  p("Carrousel", "2026-10-10", "DeUrVVAjvMQ", "Zo krijg je een vijver of tuin met een vaste prijs, in vier stappen.", 178, 7, 0, 0, 0),
  p("Carrousel", "2026-10-10", "DeUqIP1DsC_", "Van een vijver onder een net naar één levend watersysteem.", 179, 8, 0, 0, 0),
  p("Foto", "2026-10-10", "DeUpu4huID5", "Waarom een hovenier eerst naar jou kijkt, en dan pas naar je tuin.", 122, 7, 1, 0, 0),
  r("2026-10-08", "DeOt_Aou7Zg", "Ik heb deze tuin zelf aangelegd. Vandaag heb ik hem platgegooid.", 413, 11, 0, 0, 0, 54),
  p("Carrousel", "2026-10-08", "DePg1tKjqC5", "School’s out. Excavator’s on.", 261, 8, 1, 0, 0),
]

export const LESSEN: string[] = [
  "Jij in beeld houdt mensen vast. Bij “Hovenier is maar één van mijn banen” en het verhaal over hoe je begon veegt 43 en 45 procent meteen weg, bij de cadeaubon-reel 80 procent.",
  "De eerste seconden van de video beslissen, niet de tekst. De oprit-reel van 23 november haalde met precies dezelfde caption ruim tien keer zoveel weergaven als die van 28 november.",
  "Vakwerk met een fout erin (“geen tijd voor de trilplaat?”, “machine wil niet starten”) doet het beter dan een aanbieding.",
  "Bijna niemand deelt of bewaart nog. Een lijstje dat mensen willen bewaren, zoals de voorjaarschecklist, ontbreekt.",
]

export const FILMEN: { week: string; items: { wat: string; hoe: string; vorm: Soort }[]; tijd: string } = {
  week: "30 december tot en met 10 januari",
  items: [
    { vorm: "Reel", wat: "Nog een baan van een hovenier", hoe: "Vervolg op je reel van 21 december: weer jij in beeld, met een rol die nog ontbrak. Vraag onderaan welke de volgende moet zijn." },
    { vorm: "Reel", wat: "De fout onder de klinkers", hoe: "In de eerste twee seconden de verzakte of scheve klinkers in beeld, daarna wat jij anders doet." },
    { vorm: "Reel", wat: "Wordt jouw vijver in het voorjaar groen?", hoe: "Dertig seconden recht in de camera, met het DM-woord VOORJAAR." },
    { vorm: "Carrousel", wat: "Voorjaarschecklist voor je vijver", hoe: "Een lijstje dat is gemaakt om te bewaren." },
  ],
  tijd: "Metricool schat woensdag tot vrijdag rond 10:00 en 18:00 als drukste uren.",
}

/** Hoeveel keer jouw gemiddelde een post haalde, reels en feedposts apart; hoogste eerst. */
export function uitschieters() {
  const gemiddeld = (reel: boolean) => {
    const a = POSTS.filter((x) => (x.soort === "Reel") === reel)
    return a.reduce((s, x) => s + x.weergaven, 0) / a.length
  }
  const per = { reel: gemiddeld(true), feed: gemiddeld(false) }
  return POSTS.map((post) => ({ post, keer: post.weergaven / (post.soort === "Reel" ? per.reel : per.feed) })).sort((a, b) => b.keer - a.keer)
}

export const keerTekst = (n: number) => `${n.toLocaleString("nl-NL", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} keer`

export const linkVan = (x: IgPost) => `https://www.instagram.com/${x.soort === "Reel" ? "reel" : "p"}/${x.code}/`
