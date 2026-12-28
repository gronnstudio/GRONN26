import type { Metadata } from "next"
import { Opening } from "@/components/wereld/opening"
import { opslagAan } from "@/lib/beheer/stand"
import { MAANDMAIL_PRIJS } from "@/lib/data/maandmail"
import { priceLabel } from "@/lib/format"
import { mailAan } from "@/lib/mail"
import { incassoAan } from "@/lib/mollie"
import { MaandmailFormulier } from "./formulier"

export const metadata: Metadata = {
  title: "Maandmail",
  description: `Elke maand een mail over wat er te doen is in je vijver en tuin. ${priceLabel(MAANDMAIL_PRIJS)} per jaar.`,
  alternates: { canonical: "/maandmail" },
}
export const dynamic = "force-dynamic"

const KRIJG = [
  "Elke maand een mail over wat er die maand te doen is in je vijver en je tuin.",
  "Heb je een vraag over je eigen vijver of tuin? Antwoord op de mail, dan kijk ik ernaar.",
  "Opzeggen kan altijd, met één knop op je eigen pagina.",
]

// Alleen in het Nederlands, net als de mail zelf.
export default async function Maandmail() {
  const prijs = priceLabel(MAANDMAIL_PRIJS)
  const open = opslagAan() && mailAan() && (await incassoAan())
  return (
    <>
      <Opening label="Maandmail" titel="Elke maand weten wat er te doen is" zin={`De maandmail kost ${prijs} per jaar, dat is €1 per maand.`} />
      <div className="wrap mt-[clamp(48px,6vw,96px)] grid items-start gap-[clamp(40px,6vw,88px)] lg:grid-cols-2">
        <div>
          <ul className="m-0 grid list-none gap-0 p-0 text-[17px] leading-[1.55]">
            {KRIJG.map((t) => <li key={t} className="border-t border-lijn py-5">{t}</li>)}
          </ul>
          <p className="mt-6 mb-0 text-[15px] leading-[1.6] text-gedempt">
            Je betaalt nu {prijs}, incl. btw, via Mollie. Daarna schrijf ik elk jaar op dezelfde datum {prijs} af, tot je opzegt. Binnen veertien dagen kun je herroepen en krijg je alles terug. Zeg je na het eerste jaar op, dan krijg je de maanden terug die nog over zijn.
          </p>
        </div>
        {open ? <MaandmailFormulier prijs={prijs} /> : <p className="m-0 text-[17px]">Je kunt de maandmail nog niet bestellen. De gratis mail krijg je al wel: meld je aan onderaan de voorpagina.</p>}
      </div>
    </>
  )
}
