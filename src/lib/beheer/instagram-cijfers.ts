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
}

export const STAND = "2026-12-13"

export const VOLGERS: { datum: string; aantal: number }[] = [
  { datum: "2026-10-29", aantal: 17 },
  { datum: "2026-11-01", aantal: 23 },
  { datum: "2026-11-09", aantal: 27 },
  { datum: "2026-11-22", aantal: 41 },
  { datum: "2026-11-28", aantal: 52 },
  { datum: "2026-12-12", aantal: 64 },
]

const r = (datum: string, code: string, hook: string, weergaven: number, likes: number, reacties = 0, bewaard = 0, gedeeld = 0): IgPost =>
  ({ datum, soort: "Reel", code, hook, weergaven, likes, reacties, bewaard, gedeeld })
const p = (soort: Soort, datum: string, code: string, hook: string, weergaven: number, likes: number, reacties = 0, bewaard = 0, gedeeld = 0): IgPost =>
  ({ datum, soort, code, hook, weergaven, likes, reacties, bewaard, gedeeld })

export const POSTS: IgPost[] = [
  p("Foto", "2026-12-06", "DgnEKxruC-g", "Waar zit die Ø eigenlijk op je toetsenbord? Laat maar.", 93, 2, 1),
  r("2026-12-04", "DgiSPBHu_p1", "Geen tijd voor de trilplaat? Dan heb je straks vast tijd om het opnieuw te leggen.", 548, 7),
  r("2026-12-04", "DgiRlD-OEZm", "Wil je een terras dat op een parkeerplaats lijkt? Leg dan vooral alles in één kleur.", 181, 3, 1),
  r("2026-12-04", "DghUaGDOTXR", "Deze kerst geef je alvast een stukje voorjaar.", 144, 3, 0, 0, 1),
  r("2026-12-02", "DgdaB-hhBty", "Welke kant is mens, en welke kant is landschap?", 48, 0),
  r("2026-11-28", "DgTDz1hPtUZ", "Je ziet het niet, maar dit is het belangrijkste deel van je oprit", 300, 2),
  r("2026-11-28", "DgS12CkBWgB", "Als je machine niet wil starten…", 654, 11, 0, 1, 1),
  r("2026-11-28", "DgSQ3z8os75", "Als je doet waar je van houdt, voelt een zaterdag in de modder niet als werk", 1065, 16, 2, 1),
  p("Carrousel", "2026-11-28", "DgTAIDfFdA6", "Je oprit zakt niet zomaar", 126, 2),
  r("2026-11-23", "DgGGrtIh_BG", "Je ziet het niet, maar dit is het belangrijkste deel van je oprit", 3306, 18, 2, 2, 2),
  r("2026-11-23", "DgE-0I0unQt", "Eerst groen tanken. Dan 77 m² klinkers", 162, 2),
  p("Carrousel", "2026-11-20", "Df91gbYDvzl", "Je schutting rot weg. Deze niet. Nooit.", 128, 4),
  p("Foto", "2026-11-20", "Df904HLuiEP", "Eén dag zon, en die heb ik goed gebruikt", 218, 7, 1),
  r("2026-11-17", "Df2hbqUhwa2", "Worteldoek is voor mensen die niet begrijpen hoe een bodem werkt!", 222, 6),
  r("2026-11-09", "Dfh-N8KOFX5", "POV: je loopt een uur door een betoverd bos in Arcen.", 116, 3),
  p("Carrousel", "2026-11-07", "DfdGrV0FTrh", "Deze laarzen hebben nog nooit klei gezien. Dat verandert maandag.", 117, 4),
  p("Carrousel", "2026-11-04", "DfU60NSjg9s", "Twee buren, één plan: van tuin naar parkeerplek", 146, 5, 1),
  p("Foto", "2026-10-30", "DfHlt9ViI-r", "Ruim je tuin deze herfst helemaal op? Dan haal je het eten van je bodem weg.", 144, 3),
  r("2026-10-27", "De_rJ1jueQ5", "Dit was gisteren nog een zandbak.", 221, 3),
  p("Carrousel", "2026-10-22", "De0HN3UF4cV", "Je hoeft je tuin niet op te ruimen om hem winterklaar te maken.", 222, 4, 2, 1, 1),
  p("Foto", "2026-10-22", "Dew-OiquJUD", "In maart wil iedereen tegelijk zijn vijver en tuin op orde hebben.", 120, 3),
  p("Carrousel", "2026-10-21", "Dew1PGJjpxF", "Vandaag gingen honderden websites op slot voor een beveiligingsupdate.", 246, 7),
  p("Foto", "2026-10-17", "Delm-hoOmuQ", "Je tuin hoort bij jouw leven te passen, niet andersom.", 78, 2, 1),
  p("Carrousel", "2026-10-17", "DelmEESDnAu", "Een tuin moet passen bij wie er woont.", 150, 3),
  p("Carrousel", "2026-10-10", "DeUrVVAjvMQ", "Zo krijg je een vijver of tuin met een vaste prijs, in vier stappen.", 178, 7),
  p("Carrousel", "2026-10-10", "DeUqIP1DsC_", "Van een vijver onder een net naar één levend watersysteem.", 179, 8),
  p("Foto", "2026-10-10", "DeUpu4huID5", "Waarom een hovenier eerst naar jou kijkt, en dan pas naar je tuin.", 122, 7, 1),
  r("2026-10-08", "DeOt_Aou7Zg", "Ik heb deze tuin zelf aangelegd. Vandaag heb ik hem platgegooid.", 413, 11),
  p("Carrousel", "2026-10-08", "DePg1tKjqC5", "School’s out. Excavator’s on.", 261, 8, 1),
]

export const LESSEN: string[] = [
  "De eerste seconden van de video beslissen, niet de tekst. De oprit-reel van 23 november haalde met precies dezelfde caption ruim tien keer zoveel weergaven als die van 28 november.",
  "Jouw eigen verhaal werkt. De reel over hoe je zonder bedrijf, machine en rijbewijs begon is je op één na best bekeken reel en kreeg de meeste likes.",
  "Vakwerk met een fout erin (“geen tijd voor de trilplaat?”, “machine wil niet starten”) doet het beter dan een aanbieding. De cadeaubon-reel bleef laag.",
  "Bijna niemand deelt of bewaart nog. Een lijstje dat mensen willen bewaren, zoals de voorjaarschecklist, ontbreekt.",
]

export const FILMEN = {
  week: "14 tot en met 20 december",
  items: [
    { wat: "Reel, oprit-formule", hoe: "In de eerste twee seconden de fout in beeld (verzakte of scheve klinkers), daarna wat jij anders doet. De laatste meters in Beek zijn een goede kans." },
    { wat: "Reel, jij aan het woord", hoe: "Dertig seconden recht in de camera over één ding uit je eigen weg, zonder aanbod erin." },
    { wat: "Reel, voorjaar", hoe: "“Wordt jouw vijver of tuin in het voorjaar groen?” met DM-woord VOORJAAR." },
    { wat: "Carrousel", hoe: "De voorjaarschecklist, gemaakt om te bewaren." },
  ],
  tijd: "Metricool schat woensdag tot vrijdag rond 10:00 en 18:00 als drukste uren. Je post nu rond 19:30; probeer twee weken 18:00.",
}

export const linkVan = (x: IgPost) => `https://www.instagram.com/${x.soort === "Reel" ? "reel" : "p"}/${x.code}/`
