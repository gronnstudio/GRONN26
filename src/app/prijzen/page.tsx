import type { Metadata } from "next"
import Link from "next/link"
import { DienstKolommen, DienstRij } from "@/components/diensten/dienst-rij"
import { diensten } from "@/components/diensten/kies"
import { T } from "@/components/taal"
import { Pijl } from "@/components/pijl"
import { TelLink } from "@/components/handoff/klant"
import { Opening } from "@/components/wereld/opening"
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
    diensten: diensten("pond-survey", "water-systems", "pond-autumn-service", "leaf-net", "winterising", "maintenance-subscription"),
  },
  {
    id: "tuinen",
    kop: { nl: "Tuinen", en: "Gardens" },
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
      <Opening
        label={{ nl: "Prijzen", en: "Prices" }}
        titel={{ nl: "Wat het kost.", en: "What it costs." }}
        zin={<T t={{ nl: BESCHRIJVING, en: "What pond and garden work by GRØNN Studio costs, on one page. Fixed prices where possible, starting prices where the site decides the rest. Everything including VAT." }} />}
      />

      {GROEPEN.map((g) => (
        <section key={g.id} id={g.id} className="ls-raster ls-sectie scroll-mt-[96px]" aria-labelledby={`prijzen-${g.id}`}>
          <div className="ls-sectiekop ls-op">
            <div>
              <h2 id={`prijzen-${g.id}`} className="ls-h1"><T t={g.kop} /></h2>
            </div>
          </div>
          <div className="ls-op">
            <DienstKolommen metPrijs />
            {g.diensten.map((d) => (
              <DienstRij key={d.slug} dienst={d} metPrijs />
            ))}
          </div>
        </section>
      ))}

      <section className="ls-raster ls-sectie ls-twee" aria-labelledby="prijzen-vraag">
        <div className="ls-twee-kop ls-op">
          <p className="ls-label"><T t={{ nl: "Hoe het werkt", en: "How it works" }} /></p>
          <h2 id="prijzen-vraag" className="ls-h2"><T t={{ nl: "Eerst een vaste prijs, dan pas werk.", en: "A fixed price first, then the work." }} /></h2>
        </div>
        <div className="ls-twee-inhoud ls-op ls-vraag">
          <p className="w-onthul">
            <T t={{ nl: "Wat niet blind te prijzen is, bekijk ik eerst ter plaatse. Daarna krijg je een vaste prijs, voordat er iets gebeurt. Borderpakketten, bodem en cadeaubonnen staan met hun prijs in de shop.", en: "What can’t be priced blind, I look at on site first. Then you get a fixed price, before anything happens. Border packages, soil and gift cards are in the shop with their price." }} />
          </p>
          <ul className="ls-lijnlijst">
            <li><Link href="/shop" transitionTypes={["schuif"]}><T t={{ nl: "Naar de shop", en: "To the shop" }} /> <Pijl richting="e" /></Link></li>
          </ul>
          <TelLink href="/kennismaken" gebeurtenis="cta_kennismaken" plek="prijzen" className="ls-knop ls-knop-actie">
            <T t={{ nl: "Kennismaken", en: "Get in touch" }} /> <Pijl richting="ne" />
          </TelLink>
        </div>
      </section>
    </div>
  )
}
