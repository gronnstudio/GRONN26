import type { L } from "@/lib/i18n"

// Megamenu's op desktop (eigenaar, 22 nov 2026). Sinds 11 dec 2026 (Nick: "mega
// menu werkt niet soepel genoeg") alleen nog waar je echt iets kiest. Sinds
// 13 dec 2026 zijn Vijvers en Tuinen opgegaan in de ene pagina Werk, die zelf
// bovenaan beide toont; Werk blijft daarom een gewone link, net als Studio en
// Journaal. Alleen Shop heeft nog een megamenu. Een klik opent
// het paneel (niet meer aanwijzen); is het open, dan wissel je met de muis.
export type MegaLink = { href: string; naam: L; sub: L; beeld: string }
export type Mega = { titel: L; links: MegaLink[]; alles: { href: string; naam: L } }

export const MEGA: Record<string, Mega> = {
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
