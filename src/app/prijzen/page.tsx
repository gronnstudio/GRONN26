import type { Metadata } from "next"
import Link from "next/link"
import { diensten } from "@/components/diensten/kies"
import { T } from "@/components/taal"
import { Pijl } from "@/components/pijl"
import { TelLink } from "@/components/handoff/klant"
import { ArchBlok, ArchIntro, ArchOpening, ArchPrijslijst } from "@/components/architect/architect"
import { NICK_WERK, VIJVER_TERRAS } from "@/components/landschap/beelden"
import { Opkomst } from "@/components/landschap/opkomst"
import "@/components/landschap/landschap.css"
import { dienstenSchema, ldJson } from "@/lib/schema"

// Eén prijspagina (Nick, 11 dec 2026: "Bouw 1 prijspagina en haal prijzen van
// andere pagina's af"). Alle dienstprijzen staan alleen hier; Vijvers, Tuinen,
// de voorpagina, het menu, het zoekvenster en de vragen verwijzen hierheen.
// Producten in de shop (borderpakketten, bodem, cadeaubon) houden hun prijs
// daar, want daar bestel je ze.
const GROEPEN = [
  {
    id: "vijvers",
    kop: { nl: "Vijvers", en: "Ponds" },
    zin: { nl: "Aanleggen, renoveren en het jaar rond onderhouden.", en: "Building, renovating and year-round care." },
    diensten: diensten("pond-survey", "water-systems", "pond-autumn-service", "leaf-net", "winterising", "maintenance-subscription"),
  },
  {
    id: "tuinen",
    kop: { nl: "Tuinen", en: "Gardens" },
    zin: { nl: "Van advies en ontwerp tot aanleg en beplanting.", en: "From advice and design to building and planting." },
    diensten: diensten("consultancy", "garden-design", "planting-habitat", "garden-transformation", "implementation"),
  },
]

const BESCHRIJVING =
  "Wat vijver- en tuinwerk van GRØNN Studio kost, op één pagina. Vaste prijzen waar het kan, vanaf-prijzen waar de plek de rest bepaalt. Alles inclusief btw."

export const metadata: Metadata = {
  title: "Prijzen",
  description: BESCHRIJVING,
  alternates: { canonical: "/prijzen" },
}

export default function PrijzenPagina() {
  return (
    <div className="ls">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: ldJson(dienstenSchema(GROEPEN.flatMap((g) => g.diensten), "/prijzen", true)) }}
      />
      <Opkomst />
      <ArchOpening
        beeld={VIJVER_TERRAS}
        titel={{ nl: "Wat het kost.", en: "What it costs." }}
        zin={<T t={{ nl: "Vaste prijzen vooraf, inclusief btw", en: "Fixed prices up front, VAT included" }} />}
      />
      <ArchIntro
        beeld={NICK_WERK}
        alineas={[
          { nl: BESCHRIJVING, en: "What pond and garden work by GRØNN Studio costs, on one page. Fixed prices where possible, starting prices where the site decides the rest. Everything including VAT." },
          { nl: "Wat niet blind te prijzen is, bekijk ik eerst ter plaatse. Daarna krijg je een vaste prijs, voordat er iets gebeurt.", en: "What can’t be priced blind, I look at on site first. Then you get a fixed price, before anything happens." },
        ]}
      >
        <TelLink href="/kennismaken" gebeurtenis="cta_kennismaken" plek="prijzen" className="ls-knop ls-knop-actie">
          <T t={{ nl: "Kennismaken", en: "Get in touch" }} /> <Pijl richting="ne" />
        </TelLink>
        <Link href="/shop" transitionTypes={["schuif"]} className="ca-link">
          <T t={{ nl: "Borderpakketten en cadeaubon in de shop", en: "Border packages and gift card in the shop" }} /> <Pijl richting="e" />
        </Link>
      </ArchIntro>

      {GROEPEN.map((g, i) => (
        <ArchBlok key={g.id} id={g.id} donker={i === 0} label={{ nl: "Prijzen", en: "Prices" }} kop={g.kop} zin={g.zin}>
          <ArchPrijslijst diensten={g.diensten} />
        </ArchBlok>
      ))}
    </div>
  )
}
