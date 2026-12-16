import { PAD_BORDERS } from "@/components/landschap/beelden"
import { CirkelLink } from "@/components/landschap/cirkel-link"
import type { Metadata } from "next"
import Link from "next/link"
import { Foto } from "@/components/foto"
import { ArchBlok } from "@/components/architect/architect"
import { Pijl } from "@/components/pijl"
import "@/components/architect/lab.css"
import "@/components/landschap/landschap.css"
import { T } from "@/components/taal"
import { Opening } from "@/components/wereld/opening"
import { BODEMPAKKETTEN, BORDER_MATEN, BORDER_PRIJS, BORDERPAKKETTEN, type BorderPakket } from "@/lib/data/borderpakketten"
import { priceLabel } from "@/lib/format"
import { opslagAan } from "@/lib/beheer/stand"
import { mollieAan } from "@/lib/mollie"

export const metadata: Metadata = {
  title: "Borderpakketten, aangeplant of opgestuurd",
  description: "Kant-en-klare borders voor zon, schaduw, vijverrand of droge grond, met plan van boven. Aangeplant in Stein en omgeving of opgestuurd.",
  alternates: { canonical: "/tuinen/borderpakketten" },
}

// Borderpakketten (eigenaar, 9 okt 2026). Eén foto per pakket (sfeerbeeld,
// met label), de prijs per maat en één knop die het pakket meegeeft aan
// Kennismaken, zodat Nick in de mail ziet welk pakket iemand zoekt.
// Plan en doorsnede zijn tekeningen op licht papier, ook in Donker.

const PRIJSKAART = [
  { naam: { nl: "Opgestuurd", en: "Shipped" }, prijs: BORDER_PRIJS.opgestuurd, vanaf: false, uitleg: { nl: "De planten in P9-pot met het plan van boven, thuisbezorgd in Nederland en België. Je plant zelf.", en: "The plants in 9 cm pots with the planting plan, delivered in the Netherlands and Belgium. You plant." } },
  { naam: { nl: "Aangeplant", en: "Planted" }, prijs: BORDER_PRIJS.aangeplant, vanaf: false, uitleg: { nl: "Ik maak de grond los, plant volgens plan en leg er compost over, in Stein en omgeving.", en: "I loosen the soil, plant to the plan and add compost, in and around Stein." } },
  { naam: { nl: "Op maat", en: "Custom" }, prijs: BORDER_PRIJS.opgestuurd, vanaf: true, uitleg: { nl: "Voor een plek die niet in een pakket past. Zie onderaan.", en: "For a spot no package fits. See below." } },
]

// In de architect-lijn (16 dec 2026, Nick: "niet overal dezelfde stijl"): elk
// pakket een kleine foto om en om met de tekst ernaast, zoals de projecten op
// Werk. Plan en plantlijst staan onder "Plan en planten" (een gewoon
// uitklapvak); de stapelkaarten van okt 2026 zijn weg.
function Pakket({ p, i }: { p: BorderPakket; i: number }) {
  const id = `pakket-${p.slug}`
  return (
    <article id={`open-${p.slug}`} aria-labelledby={id} className={`lab-stuk ${i % 2 ? "lab-stuk-r" : "lab-stuk-l"} scroll-mt-[96px]`}>
      <figure className="lab-stuk-fig">
        <Foto
          foto={{ src: `/borderpakketten/${p.slug}.jpg`, width: 1600, height: 1200, alt: p.alt.nl, en: { alt: p.alt.en } }}
          sizes="(min-width: 1024px) 26vw, 56vw"
          className="lab-stuk-foto"
        />
      </figure>
      <div className="lab-stuk-zin bp-tekst">
        <p className="ls-label">{p.tags.map((t, n) => <span key={t.nl}>{n > 0 && " · "}<T t={t} /></span>)}</p>
        <h3 id={id} className="ls-h3"><T t={p.naam} /></h3>
        <Inhoud p={p} />
      </div>
    </article>
  )
}

