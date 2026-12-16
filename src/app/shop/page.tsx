import { BORDER } from "@/components/landschap/beelden"
import { Suspense } from "react"
import type { Metadata } from "next"
import Link from "next/link"
import { T } from "@/components/taal"
import { Opening } from "@/components/wereld/opening"
import { Voorkant } from "@/components/cadeaubon/kaart"
import { BODEMPAKKETTEN, BORDER_MATEN, BORDER_PRIJS, BORDERPAKKETTEN } from "@/lib/data/borderpakketten"
import { BON_BEDRAGEN } from "@/lib/data/cadeaubon"
import { priceLabel } from "@/lib/format"
import { opslagAan } from "@/lib/beheer/stand"
import { mollieAan } from "@/lib/mollie"
import { Pijl } from "@/components/pijl"
import { ArchBlok } from "@/components/architect/architect"
import "@/components/landschap/landschap.css"
import { Producten, type Product } from "./producten"
import "./shop.css"

export const metadata: Metadata = {
  title: "Shop",
  description: "Borderpakketten, bodempakketten en cadeaubonnen van GRØNN Studio. Opgestuurd in Nederland en België, of aangeplant in Stein en omgeving.",
  alternates: { canonical: "/shop" },
}

// De shop (eigenaar, 21 okt 2026: "de webshop heeft nu meer dan borderpakketten
// alleen, maak een deftige shop die bij de stijl van gronn past"). Eén overzicht
// van alles wat te koop is; elk product houdt zijn eigen pagina en bestelroute.

export default function Shop() {
  const online = mollieAan() && opslagAan()
  const vanaf = priceLabel(BORDER_MATEN[0] * BORDER_PRIJS.opgestuurd)
  const producten: Product[] = [
    ...BORDERPAKKETTEN.map((p): Product => ({
      id: p.slug,
      soort: "border",
      naam: p.naam,
      sub: { nl: `${p.tags[0].nl} · ${p.tags[1].nl}`, en: `${p.tags[0].en} · ${p.tags[1].en}` },
      foto: { src: `/borderpakketten/${p.slug}.jpg`, alt: p.alt },
      prijs: { nl: `vanaf ${vanaf}`, en: `from ${vanaf}` },
      href: `/tuinen/borderpakketten#open-${p.slug}`,
      knop: online
        ? { href: `/tuinen/borderpakketten/bestellen?pakket=${p.slug}`, label: { nl: "Bestellen", en: "Order" } }
        : { href: `/kennismaken?pakket=${p.slug}`, label: { nl: "Aanvragen", en: "Ask" } },
    })),
    ...BODEMPAKKETTEN.map((b): Product => ({
      id: b.slug,
      soort: "bodem",
      naam: b.naam,
      sub: { nl: "Bodempakket · compost met schors", en: "Soil package · compost with bark" },
      foto: { src: `/borderpakketten/${b.slug}.jpg`, alt: b.alt },
      prijs: { nl: "Prijs op aanvraag", en: "Price on request" },
      href: "/tuinen/borderpakketten#bodem",
      knop: { href: `/kennismaken?pakket=${b.slug}`, label: { nl: "Aanvragen", en: "Ask" } },
    })),
    {
      id: "op-maat",
      soort: "bodem",
      naam: { nl: "Border op maat", en: "A border made to measure" },
      sub: { nl: "Ik kom kijken en stel hem samen", en: "I come and look and put it together" },
      prijs: { nl: `vanaf ${priceLabel(BORDER_PRIJS.opgestuurd)}/m²`, en: `from ${priceLabel(BORDER_PRIJS.opgestuurd)}/m²` },
      href: "/tuinen/borderpakketten#op-maat",
      knop: { href: "/kennismaken?pakket=op-maat", label: { nl: "Aanvragen", en: "Ask" } },
    },
  ]
  return (
    <div className="ls">
      <Opening
        vol={BORDER}
        label={{ nl: "GRØNN · shop", en: "GRØNN · shop" }}
        titel={{ nl: "Shop", en: "Shop" }}
        zin={<T t={{ nl: "Planten, bodem en cadeaus, opgestuurd of door mij aangeplant", en: "Plants, soil and gifts, shipped or planted by me" }} />}
      />

      {/* In de architect-lijn (16 dec 2026): de producten als rustige lijst met de
          filters in een zijflap, daarna de cadeaubon en hoe bestellen werkt. */}
      <section id="borders" aria-labelledby="shop-kop" className="shop-start ls-raster scroll-mt-[96px] py-[clamp(64px,8vw,120px)]">
        <p className="ls-label"><span aria-hidden="true" className="ca-punt" /> <T t={{ nl: "Producten", en: "Products" }} /></p>
        <h2 id="shop-kop" className="ls-h2 mb-[clamp(32px,4vw,56px)]"><T t={{ nl: `Borders per ${BORDER_MATEN.join(", ").replace(/, (\d+)$/, " of $1")} m².`, en: `Borders per ${BORDER_MATEN.join(", ").replace(/, (\d+)$/, " or $1")} m².` }} /></h2>
        <Suspense><Producten producten={producten} /></Suspense>
      </section>

      <ArchBlok id="cadeau" donker label={{ nl: "Cadeaubon", en: "Gift card" }} kop={{ nl: "Geef een tuin cadeau", en: "Give a garden" }} zin={{ nl: `Vanaf ${priceLabel(BON_BEDRAGEN[0])} of een eigen bedrag. Digitaal met eigen bonnummer, of als kaart in een luxe doosje per post.`, en: `From ${priceLabel(BON_BEDRAGEN[0])} or an amount of your choice. Digital with its own number, or as a card in a gift box by post.` }}>
        <div className="shop-bon w-full max-w-[360px] py-4" aria-hidden="true">
          <div className="relative aspect-[1.6] [container-type:inline-size]">
            <Voorkant bedrag={BON_BEDRAGEN[1]} voor="jou" />
          </div>
        </div>
        <Link href="/tuinen/cadeaubon" className="ls-knop ls-knop-actie mt-[32px]"><T t={{ nl: "Cadeaubon samenstellen", en: "Make a gift card" }} /> <Pijl richting="e" /></Link>
      </ArchBlok>

      <ArchBlok id="bestellen" label={{ nl: "Bestellen", en: "Ordering" }} kop={{ nl: "Zo werkt het.", en: "How it works." }}>
        <ul className="ca-stappen">
          {[
            { k: { nl: "Betalen", en: "Payment" }, v: { nl: "iDEAL, Wero, Visa of Mastercard via Mollie.", en: "iDEAL, Wero, Visa or Mastercard via Mollie." } },
            { k: { nl: "Opgestuurd", en: "Shipped" }, v: { nl: "Thuisbezorgd in Nederland en België.", en: "Delivered in the Netherlands and Belgium." } },
            { k: { nl: "Aangeplant", en: "Planted" }, v: { nl: "Door mij, in Stein en omgeving.", en: "By me, in and around Stein." } },
            { k: { nl: "Vragen", en: "Questions" }, v: { nl: "App 06 18 11 80 14.", en: "WhatsApp +31 6 18 11 80 14." } },
          ].map((r) => (
            <li key={r.k.nl}>
              <p className="ca-stap-kop"><T t={r.k} /></p>
              <p className="ca-stap-zin"><T t={r.v} /></p>
            </li>
          ))}
        </ul>
      </ArchBlok>
    </div>
  )
}
