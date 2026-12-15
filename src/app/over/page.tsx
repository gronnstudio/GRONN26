import type { Metadata } from "next"
import { T } from "@/components/taal"
import { ArchBlok, ArchGalerij, ArchIntro, ArchOpening, ArchStappen } from "@/components/architect/architect"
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

// Studio als Uncode "Creative Architect" (Nick, 13 dec 2026): een sfeerbeeld
// over de hele breedte met de kop, dan het portret klein naast Nicks eigen
// tekst (letterlijk, de rest onder "Lees verder"), zijn foto's als losse
// galerij en de werkwijze in een donker blok. Bijschriften staan onder de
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
      <ArchOpening
        beeld={ZITMUUR}
        titel={{ nl: "Van ontwerp tot uitvoering: één aanspreekpunt.", en: "From design to build: one point of contact." }}
        zin={<T t={{ nl: "Hovenier en ecologisch ontwerper, in Stein en omgeving", en: "Gardener and ecological designer, in and around Stein" }} />}
      />
      <ArchIntro beeld={NICK} alineas={[eerste, tweede]} meer={rest} />

      <ArchGalerij
        woord={{ nl: "Buiten", en: "Outside" }}
        items={VERHAAL_FOTOS.map((f) => ({ beeld: eigen(f), naam: f.bijschrift ? (f.en?.bijschrift ? { nl: f.bijschrift, en: f.en.bijschrift } : f.bijschrift) : undefined }))}
      />

      <ArchBlok id="werkwijze" donker label={{ nl: "Zo werk ik", en: "How I work" }} kop={{ nl: "Eerst kijken. Dan keuzes maken.", en: "First look. Then make choices." }}>
        <ArchStappen stappen={STAPPEN} />
      </ArchBlok>
    </div>
  )
}
