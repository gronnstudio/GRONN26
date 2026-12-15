import type { Metadata } from "next"
import { LabBand, LabFotos, LabKop, LabLijst, LabRij, LabTekst } from "@/components/architect/lab"
import { Opkomst } from "@/components/landschap/opkomst"
import { NICK, ZITMUUR, type Beeld as BeeldData } from "@/components/landschap/beelden"
import { STAPPEN } from "@/components/landschap/voorpagina"
import "@/components/landschap/landschap.css"
import { OVER_MIJ } from "@/lib/data/teksten"
import { FOTOS, fotosVoor, type Foto as FotoData } from "@/lib/data/vijverrenovatie"

const MOESTUIN: FotoData = {
  src: "/studio/moestuin/M01.jpg",
  width: 600,
  height: 800,
  alt: "Nick gehurkt in de moestuin, lachend, met een handvol pas gerooide aardappels.",
  bijschrift: "In de moestuin.",
  en: { alt: "Nick crouching in the vegetable garden, laughing, with a handful of freshly dug potatoes.", bijschrift: "In the vegetable garden." },
}

// Na elke alinea één echte foto van Nick of zijn werk, passend bij wat er
// staat; de laatste korte alinea loopt zonder foto door naar het slot.
const VERHAAL_FOTOS: FotoData[] = [
  FOTOS.F01 as FotoData, // kijken naar licht, water en beplanting
  FOTOS.F11 as FotoData, // bouwen met de handen
  MOESTUIN, // buiten rust vinden
  fotosVoor("F09")[0], // zorgvuldig werken
  FOTOS.F10 as FotoData, // bodem, water en planten die bij de plek passen
  fotosVoor("F08")[1], // vaak ook modder
]
const eigen = (f: FotoData): BeeldData => ({ ...f, soort: f.src.includes("/studio/") ? "studio" : "project" })

// Studio als Uncode "About Lab" (Nick, 15 dec 2026: "Deze gebruiken voor
// about"): grote kop in het midden, portret naast een werkfoto, Nicks eigen
// tekst groot (letterlijk, de rest onder "Lees verder") die inkleurt bij
// scrollen, een brede sfeerband, zijn foto's als rij om door te vegen, de
// werkwijze als rijen. Geen groot slot: de voet vraagt al om kennis te maken. Bijschriften staan onder de
// foto, nooit erop.
export const metadata: Metadata = {
  title: "Over mij",
  description: OVER_MIJ[0].nl,
}

export default function Over() {
  const [eerste, tweede, ...rest] = OVER_MIJ
  return (
    <div className="ls">
      <Opkomst />
      <LabKop titel={{ nl: "Van ontwerp tot uitvoering: één aanspreekpunt.", en: "From design to build: one point of contact." }} />
      <LabFotos smal={NICK} breed={eigen(FOTOS.F11 as FotoData)} />
      <LabTekst alineas={[eerste, tweede]} meer={rest} />
      <LabBand beeld={ZITMUUR} />
      <LabRij
        label={{ nl: "Buiten", en: "Outside" }}
        items={VERHAAL_FOTOS.map((f) => ({ beeld: eigen(f), naam: f.bijschrift ? (f.en?.bijschrift ? { nl: f.bijschrift, en: f.en.bijschrift } : f.bijschrift) : undefined }))}
      />
      <LabLijst id="werkwijze" kop={{ nl: "Zo werk ik", en: "How I work" }} rijen={STAPPEN} />
    </div>
  )
}
