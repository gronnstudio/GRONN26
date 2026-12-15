import type { Foto } from "./vijverrenovatie"
import { SFEER } from "./sfeer"
import { ARCHIEF } from "./journaal-archief"
import { blokkenUit, leestijdVan } from "./journaal-tekst"

// Het Journaal, de blog (eigenaar, 21 okt 2026: "schrijf elke maand 2 blogs", "Blogs in
// eigen menu"). Praktische stukken bij het seizoen, alleen in het Nederlands,
// alleen met eigen foto's (of geen foto). Een stuk komt hier pas bij als
// Nick de tekst heeft goedgekeurd. De oudere stukken staan in
// journaal-archief.ts. Nieuwste bovenaan.

export type Blok =
  | { soort: "alinea"; tekst: string }
  | { soort: "kop"; tekst: string }
  | { soort: "lijst"; regels: string[] }
  | { soort: "foto"; foto: Foto }

// Kennis per thema, niet per datum (eigenaar, 22 okt 2026, uit de VHG-lessen:
// "4, doen! meteen!"). Seizoen is voor stukken die over de hele tuin in een
// bepaalde tijd van het jaar gaan.
export const THEMAS = ["Vijver", "Tuin", "Seizoen"] as const
export type Thema = (typeof THEMAS)[number]

export type Stuk = {
  slug: string
  titel: string
  /** Voor zoekmachines en de lijst, rond 155 tekens. */
  beschrijving: string
  /** ISO-datum van publicatie. */
  datum: string
  leestijd: number
  /** Het thema: rubriek boven de titel en de groep op /journaal. */
  rubriek: Thema
  /** De foto voor de lijst en voor delen; zonder eigen foto blijft het een tekststuk. */
  beeld?: Foto
  blokken: Blok[]
  /** Bronnen in APA-stijl (eigenaar, 22 okt 2026), onder het stuk. */
  bronnen?: string[]
}

const BLADNET: Foto = {
  src: "/blog/vijver-onder-bladnet.jpg",
  width: 675,
  height: 1200,
  alt: "Een vijver met goudvissen onder een bladnet, vastgezet met houten paaltjes langs de natuurstenen rand",
  bijschrift: "Het net staat er al, vóór de bladval.",
}

const WATERVAL: Foto = {
  src: "/blog/waterval-na-herfstbeurt.jpg",
  width: 1600,
  height: 1200,
  alt: "Een kleine waterval van natuursteen met mos, helder water, en ernaast een canna met rode bloemen",
  bijschrift: "Na de herfstbeurt: filter schoon, waterval weer helder.",
}

// Staat al op de projectpagina van de vijverrenovatie; eigen werk.
const NICK_TUSSEN_DE_PLANTEN: Foto = {
  src: "/projecten/vijverrenovatie/F09-2.jpg",
  width: 1000,
  height: 1333,
  alt: "Nick Peters lachend tussen de oeverplanten, aan het werk in de vijver",
  bijschrift: "Aan het werk tussen de oeverplanten.",
}

const EGEL_DICHTBIJ: Foto = {
  src: "/blog/egel-close.jpg",
  width: 1600,
  height: 1200,
  alt: "Een egel van dichtbij op een betonnen rand, 's avonds, met een hand op de achtergrond",
  bijschrift: "Een egel op zijn avondronde.",
}

const EGEL_OP_DE_RAND: Foto = {
  src: "/blog/egel-op-de-stoeprand.jpg",
  width: 1600,
  height: 1200,
  alt: "Een egel op een betonnen rand langs een pad, 's avonds, met struiken en een lantaarn op de achtergrond",
  bijschrift: "Egels lopen elke nacht een flink stuk, langs paden en door tuinen.",
}

