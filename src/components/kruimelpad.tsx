"use client"

import Link from "next/link"
import type { ReactNode } from "react"
import { usePathname } from "next/navigation"
import { T, kies, type Tekst } from "@/components/taal"

// Het kruimelpad (eigenaar, 21 okt 2026: "site mist breadcrumb"). Klein en
// stil boven het label van de opening, op elke pagina behalve de voorpagina.
// De ouder volgt het menu, niet de map: de cadeaubon en de borderpakketten
// horen bij Shop, Techniek bij Studio. Een pad dat hier niet staat (zoals de
// 404) krijgt geen kruimelpad.
const PAGINAS: Record<string, { naam: Tekst; ouder?: string }> = {
  "/vijvers": { naam: { nl: "Vijvers", en: "Ponds" } },
  "/vijvers/aanleggen": { naam: { nl: "Aanleggen", en: "Building" }, ouder: "/vijvers" },
  "/vijvers/renoveren-en-onderhoud": { naam: { nl: "Renoveren en onderhoud", en: "Renovation and care" }, ouder: "/vijvers" },
  "/vijvers/waterval-en-beekloop": { naam: { nl: "Waterval en beekloop", en: "Waterfall and stream" }, ouder: "/vijvers" },
  "/tuinen": { naam: { nl: "Tuinen", en: "Gardens" } },
  "/tuinen/materialen": { naam: { nl: "Materialen", en: "Materials" }, ouder: "/tuinen" },
  "/shop": { naam: "Shop" },
  "/tuinen/borderpakketten": { naam: { nl: "Borderpakketten", en: "Border packages" }, ouder: "/shop" },
  "/tuinen/borderpakketten/bestellen": { naam: { nl: "Bestellen", en: "Order" }, ouder: "/tuinen/borderpakketten" },
  "/tuinen/borderpakketten/bedankt": { naam: { nl: "Bedankt", en: "Thank you" }, ouder: "/tuinen/borderpakketten" },
  "/tuinen/cadeaubon": { naam: { nl: "Cadeaubon", en: "Gift card" }, ouder: "/shop" },
  "/tuinen/cadeaubon/bon": { naam: { nl: "Je bon", en: "Your card" }, ouder: "/tuinen/cadeaubon" },
  "/werk": { naam: { nl: "Projecten", en: "Projects" } },
  "/werk/vijverrenovatie": { naam: { nl: "Vijverrenovatie Elsloo", en: "Pond renovation Elsloo" }, ouder: "/werk" },
  "/werk/terras-geulle": { naam: { nl: "Terras in Geulle", en: "Terrace in Geulle" }, ouder: "/werk" },
  "/werk/parkeerplaats-beek": { naam: { nl: "Parkeerplaats in Beek", en: "Parking area in Beek" }, ouder: "/werk" },
  "/over": { naam: "Studio" },
  "/techniek": { naam: { nl: "Techniek", en: "Tech" }, ouder: "/over" },
  "/kennismaken": { naam: { nl: "Kennismaken", en: "Get in touch" } },
  "/faq": { naam: { nl: "Vragen", en: "Questions" } },
  "/prijzen": { naam: { nl: "Prijzen", en: "Prices" } },
  "/journaal": { naam: "Journaal" },
  "/privacy": { naam: { nl: "Privacy", en: "Privacy" } },
  "/voorwaarden": { naam: { nl: "Voorwaarden", en: "Terms" } },
  "/herroeping": { naam: { nl: "Herroeping", en: "Withdrawal" } },
  "/colofon": { naam: { nl: "Colofon", en: "Colophon" } },
  "/merk": { naam: { nl: "Merk", en: "Brand" } },
  "/downloads": { naam: "Downloads" },
}

function spoor(pad: string) {
  const stappen: { pad: string; naam: Tekst }[] = []
  // een stuk op de blog: Home / Journaal / Artikel (de titels blijven uit deze bundel)
  if (pad.startsWith("/journaal/")) {
    stappen.push({ pad, naam: { nl: "Artikel", en: "Article" } })
    pad = "/journaal"
  }
  for (let p: string | undefined = pad; p && PAGINAS[p]; p = PAGINAS[p].ouder) stappen.unshift({ pad: p, naam: PAGINAS[p].naam })
  return stappen.length ? [{ pad: "/", naam: "Home" as Tekst }, ...stappen] : []
}

// Eén kruimelpad in de letters van het label (eigenaar, 14 nov 2026: "1 breadcrumb, de onderste letters zijn mooist");
// anders = wat er staat op een pagina zonder pad.
export function Kruimelpad({ anders = null }: { anders?: ReactNode } = {}) {
  const pad = usePathname().replace(/\/$/, "") || "/"
  const stappen = spoor(pad)
  if (!stappen.length) return anders
  // Voor zoekmachines (BreadcrumbList), in het Nederlands zoals de site zelf.
  const schema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: stappen.map((s, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: kies(s.naam, "nl"),
      item: `https://gronn.studio${s.pad === "/" ? "" : s.pad}`,
    })),
  }
  return (
    <nav className="kruimelpad lbl" aria-label="Kruimelpad">
      <ol>
        {stappen.map((s, i) => (
          <li key={s.pad}>
            {i < stappen.length - 1 ? <Link href={s.pad}><T t={s.naam} /></Link> : <span aria-current="page"><T t={s.naam} /></span>}
          </li>
        ))}
      </ol>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
    </nav>
  )
}
