import { MATERIALEN } from "@/components/landschap/beelden"
import type { Metadata } from "next"
import Link from "next/link"
import { ArchBlok } from "@/components/architect/architect"
import { Pijl } from "@/components/pijl"
import "@/components/landschap/landschap.css"
import { Foto } from "@/components/foto"
import { T } from "@/components/taal"
import { Opening } from "@/components/wereld/opening"
import { MATERIAALGROEPEN } from "@/lib/data/materialen"

export const metadata: Metadata = {
  title: "Materialen",
  description: "Welke bestrating, tegels, stenen en randen er mogelijk zijn in je tuin, elk in één zin uitgelegd. Samen kijken in een showtuin bij Sittard.",
  alternates: { canonical: "/tuinen/materialen" },
}

// Materialen (eigenaar, 20 okt 2026): wat er aan steen en buitenmateriaal kan,
// zodat een klant ziet wat mogelijk is. Alleen naam en één zin, net als de
// elementen op Tuinen. Elke groep opent met een sfeerbeeld, met label.
export default function MaterialenPagina() {
  return (
    <div className="ls">
      <Opening
        vol={MATERIALEN}
        label={{ nl: "Diensten · tuin", en: "Services · garden" }}
        titel={{ nl: "Materialen", en: "Materials" }}
        zin={<T t={{ nl: "Steen en buitenmateriaal, elk in één zin. Zo zie je wat er in jouw tuin kan.", en: "Stone and outdoor material, each in one sentence. So you can see what is possible in your garden." }} />}
      />

      {/* In de architect-lijn (16 dec 2026): elke groep een blok met label links,
          een kleine foto en de soorten als rustige regels; licht en donker om en om. */}
      {MATERIAALGROEPEN.map((g, i) => (
        <ArchBlok key={g.id} id={`materiaal-${g.id}`} donker={i % 2 === 1} label={{ nl: "Materiaal", en: "Material" }} kop={g.kop}>
          <Foto
            foto={{ src: `/materialen/${g.id}.jpg`, width: 1600, height: 900, alt: g.alt.nl, en: { alt: g.alt.en } }}
            sizes="(min-width: 1024px) 40vw, 100vw"
            className="ca-blok-beeld"
          />
          <ul className="ca-stappen">
            {g.materialen.map((m) => (
              <li key={m.naam.nl}>
                <p className="ca-stap-kop"><T t={m.naam} /></p>
                <p className="ca-stap-zin"><T t={m.zin} /></p>
              </li>
            ))}
          </ul>
        </ArchBlok>
      ))}

      <ArchBlok id="materiaal-kijken" label={{ nl: "Showtuin", en: "Show garden" }} kop={{ nl: "Liever zien en voelen?", en: "Rather see and feel it?" }} zin={{ nl: "Bij Sittard ligt een showtuin met bijna alles van deze pagina. We gaan er samen kijken, dan kies je met de steen in je hand.", en: "Near Sittard there is a show garden with almost everything on this page. We go and look together, so you choose with the stone in your hand." }}>
        <Link href="/kennismaken" transitionTypes={["schuif"]} className="ls-knop ls-knop-actie">
          <T t={{ nl: "Plan een kennismaking", en: "Plan an introduction" }} /> <Pijl richting="e" />
        </Link>
      </ArchBlok>
    </div>
  )
}