// Nicks eigen foto's (2 nov 2026), verkleind en zonder metadata.
const EGEL = `
In november wordt het stil in de tuin. Ook de egel trekt zich terug: als het kouder wordt, zoekt hij een plek voor zijn winterslaap, die meestal tot in maart of april duurt. Dat lukt alleen als hij genoeg reserves heeft en een veilige plek vindt. Precies daar kan je tuin het verschil maken.

## De egel heeft het moeilijk

De egel gaat hard achteruit. In oktober 2024 zette de IUCN, de internationale organisatie achter de Rode Lijst, de Europese egel op de lijst als gevoelig (Near Threatened) (Mammal Society, 2024). De grootste oorzaken liggen dichtbij huis: tuinen die zijn dichtgezet met schuttingen, verharding, verkeer en minder insecten om te eten.

Het goede nieuws: een egel heeft een groot gebied nodig, en dat bestaat voor een groot deel uit tuinen. Wat jij in je tuin doet, telt dus echt mee.

## 1. Maak een doorgang

Een egel loopt in één nacht door heel wat tuinen op zoek naar eten. Een dichte schutting of muur is voor hem het einde van de wereld. Maak onderaan een opening van ongeveer 13 bij 13 centimeter (Hedgehog Street, z.d.). Groot genoeg voor een egel, te klein voor de meeste katten en honden. Vraag je buren om hetzelfde te doen; zo ontstaat er een egelroute door de straat.

## 2. Laat een rommelhoek liggen

Een egel slaapt het liefst onder een hoop blad, takken of snoeiafval, onder een struik of tegen de heg. Laat zo'n hoop deze winter liggen en ruim hem pas op als het in april warm is. Kijk altijd eerst voorzichtig voordat je met een riek of schop in een hoop prikt.

Blad laten liggen in de borders helpt ook: daar leven de kevers, regenwormen en rupsen waar de egel van eet.

## 3. Een vijver met een uitstapje

Egels kunnen zwemmen, maar uit een vijver met steile randen komen ze niet meer. Zorg dat er aan minstens één kant een flauwe oever is, of leg een plank of een paar stenen als trapje. Dat helpt ook andere dieren die komen drinken. Ligt er een bladnet over de vijver? Laat een opening bij de oever, zodat een egel er niet onder vast komt te zitten.

## 4. Pas op met machines

- Robotmaaiers zijn voor egels gevaarlijk, vooral als ze 's avonds of 's nachts maaien. Laat de maaier alleen overdag rijden.
- Bladblazers en bosmaaiers raken egels die in een hoop blad of lang gras slapen. Kijk eerst, of gebruik een hark.
- Gaten en putten: dek kelderputten en afvoerkolken af, en laat geen netten slap op de grond liggen.

## 5. Geen gif

Slakkenkorrels en insectengif doden niet alleen slakken en luizen, maar ook het eten van de egel, en soms de egel zelf. Een tuin met egels heeft minder slakken; laat het werk aan hem over.

## Bijvoeren: wel water, geen melk

Een schaaltje water helpt, zeker in een droge periode. Geef nooit melk: egels kunnen er niet tegen. Wil je in de herfst bijvoeren, gebruik dan kattenvoer of speciaal egelvoer, geen brood.

## Een egel overdag?

Een egel die je overdag ziet rondlopen, of een heel kleine egel laat in de herfst, heeft vaak hulp nodig. Pak hem met handschoenen op, zet hem in een doos met een handdoek en bel een egelopvang.

## Hulp bij een egelvriendelijke tuin

Ik maak tuinen in Stein en omgeving die goed zijn voor mens en dier: met doorgangen in de schutting, een vijver met een flauwe rand, een rommelhoek die er mooi uitziet en planten die insecten aantrekken. Met een vaste prijs vooraf. Stuur een foto van je tuin via WhatsApp naar 06 181 180 14, dan kijk ik mee.
`

function pad(naam: string, alt: string, bijschrift: string): Foto {
  return { src: `/blog/${naam}.jpg`, width: 1200, height: 1600, alt, bijschrift }
}

// Nicks eigen foto's (Kasteelpark Elsloo, namen bevestigd 3 nov 2026),
// verkleind en zonder metadata.
const PADDENSTOEL_FOTO: Record<string, Foto> = {
  "kleine paddenstoelen in de border": pad("kleine-paddenstoelen-in-border", "Twee kleine bruine paddenstoelen tussen kluiten aarde, van onderen gefotografeerd", "Kleine paddenstoelen in kale aarde: de bodem leeft."),
  "zwavelzwam aan de stamvoet": pad("zwavelzwam-aan-stamvoet", "Een grote oranje-gele zwavelzwam aan de voet van een boom, tussen struiken", "Zwavelzwam aan de voet van een boom in Kasteelpark Elsloo."),
  "honingzwam op een stronk": pad("honingzwam-op-stronk", "Honderden honingkleurige paddenstoelen in trossen op een omgevallen stronk in het bos", "Honingzwam op een stronk in Kasteelpark Elsloo."),
  "oesterzwam op een stam": pad("oesterzwam-op-stam", "Een grote lichte oesterzwam aan de stam van een boom, met klimop ernaast", "Oesterzwam op een stam in Kasteelpark Elsloo."),
}

const PADDENSTOEL_OMSLAG = pad("paddenstoelen-op-mos", "Twee bruine paddenstoelen op een bemoste stam, met herfstblad op de voorgrond", "Paddenstoelen op mos in Kasteelpark Elsloo.")

// [foto: naam] in de tekst wordt een fotoblok.
function metFotos(tekst: string): Blok[] {
  return tekst.split(/\n*\[foto: ([^\]]+)\]\n*/).flatMap((deel, i) =>
    i % 2 ? [{ soort: "foto" as const, foto: PADDENSTOEL_FOTO[deel] }] : deel.trim() ? blokkenUit(deel.trim()) : [],
  )
}