/** Alles wat bij een geopend pakket hoort: plek, zin, prijs, knop, plan en plantlijst. */
function Inhoud({ p }: { p: BorderPakket }) {
  // Online bestellen (21 okt 2026) zodra Mollie en de opslag aanstaan; anders de aanvraag.
  const online = mollieAan() && opslagAan()
  const m = BORDER_MATEN[0]
  const totaal = p.planten.reduce((t, x) => t + x.aantal, 0)
  return (
    <div className="grid gap-4">
      <div className="flex min-w-0 flex-col gap-4">
        <p className="m-0 max-w-[52ch] text-[16px] leading-[1.5] sm:text-[17px]"><T t={p.zin} /></p>
        <p className="m-0 text-[15px] tabular-nums">
          <T t={{ nl: `${m} m²: ${priceLabel(m * BORDER_PRIJS.opgestuurd)} opgestuurd · ${priceLabel(m * BORDER_PRIJS.aangeplant)} aangeplant`, en: `${m} m²: ${priceLabel(m * BORDER_PRIJS.opgestuurd)} shipped · ${priceLabel(m * BORDER_PRIJS.aangeplant)} planted` }} />
        </p>
        {online ? (
          <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-3">
            <Link
              href={`/tuinen/borderpakketten/bestellen?pakket=${p.slug}`}
              className="ls-knop ls-knop-actie"
            >
              <T t={{ nl: "Bestellen", en: "Order" }} /> <Pijl richting="e" />
            </Link>
            <Link href={`/kennismaken?pakket=${p.slug}`} className="lnk text-[15px]">
              <T t={{ nl: "Eerst een vraag?", en: "A question first?" }} />
            </Link>
          </div>
        ) : (
          <Link
            href={`/kennismaken?pakket=${p.slug}`}
            className="ls-knop ls-knop-actie mt-2 self-start"
          >
            <T t={{ nl: `Vraag ${p.naam.nl.toLowerCase()} aan`, en: `Ask about the ${p.naam.en.toLowerCase()}` }} /> <Pijl richting="e" />
          </Link>
        )}
      </div>
      <details className="bp-plan">
        <summary><T t={{ nl: "Plan en planten", en: "Plan and plants" }} /></summary>
        {/* Tekening op licht papier: de lijnen zijn antraciet, ook in Donker. */}
        {/* eslint-disable-next-line @next/next/no-img-element -- SVG-tekening, geen foto */}
        <img src={`/borderpakketten/plan-${p.slug}.svg`} alt={`Beplantingsplan van boven, ${p.naam.nl}, 5 m²`} loading="lazy" className="block h-auto w-full rounded-[12px] bg-gebroken-wit p-2" />
        <p className="lbl m-0 text-gedempt"><T t={{ nl: `${totaal} planten per 5 m²`, en: `${totaal} plants per 5 m²` }} /></p>
        <ul className="m-0 grid list-none grid-cols-2 gap-x-6 p-0 text-[14px] leading-[1.35]">
          {p.planten.map((x, n) => (
            <li key={x.lat} style={{ "--n": n } as React.CSSProperties} className="bp-plant flex justify-between gap-2 border-b border-lijn py-2">
              <span className="min-w-0 truncate"><T t={x.naam} /></span>
              <span className="tabular-nums text-gedempt">{x.aantal}×</span>
            </li>
          ))}
        </ul>
      </details>
    </div>
  )
}

