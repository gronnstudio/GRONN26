import type { L } from "@/lib/i18n"

// Megamenu's op desktop (eigenaar, 22 nov 2026). Sinds 11 dec 2026 (Nick: "mega
// menu werkt niet soepel genoeg") alleen nog waar je echt iets kiest: Vijvers,
// Tuinen en Shop. Werk, Studio en Journaal zijn gewone links. Een klik opent
// het paneel (niet meer aanwijzen); is het open, dan wissel je met de muis.
export type MegaLink = { href: string; naam: L; sub: L; beeld: string }
export type Mega = { titel: L; links: MegaLink[]; alles: { href: string; naam: L } }

export const MEGA: Record<string, Mega> = {
  "/vijvers": {
    titel: { nl: "Vijvers", en: "Ponds" },
    links: [
      { href: "/vijvers/aanleggen", naam: { nl: "Nieuwe vijver", en: "New pond" }, sub: { nl: "Natuurvijver, visvijver of zwemvijver", en: "Wildlife, fish or swimming pond" }, beeld: "/sfeer/waterval-vijver.jpg" },
      { href: "/vijvers/renoveren-en-onderhoud", naam: { nl: "Renovatie en onderhoud", en: "Renovation and maintenance" }, sub: { nl: "Groen water, lek of vast onderhoud", en: "Green water, leaks or regular care" }, beeld: "/landschap/vijver-terras.jpg" },
      { href: "/vijvers/waterval-en-beekloop", naam: { nl: "Helder water", en: "Clear water" }, sub: { nl: "Zonder filter schoonmaken", en: "Without cleaning filters" }, beeld: "/sfeer/vijver-blad.jpg" },
    ],
    alles: { href: "/vijvers", naam: { nl: "Alles over vijvers", en: "All about ponds" } },
  },
  "/tuinen": {
    titel: { nl: "Tuinen", en: "Gardens" },
    links: [
      { href: "/tuinen#tuin-diensten", naam: { nl: "Ontwerp en aanleg", en: "Design and build" }, sub: { nl: "Van eerste blik tot aanleg", en: "From first look to build" }, beeld: "/landschap/tuin-voorbeeld.jpg" },
      { href: "/tuinen#tuin-elementen", naam: { nl: "Wat er kan", en: "What is possible" }, sub: { nl: "Poel, border, stapelmuur, haag", en: "Pool, border, dry wall, hedge" }, beeld: "/landschap/poel.jpg" },
      { href: "/tuinen/borderpakketten", naam: { nl: "Borderpakketten", en: "Border packages" }, sub: { nl: "Zelf aan de slag", en: "Do it yourself" }, beeld: "/borderpakketten/vlinderborder.jpg" },
      { href: "/tuinen/materialen", naam: { nl: "Materialen", en: "Materials" }, sub: { nl: "Steen, grind en hout", en: "Stone, gravel and wood" }, beeld: "/landschap/sfeer-materialen.jpg" },
    ],
    alles: { href: "/tuinen", naam: { nl: "Alles over tuinen", en: "All about gardens" } },
  },
  "/shop": {
    titel: { nl: "Shop", en: "Shop" },
    links: [
      { href: "/shop?soort=border#borders", naam: { nl: "Borderpakketten", en: "Border packages" }, sub: { nl: "Acht borders, opgestuurd of aangeplant", en: "Eight borders, shipped or planted" }, beeld: "/borderpakketten/vlinderborder.jpg" },
      { href: "/shop?soort=bodem#borders", naam: { nl: "Bodem", en: "Soil" }, sub: { nl: "Compost met schors", en: "Compost with bark" }, beeld: "/borderpakketten/compost-franse-schors.jpg" },
      { href: "/shop#cadeau", naam: { nl: "Cadeaubon", en: "Gift card" }, sub: { nl: "Zelf het bedrag kiezen", en: "Choose the amount yourself" }, beeld: "/borderpakketten/plukborder.jpg" },
    ],
    alles: { href: "/shop", naam: { nl: "Alles in de shop", en: "Everything in the shop" } },
  },
}