const PADDENSTOELEN = `November is de maand van de paddenstoelen. Na een paar natte weken staan ze ineens overal: tussen het mos, in de border, op een oude stronk. Veel mensen schrikken ervan en willen ze zo snel mogelijk weg. Meestal is dat niet nodig. Een paddenstoel is het zichtbare stukje van een schimmel die al jaren onder de grond aan het werk is.

## Wat een paddenstoel eigenlijk is

De paddenstoel zelf is alleen de vrucht. De echte schimmel is een netwerk van dunne draden in de grond, in blad of in hout. Die draden breken dood materiaal af en maken er weer voeding van voor je planten. Veel schimmels werken ook samen met de wortels van bomen en struiken: ze brengen water en voeding aan, en krijgen daar suiker voor terug.

Zie je paddenstoelen in je border of gazon, dan zegt dat vooral: hier leeft de bodem.

[foto: kleine paddenstoelen in de border]

## Laat ze gewoon staan

Paddenstoelen in gras en borders doen je planten geen kwaad. Na een paar dagen tot een week zijn ze vanzelf weer weg. Wegmaaien of uittrekken helpt niet, want de schimmel zit in de grond en komt volgend jaar gewoon terug. Wil je ze toch weg, harken dan alleen de paddenstoelen zelf. Laat de grond met rust.

Een paar dingen om op te letten:

- Eet nooit een paddenstoel uit je tuin. Veel soorten lijken op elkaar en sommige zijn erg giftig.
- Heb je kleine kinderen of een hond die alles in de bek neemt, haal ze dan weg zodra je ze ziet.
- Gooi ze bij het gft-afval, niet op de composthoop als je twijfelt wat het is.

## Wanneer een paddenstoel wél iets zegt

Er is één plek waar je beter even goed kijkt: aan of rond de voet van een levende boom. Sommige schimmels leven niet van dood hout, maar van een boom die nog leeft.

[foto: zwavelzwam aan de stamvoet]

Grote oranje of gele plaatzwammen aan een stam, zoals op deze foto, zijn vaak een teken van rot in het hout. Je ziet het van buiten pas laat. Staat zo'n boom dicht bij je huis, een pad of een speelplek, laat dan een boomverzorger kijken of hij nog stevig staat.

[foto: honingzwam op een stronk]

De honingzwam is de bekendste boosdoener. Hij komt in de herfst in grote trossen op stronken en rond de voet van bomen en struiken. Onder de grond verspreidt hij zich met zwarte draden die op schoenveters lijken, en zo kan hij van een oude stronk naar een gezonde haag of boom kruipen. Zie je trossen honingkleurige paddenstoelen, witte schimmel onder de schors of die zwarte veters in de grond, dan is het verstandig om de stronk en de grote wortels weg te halen.

## Dood hout is ook goed

Een oude stronk of een stapel takken in een hoek van de tuin is een feest voor schimmels, kevers en egels. Ligt hij niet tegen een gezonde haag of boom aan, laat hem dan liggen. Het is een van de makkelijkste manieren om je tuin levendiger te maken.

[foto: oesterzwam op een stam]

## Kort samengevat

- Paddenstoelen in gras en border: laten staan, ze zijn een teken van een gezonde bodem.
- Niet eten, en weghalen als kinderen of huisdieren erbij kunnen.
- Grote zwammen aan een levende boom: laat een boomverzorger kijken.
- Trossen paddenstoelen op een stronk naast je haag: stronk en wortels eruit.

Twijfel je over een boom of een stronk in je tuin? Stuur me een foto via WhatsApp, dan kijk ik even mee. Moet er iets gebeuren, dan krijg je vooraf een vaste prijs.`

// Winter: foto van Pexels (Onkel Ramirez), gekozen door Nick (21 nov 2026).
// Geen label en geen bijschrift (Nick, 14 nov 2026).
const WINTER_BORDER: Foto = {
  src: "/blog/winter-border-berijpt.jpg",
  width: 1064,
  height: 1600,
  alt: "Een tuin in de winter met berijpte siergrassen en bomen die zijn blijven staan",
}

