import type { Metadata } from "next"
import { ArchOpening } from "@/components/architect/architect"
import { LabLijst, LabTekst, LabVerhaal } from "@/components/architect/lab"
import { T } from "@/components/taal"
import { Opkomst } from "@/components/landschap/opkomst"
import { NICK, NICK_WERK, ZITMUUR, type Beeld as BeeldData } from "@/components/landschap/beelden"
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
  FOTOS.F11 as FotoData, // bouwen met de handen (staat bovenaan; in het verhaal NICK_WERK)
  MOESTUIN, // buiten rust vinden
  fotosVoor("F09")[0], // zorgvuldig werken
  FOTOS.F10 as FotoData, // bodem, water en planten die bij de plek passen
  fotosVoor("F08")[1], // vaak ook modder
]
const eigen = (f: FotoData): BeeldData => ({ ...f, soort: f.src.includes("/studio/") ? "studio" : "project" })

// Studio in de architect-lijn van de hele site (Nick, 15 dec 2026: "De hele
// website 1 lijn!"), met de about-lab-elementen die passen: dezelfde opening
// als elke pagina, Nicks eerste zin groot die inkleurt bij scrollen, daarna de rest van zijn tekst
// (letterlijk) in korte stukken met kleine foto's om en om (geen "Lees verder",
// Nick 15 dec) en de werkwijze als rijen. Geen groot slot: de voet vraagt al om kennis te maken. Bijschriften staan onder de
// foto, nooit erop.
export const metadata: Metadata = {
  title: "Over mij",
  description: OVER_MIJ[0].nl,
}

export default function Over() {
  const [eerste, ...rest] = OVER_MIJ
  const naam = (f: FotoData) => (f.bijschrift ? (f.en?.bijschrift ? { nl: f.bijschrift, en: f.en.bijschrift } : f.bijschrift) : undefined)
  return (
    <div className="ls">
      <Opkomst />
      <ArchOpening
        beeld={ZITMUUR}
        titel={{ nl: "Van ontwerp tot uitvoering: één aanspreekpunt.", en: "From design to build: one point of contact." }}
        zin={<T t={{ nl: "Hovenier en ecologisch ontwerper, in Stein en omgeving", en: "Gardener and ecological designer, in and around Stein" }} />}
      />
      <LabTekst alineas={[eerste]} />
      <LabVerhaal stukken={rest.map((t, i) => ({ tekst: t, ...(i === 0 ? { beeld: NICK } : i === 1 ? { beeld: NICK_WERK } : VERHAAL_FOTOS[i] ? { beeld: eigen(VERHAAL_FOTOS[i]), naam: naam(VERHAAL_FOTOS[i]) } : {}) }))} />
      <LabLijst id="werkwijze" kop={{ nl: "Zo werk ik", en: "How I work" }} rijen={STAPPEN} />
    </div>
  )
}