export default function BorderpakkettenPagina() {
  return (
    <div className="ls">
      <Opening
        vol={PAD_BORDERS}
        label={{ nl: "Tuinen · borderpakketten", en: "Gardens · border packages" }}
        titel={{ nl: "Border-\npakketten", en: "Border\npackages" }}
        zin={<T t={{ nl: "Een kant-en-klare border voor jouw plek. Ik plant hem aan, of stuur de planten met het plan op.", en: "A ready-made border for your spot. I plant it, or send the plants with the plan." }} />}
      />

      <ArchBlok id="prijs" label={{ nl: "Prijs", en: "Price" }} kop={{ nl: "Per vierkante meter.", en: "Per square metre." }} zin={{ nl: "Alle prijzen inclusief btw; de foto’s zijn sfeerbeelden.", en: "All prices include VAT; the photos are mood images." }}>
        <ul className="ca-stappen">
          {PRIJSKAART.map((k) => (
            <li key={k.naam.nl}>
              <p className="ca-stap-kop"><T t={k.naam} />: {k.vanaf ? <T t={{ nl: "vanaf ", en: "from " }} /> : null}{priceLabel(k.prijs)} <T t={{ nl: "per m²", en: "per m²" }} /></p>
              <p className="ca-stap-zin"><T t={k.uitleg} /></p>
            </li>
          ))}
        </ul>
      </ArchBlok>

      <section id="pakketten" aria-labelledby="pakketten-kop" className="ls-raster lab-verhaal lab-projecten scroll-mt-[96px]">
        <div className="lab-projecten-kop">
          <p className="ls-label"><span aria-hidden="true" className="ca-punt" /> <T t={{ nl: "Pakketten", en: "Packages" }} /></p>
          <h2 id="pakketten-kop" className="ls-h2"><T t={{ nl: "Kies op zon en grond.", en: "Choose by sun and soil." }} /></h2>
        </div>
        {BORDERPAKKETTEN.map((p, i) => <Pakket key={p.slug} p={p} i={i} />)}
      </section>

      {/* Compost en schors (eigenaar, 18 okt 2026). Prijs volgt van Nick. */}
      <ArchBlok id="bodem" donker label={{ nl: "Bodempakket", en: "Soil package" }} kop={{ nl: "Compost en schors", en: "Compost and bark" }} zin={{ nl: "Een laag compost voedt de bodem, een laag schors erover houdt vocht vast en onkruid weg.", en: "A layer of compost feeds the soil, a layer of bark on top keeps moisture in and weeds out." }}>
        <ul className="ca-stappen">
          {BODEMPAKKETTEN.map((b) => (
            <li key={b.slug}>
              <Foto
                foto={{ src: `/borderpakketten/${b.slug}.jpg`, width: 1600, height: 1200, alt: b.alt.nl, en: { alt: b.alt.en } }}
                sizes="(min-width: 768px) 25vw, 90vw"
                className="ca-blok-beeld"
              />
              <p className="ca-stap-kop"><T t={b.naam} /></p>
              <p className="ca-stap-zin"><T t={b.zin} /> <T t={{ nl: "Prijs op aanvraag.", en: "Price on request." }} /></p>
              <Link href={`/kennismaken?pakket=${b.slug}`} className="ca-link mt-[12px] inline-flex"><T t={{ nl: "Vraag aan", en: "Ask about it" }} /> <Pijl richting="e" /></Link>
            </li>
          ))}
        </ul>
      </ArchBlok>

      <ArchBlok id="op-maat" label={{ nl: "Op maat", en: "Made to measure" }} kop={{ nl: "Border op maat", en: "A border made to measure" }} zin={{ nl: "Een lange smalle strook, een hoek met wortels van de buurboom, of alleen blauw? Ik kom kijken, meet op en stel een border samen die op die plek past.", en: "A long narrow strip, a corner full of the neighbour’s tree roots, or only blue? I come and look, measure up and put together a border that suits that spot." }}>
        <div className="flex flex-wrap items-center gap-x-[32px] gap-y-[24px]">
          <Link href="/kennismaken?pakket=op-maat" className="ls-knop ls-knop-actie"><T t={{ nl: "Vraag een border op maat aan", en: "Ask for a custom border" }} /> <Pijl richting="e" /></Link>
          <CirkelLink href="/tuinen/cadeaubon" voor={{ nl: "Of geef een", en: "Or give a" }} woord={{ nl: "cadeaubon", en: "gift card" }} />
        </div>
      </ArchBlok>
    </div>
  )
}