const WINTER = `Veel mensen ruimen in november en december hun tuin flink op. Alles wat bruin is gaat eraf, de border wordt kaal geknipt en de groene container zit vol. Het ziet er netjes uit. Maar met dat snoeiafval verdwijnt ook een groot deel van wat er in je tuin leeft.

## Waarom je beter wacht met opruimen

De meeste vlinders gaan de winter niet door als vlinder, maar als ei, rups of pop. Die zitten op plekken die je in de herfst juist weghaalt: in holle stengels, in dorre bladeren, in oude zaadhoofden en tussen takken. Lieveheersbeestjes, wilde bijen en spinnen doen hetzelfde. Knip je alles af en gooi je het in de container, dan gooi je ze mee weg.

Een tuin die wat ruiger de winter in gaat, staat in het voorjaar sneller vol leven. En er is nog een voordeel: oude stengels en blad beschermen de wortels van je vaste planten tegen vorst.

## Wat je laat staan

- Vaste planten met stevige stengels. Denk aan zonnehoed, hemelsleutel, kattenstaart, verbena en siergrassen. Ze blijven rechtop staan en zien er met rijp erop prachtig uit.
- Zaadhoofden. Puttertjes, mezen en mussen eten in de winter de zaden uit kaardebollen, zonnebloemen en zonnehoed.
- Holle stengels. Laat een deel van de stengels staan tot halverwege april. Wilde bijen en andere insecten overwinteren erin of gebruiken ze in het voorjaar als nestplek.
- Blad onder struiken en in de border. Dat wordt vanzelf humus. Daar schreef ik eerder een apart stuk over.
- Een takkenhoop of een oude stronk in een rustige hoek. Daar schuilen egels, kikkers en kevers.

## Wat je wel snoeit of weghaalt

Ruiger betekent niet dat je niets doet. Dit kun je gewoon aanpakken:

- Planten die over het pad of de oprit hangen. Daar wil je niet langs strijken als het nat is.
- Zieke of beschimmelde planten. Haal die weg en gooi ze in de container, niet op de composthoop.
- Planten die al plat liggen en rotten. Die beschermen niets meer en kunnen het gras eronder verstikken.
- Blad op het gazon en op je vijver. Op het gras wordt het een bruine plek, in de vijver gaat het rotten. Hark het van het gras en leg het in de border.

## Wanneer ruim je dan wel op?

Wacht tot het voorjaar echt begint. Een goede vuistregel is: als het een paar weken achter elkaar overdag boven de tien graden is, meestal in maart of begin april. Dan zijn de meeste insecten wakker en vertrokken.

Doe het in stappen. Knip niet de hele border in één keer af, maar begin met de helft en doe de rest twee weken later. Gooi het snoeisel niet meteen weg, maar leg het een paar weken op een hoop in een hoek van de tuin. Zo kan wat er nog in zit alsnog wegkruipen.

## En de vijver?

Rond de vijver geldt hetzelfde. Laat de oeverplanten en het riet aan de rand staan tot het voorjaar. Holle stengels van riet en lisdodde laten bovendien wat lucht in het water als de vijver dichtvriest. Haal alleen weg wat in het water hangt en daar ligt te rotten.

## Kort samengevat

- Laat stevige stengels, zaadhoofden en blad in de border staan.
- Haal weg wat in de weg hangt, ziek is of plat ligt te rotten.
- Ruim op in maart of april, in stappen, en laat het snoeisel eerst even liggen.

Wil je dat ik je tuin in het voorjaar in één keer goed opruim en klaarmaak voor het nieuwe seizoen? Stuur me een foto via WhatsApp. Je krijgt vooraf een vaste prijs.`

const VOGELS_ROODBORST: Foto = {
  src: "/blog/roodborst-in-de-winter.jpg",
  width: 1600,
  height: 1067,
  alt: "Een roodborst tussen besneeuwde takken in een tuin",
}

const VOGELS = `In december wordt het stil in de tuin. Insecten zijn weg, de bodem is koud en soms bevroren. Juist dan zie je de vogels het best: mezen in de haag, een merel die onder de struiken in het blad woelt, een roodborst die op een paaltje zit te kijken. Voor hen is de winter de zwaarste tijd van het jaar.

Een koude nacht kost een kleine vogel veel energie. Bij strenge vorst kan een vogel in één nacht wel tien procent van zijn lichaamsgewicht verliezen (NOS, 2021). Wie de volgende dag niet snel eten vindt, raakt uitgeput. Je kunt daar in je eigen tuin echt iets aan doen.

## Begin bij de tuin zelf

Het beste vogelvoer groeit in je tuin. Een voederhuisje is fijn om naar te kijken, maar een tuin waar vogels zelf eten vinden helpt meer, en het hele jaar door. Vogelbescherming zegt het ook: richt je tuin zo in dat vogels er natuurlijk voedsel vinden, dan is bijvoeren geen noodzaak (BNNVARA Vroege Vogels, 2026).

Wat werkt:

- Struiken met bessen. Meidoorn, gelderse roos, lijsterbes, vuilboom en hulst houden hun bessen tot diep in de winter. Merels, lijsters en spreeuwen eten ze als er niets anders meer is.
- Zaadhoofden laten staan. Kaardebollen, zonnehoed en siergrassen zitten vol zaad. Ik schreef er vorige maand een apart stuk over: knip de border pas in het voorjaar af.
- Blad onder de struiken. Daaronder overwinteren insecten en wormen. Merels en roodborsten keren het blad om en vinden daar hun eten.
- Een dichte haag. Beschutting is net zo belangrijk als eten. In een haag van beuk, liguster of meidoorn schuilen vogels voor kou, wind en katten.

## Bijvoeren: doe het goed

Wil je toch bijvoeren, en dat is bij vorst of sneeuw zeker zinvol, let dan op een paar dingen.

- Kies goed voer. Zonnebloempitten, pinda's (ongezouten), vetbollen zonder netje en een appel die je doormidden snijdt. Merels en lijsters eten liever van de grond, mezen en vinken van een voedersilo.
- Geen brood. Het vult wel, maar er zit weinig in. Ook gezouten pinda's en etensresten horen niet op de voertafel.
- Kies biologisch voer als het kan. In 2024 werden in verschillende soorten vogelvoer resten van bestrijdingsmiddelen gevonden. Sindsdien bieden meer winkels biologisch voer aan (BNNVARA Vroege Vogels, 2026).
- Houd het schoon. Dit wordt het vaakst vergeten. Op een vieze voerplek verspreiden ziektes zich snel, zoals "het geel" bij groenlingen. Ruim oud voer op, zoals papperige vetbollen en kiemende zaden. Maak de voerplek vaak schoon en zet hem af en toe op een andere plek in de tuin (BNNVARA Vroege Vogels, 2026).
- Hang hem veilig. Ergens waar een kat niet ongezien kan komen, met een struik of boom in de buurt waar vogels snel naartoe kunnen vluchten.

Ben je met bijvoeren begonnen, ga er dan mee door zolang het koud is. Vogels gaan op je voerplek rekenen.

## Vergeet het water niet

Ook in de winter hebben vogels water nodig, om te drinken en om hun veren schoon te houden. Een schoon verenkleed houdt ze warm. Bij lichte vorst kun je gewoon vers water in een ondiepe schaal zetten. Het water rolt van de ingevette veren, dus badderende vogels vriezen niet vast. Doe er nooit zout of suiker in (BNNVARA Vroege Vogels, 2022).

Heb je een vijver? Houd dan een stukje van de rand ondiep, met een paar stenen of een plank waar vogels kunnen landen. Zo'n ondiepe oever is het hele jaar een drinkplek.

## Kort samengevat

- Plant struiken met bessen en laat zaadhoofden en blad liggen.
- Zorg voor beschutting: een dichte haag of struikenrand.
- Voer bij vorst bij met goed voer, en houd de voerplek schoon.
- Zet een schaal met vers water neer, zonder zout of suiker.

Wil je een border of haag die vogels de hele winter eten en beschutting geeft? Ik plant inheemse beplanting, planten inbegrepen, met een vaste prijs vooraf. Wat het kost staat op gronn.studio/prijzen. Stuur me een foto van je tuin via WhatsApp, dan kijk ik wat er kan.`

const RECENT: Stuk[] = [
  {
    slug: "vogels-in-de-winter",
    titel: "Vogels in je tuin in de winter: zo help je ze echt",
    beschrijving: "Een voederhuisje helpt, maar een tuin vol bessen, beschutting en water helpt meer. Zo help je tuinvogels de winter door, zonder dat de voerplek een ziektehaard wordt.",
    datum: "2026-12-15",
    rubriek: "Seizoen",
    leestijd: leestijdVan(VOGELS),
    beeld: VOGELS_ROODBORST,
    blokken: blokkenUit(VOGELS),
    bronnen: [
      "BNNVARA Vroege Vogels. (2022, 20 december). Water geven aan vogels in de winter | Tuintip. https://www.bnnvara.nl/vroegevogels/artikelen/tip-water-geven-in-de-winter",
      "BNNVARA Vroege Vogels. (2026, 17 januari). Verantwoord vogels voeren, zonder gif en ziektes. https://www.bnnvara.nl/vroegevogels/artikelen/verantwoord-vogels-voeren-zonder-gif-en-ziektes",
      "NOS. (2021, 9 februari). Help de tuinvogels een handje, 'zodat we in het voorjaar nog iets te zien hebben'. https://nos.nl/artikel/2367951-help-de-tuinvogels-een-handje-zodat-we-in-het-voorjaar-nog-iets-te-zien-hebben",
    ],
  },
  {
    slug: "tuin-in-de-winter",
    titel: "Je tuin in de winter: wat je laat staan en wat je wel snoeit",
    beschrijving: "Een kale tuin in de winter lijkt netjes, maar hij is leeg. Zo kies je wat je laat staan, wat je wel snoeit en wanneer je in het voorjaar opruimt.",
    datum: "2026-11-21",
    rubriek: "Seizoen",
    leestijd: leestijdVan(WINTER),
    beeld: WINTER_BORDER,
    blokken: blokkenUit(WINTER),
    bronnen: [
      "BNNVARA Vroege Vogels. (2014, 6 november). Tip: Help de vlinder door de winter. https://www.bnnvara.nl/vroegevogels/artikelen/tip-help-de-vlinder-door-de-winter",
      "NOS. (2024, 6 augustus). Wat jij kunt doen voor meer fladderende vlinders in je tuin, of op je balkon. https://nos.nl/artikel/2532039-wat-jij-kunt-doen-voor-meer-fladderende-vlinders-in-je-tuin-of-op-je-balkon",
    ],
  },
  {
    slug: "paddenstoelen-in-de-tuin",
    titel: "Paddenstoelen in je tuin: goed teken of reden tot zorg?",
    beschrijving: "Na een natte herfst schieten overal paddenstoelen op. Meestal betekent dat een gezonde bodem. Soms vertelt een paddenstoel je dat een boom ziek is.",
    datum: "2026-11-03",
    rubriek: "Seizoen",
    leestijd: leestijdVan(PADDENSTOELEN),
    beeld: PADDENSTOEL_OMSLAG,
    blokken: metFotos(PADDENSTOELEN),
    bronnen: [
      "BNNVARA Vroege Vogels. (z.d.). Tip: paddestoelen in je tuin. https://www.bnnvara.nl/vroegevogels/artikelen/tip-paddestoelen-in-je-tuin",
      "Royal Horticultural Society. (z.d.). Honey fungus. https://www.rhs.org.uk/disease/honey-fungus",
    ],
  },
  {
    slug: "egelvriendelijke-tuin",
    titel: "Een egelvriendelijke tuin: zo help je de egel de winter door",
    beschrijving: "Egels gaan in november in winterslaap en hebben het moeilijk. Een gat in de schutting, een bladhoop en een veilige vijverrand helpen ze de winter door.",
    datum: "2026-11-02",
    rubriek: "Tuin",
    leestijd: leestijdVan(EGEL),
    beeld: EGEL_DICHTBIJ,
    // de tweede foto na "Maak een doorgang"
    blokken: [...blokkenUit(EGEL.split("## 2.")[0]), { soort: "foto", foto: EGEL_OP_DE_RAND }, ...blokkenUit("## 2." + EGEL.split("## 2.")[1])],
    bronnen: [
      "Hedgehog Street. (z.d.). Link your garden. https://www.hedgehogstreet.org/help-hedgehogs/link-your-garden/",
      "Mammal Society. (2024). Breaking: European hedgehog listed as Near Threatened on IUCN Red List. https://mammal.org.uk/press-hub/breaking-european-hedgehog-listed-as-near-threatened-on-iucn-red-listnbsp",
    ],
  },
  {
    slug: "levende-tuin",
    titel: "Werken mét de natuur: wat een levende tuin is",
    beschrijving:
      "Een tuin die leeft, kost minder werk. Wat een levende tuin is, waarom bodem, water en planten samen horen, en hoe je begint.",
    datum: "2026-10-22",
    leestijd: 5,
    rubriek: "Tuin",
    beeld: NICK_TUSSEN_DE_PLANTEN,
    blokken: [
      { soort: "alinea", tekst: "Veel tuinen worden aangelegd alsof ze een kamer zijn. Strak, af, en dan zo houden. Elk blad dat valt is rommel, elk onkruid een fout, elke regenbui een plas op het terras. Het resultaat is een tuin die je het hele jaar door moet bijhouden, want hij werkt tegen je in." },
      { soort: "alinea", tekst: "Ik werk liever andersom: met de natuur mee." },
      { soort: "kop", tekst: "Wat is een levende tuin?" },
      { soort: "alinea", tekst: "Branchevereniging VHG, de vereniging van hoveniers en groenbedrijven, gebruikt er een mooi woord voor: de levende tuin. Een tuin die \u201caan alle kanten en overal leeft\u201d, waar je van kunt genieten en zelfs van kunt eten, en waar vlinders en egels ook hun voedsel vinden (VHG, z.d.). Zo'n tuin is nooit helemaal af. Hij groeit mee." },
      { soort: "alinea", tekst: "Dat klinkt groot, maar het is vooral een manier van kijken. In een levende tuin doet elk onderdeel meer dan één ding." },
      { soort: "kop", tekst: "Bodem, water en planten als één geheel" },
      {
        soort: "lijst",
        regels: [
          "De bodem is geen ondergrond, maar het begin van alles. Een levende bodem met wormen, schimmels en humus houdt water vast in droge zomers en laat het weglopen bij een bui. Daarom laat ik blad liggen in de borders en gebruik ik compost in plaats van kunstmest.",
          "Water hoort in de tuin te blijven. Regenwater van het dak kan een vijver of een wadi voeden, in plaats van het riool in te gaan (VHG, z.d.). Een vijver met een natuurlijke rand trekt kikkers, libellen en vogels aan, en die eten weer de muggen en slakken.",
          "Planten kies je op de plek, niet andersom. Een plant die past bij de grond en de zon hoeft niet elke week water. Inheemse planten en bloeiers door het hele seizoen geven voedsel aan bijen en vlinders.",
        ],
      },
      { soort: "alinea", tekst: "Als die drie kloppen, regelt de tuin veel zelf. Minder gieten, minder spuiten, minder wieden." },
      { soort: "kop", tekst: "Wat het jou oplevert" },
      { soort: "alinea", tekst: "Een levende tuin is niet alleen goed voor de natuur. Hij is koeler op een hete dag, omdat planten en bodem water verdampen waar tegels warmte vasthouden. Hij voert regenwater af zonder dat je kelder onderloopt. En hij is mooier in elk seizoen, ook in de winter, met zaadhoofden en grassen die blijven staan." },
      { soort: "alinea", tekst: "Alle tuinen van Nederland samen zijn volgens VHG tien keer zo groot als Nationaal Park De Hoge Veluwe (VHG, z.d.). Wat je in je eigen tuin doet, telt dus echt mee." },
      { soort: "kop", tekst: "Hoe begin je?" },
      { soort: "alinea", tekst: "Je hoeft niet alles om te gooien. Drie stappen die in elke tuin passen:" },
      {
        soort: "lijst",
        regels: [
          "Laat één hoek met rust. Blad, takken, een stapel stenen. Een schuilplek voor egels en kevers.",
          "Haal een paar tegels weg. Elke vierkante meter grond in plaats van steen vangt regen op en geeft ruimte aan planten.",
          "Plant voor het hele jaar. Iets dat in het voorjaar bloeit, iets in de zomer en iets in de herfst. Dan is er altijd eten voor insecten.",
        ],
      },
      { soort: "kop", tekst: "Zo werk ik" },
      { soort: "alinea", tekst: "Bij elke tuin of vijver die ik aanleg in Stein en omgeving kijk ik eerst naar de bodem, het water en de plek, en pas daarna naar de planten. Zo maak ik een tuin die gezond blijft met weinig ingrijpen, met een vaste prijs vooraf. Wil je weten wat dat voor jouw tuin betekent? Plan een kennismaking of stuur een foto via WhatsApp naar 06 181 180 14." },
    ],
    bronnen: [
      "VHG. (z.d.). Handleiding De Levende Tuin [Handboek]. Branchevereniging VHG. https://maken.wikiwijs.nl/bestanden/744938/VHG%20Handleiding%20'De%20levende%20tuin'.pdf",
    ],
  },
  {
    slug: "vijver-winterklaar-maken",
    titel: "Je vijver winterklaar maken in Zuid-Limburg",
    beschrijving:
      "Stoppen met voeren, pomp hoger, bladnet erop, wak openhouden. Zo komt je vijver gezond de winter door. Vijveronderhoud in Stein en omgeving.",
    datum: "2026-10-21",
    leestijd: 4,
    rubriek: "Vijver",
    beeld: WATERVAL,
    blokken: [
      { soort: "alinea", tekst: "In Zuid-Limburg vriest het meestal later en korter dan in de rest van het land. Dat maakt het verleidelijk om de vijver nog even te laten. Maar het werk dat telt, gebeurt nu: vóór de bladval en vóór de eerste nachtvorst. Wat je in oktober en november goed doet, scheelt je in april een groene soep." },
      { soort: "alinea", tekst: "Dit zijn de vijf dingen die ik bij elke vijver in Stein en omgeving nakijk." },
      { soort: "kop", tekst: "1. Stop met voeren onder de 10 °C" },
      { soort: "alinea", tekst: "Vissen worden trager als het water afkoelt. Onder de 10 °C verteren ze bijna niets meer. Voer blijft in hun darmen zitten of zakt naar de bodem, rot daar en voedt in het voorjaar de algen." },
      { soort: "alinea", tekst: "Meet de temperatuur op zo'n 50 cm diepte, niet aan het oppervlak. Tussen 15 en 10 °C geef je weinig en licht verteerbaar voer. Onder 10 °C stop je, ook als de zon op een mooie novemberdag nog schijnt." },
      { soort: "kop", tekst: "2. Het bladnet erop, vóór het blad valt" },
      { soort: "alinea", tekst: "Blad dat in het water valt, zinkt, rot en wordt slib. Dat slib is voeding voor algen en kost in de winter zuurstof. Een bladnet vangt het op voordat het in het water komt." },
      { soort: "foto", foto: BLADNET },
      { soort: "alinea", tekst: "Span het net een eindje boven het water, zodat het niet doorzakt, en zet de randen om de 60 tot 80 cm vast. Haal het blad er om de week af. In december, als de bomen kaal zijn, gaat het net er weer af: dan heeft het zijn werk gedaan en wil je dat vogels en egels weer bij het water kunnen." },
      { soort: "kop", tekst: "3. Filter schoon, pomp hoger, UV-lamp uit" },
      { soort: "alinea", tekst: "Maak het filter nog één keer goed schoon zolang het water niet te koud is, en laat het daarna met rust. Het bodemleven in het filter heeft de winter nodig om op gang te blijven." },
      { soort: "alinea", tekst: "Zitten er vissen in de vijver, laat de pomp dan draaien, maar hang hem hoger: zo'n 30 cm onder het wateroppervlak. Onderin blijft dan een laag warmer water staan, en daar overwinteren je vissen. Zonder vissen mag de pomp uit en droog in de schuur." },
      { soort: "alinea", tekst: "De UV-lamp doet in de winter niets. Zet hem uit en berg hem droog op; dan gaat de lamp ook langer mee." },
      { soort: "kop", tekst: "4. Knip slim, niet alles" },
      { soort: "alinea", tekst: "Je oeverplanten worden bruin, maar niet alles hoeft weg." },
      {
        soort: "lijst",
        regels: [
          "Laten staan: riet, lisdodde en biezen. Hun holle stengels brengen zuurstof naar de bodem en houden een opening in het ijs, zodat gassen uit het water kunnen. Die knip je pas in het voorjaar.",
          "Wel knippen: zacht blad dat in het water hangt, zoals van waterlelies en moerasplanten. Dat rot snel. Knip het een handbreedte boven het water af.",
        ],
      },
      { soort: "alinea", tekst: "Wat boven de rand blijft staan, is in de winter een schuilplek voor insecten en kikkers. Een beetje rommel aan de rand is goed voor het leven in en om je vijver." },
      { soort: "kop", tekst: "5. Houd een wak open als het vriest" },
      { soort: "alinea", tekst: "Als de vijver helemaal dichtvriest, kunnen de gassen uit het water niet meer weg. Dat is gevaarlijker voor je vissen dan de kou zelf. Een ijsvrijhouder (een drijver van piepschuim of een kleine luchtpomp met uitstroomsteen) houdt een gat open." },
      { soort: "alinea", tekst: "Hak het ijs nooit open. De klappen geven drukgolven onder water die je vissen in hun winterrust stressen. Is het toch dichtgevroren, zet dan een pan heet water op het ijs en laat dat er langzaam een gat in smelten." },
      { soort: "foto", foto: WATERVAL },
      { soort: "kop", tekst: "Waarom het in Zuid-Limburg net anders is" },
      { soort: "alinea", tekst: "Hier vriest het vaak pas laat, en dan kort. Dat klinkt gunstig, maar het betekent ook dat veel vijvers in november nog warm genoeg zijn voor algen, terwijl het blad er al in ligt. Daarom is het net en het slib ruimen hier belangrijker dan het ijs. En omdat het weer snel omslaat, kun je beter vóór half november klaar zijn dan wachten op het weerbericht." },
      { soort: "kop", tekst: "Liever niet zelf?" },
      { soort: "alinea", tekst: "Ik maak vijvers winterklaar in Stein en omgeving, met een vaste prijs vooraf, inclusief btw:" },
      { soort: "lijst", regels: ["Basis: € 95", "Met bladnet ophalen: € 135", "Met ijsvrijhouder: € 150", "Alles: € 185"] },
      { soort: "alinea", tekst: "Stuur een foto van je vijver via WhatsApp naar 06 181 180 14, dan zeg ik wat je vijver nodig heeft." },
    ],
  },
]

export const STUKKEN: Stuk[] = [...RECENT, ...ARCHIEF].sort((a, b) => b.datum.localeCompare(a.datum))

export const stukMet = (slug: string) => STUKKEN.find((s) => s.slug === slug)

/** Het volgnummer, zoals een tijdschriftnummer: het eerste stuk is Nr. 01. */
export const nummer = (s: Stuk) => String(STUKKEN.length - STUKKEN.indexOf(s)).padStart(2, "0")

export const datumTekst = (d: string) => new Date(d).toLocaleDateString("nl-NL", { day: "numeric", month: "long", year: "numeric" })

/** "Herfst 2026": het seizoen van een datum, voor de kop van het Journaal. */
export function seizoen(d: string) {
  const t = new Date(d)
  const m = t.getMonth()
  const naam = m < 2 || m === 11 ? "Winter" : m < 5 ? "Lente" : m < 8 ? "Zomer" : "Herfst"
  return `${naam} ${t.getFullYear()}`
}

// Een stuk zonder eigen foto krijgt in de lijst een beeld bij zijn thema
// (eigenaar, 14 nov 2026: "fotos ontbreken"). Alleen in de lijst; het stuk
// zelf en het delen blijven bij de eigen foto.
const bp = (naam: string, alt: string): Foto => ({ src: `/borderpakketten/${naam}.jpg`, width: 1600, height: 1200, alt })
const sf = (naam: string, alt: string): Foto => ({ src: `/sfeer/${naam}.jpg`, width: 1600, height: 1200, alt })
const POOL: Record<Thema, Foto[]> = {
  Vijver: [SFEER.waterval, SFEER.koi, SFEER.beek, SFEER.bloemen, SFEER.blad, bp("vijverrand", "Een vijverrand vol planten")],
  Tuin: [bp("vlinderborder", "Een bloeiende border met zonnehoed en siergras"), bp("inheemse", "Een border met inheemse planten"), bp("droge-border", "Een droge border met grassen"), bp("eetbare-border", "Een eetbare border"), bp("schaduwborder", "Een schaduwborder met varens"), bp("witte-border", "Een border met witte bloemen")],
  Seizoen: [sf("weide-tegenlicht", "Een wilde weide in laag tegenlicht"), sf("grashalm", "Een grashalm van dichtbij"), bp("plukborder", "Een plukborder in bloei")],
}
export function beeldVan(s: Stuk): Foto {
  if (s.beeld) return s.beeld
  const zonder = STUKKEN.filter((x) => x.rubriek === s.rubriek && !x.beeld)
  const pool = POOL[s.rubriek]
  return pool[zonder.indexOf(s) % pool.length]
}
