import type { Metadata } from "next"
import Link from "next/link"
import { Opening } from "@/components/wereld/opening"
import { leesStand } from "@/lib/beheer/stand"
import { datumLang } from "@/lib/data/cadeaubon"
import { MAANDMAIL_PRIJS, terugBijOpzeggen } from "@/lib/data/maandmail"
import { priceLabel } from "@/lib/format"
import { haalBetaling } from "@/lib/mollie"
import { opzeggen } from "../acties"

export const metadata: Metadata = { title: "Je maandmail", robots: { index: false, follow: false }, referrer: "no-referrer" }
export const dynamic = "force-dynamic"

// De eigen pagina van een abonnee, achter een geheime link (in de welkomstmail). Mollie
// stuurt hier ook heen na het betalen; de melding aan ons kan dan nog onderweg zijn.
export default async function Lid({ searchParams }: { searchParams: Promise<{ l?: string }> }) {
  const id = (await searchParams).l
  const lid = id ? (await leesStand()).leden.find((x) => x.id === id) : undefined
  const betaling = lid?.status === "open" ? await haalBetaling(lid.mollie) : null
  const wacht = betaling && ["open", "pending", "authorized", "paid"].includes(betaling.status)
  const terug = lid?.status === "actief" ? terugBijOpzeggen(lid.datum, lid.tot!, new Date().toISOString()) : 0

  const [titel, zin] =
    lid?.status === "actief" ? ["Je krijgt de maandmail", `Je hebt betaald tot en met ${datumLang(lid.tot!)}. Op die dag wordt er weer ${priceLabel(MAANDMAIL_PRIJS)} afgeschreven, tenzij je opzegt.`]
    : lid?.status === "gestopt" ? ["Je hebt opgezegd", lid.terug ? `Er wordt niets meer afgeschreven. Je krijgt ${priceLabel(lid.terug)} terug, binnen veertien dagen.` : `Er wordt niets meer afgeschreven. Je krijgt de mails nog tot en met ${datumLang(lid.tot!)}.`]
    : wacht ? ["Bedankt", "Je betaling wordt verwerkt. Je krijgt zo een welkomstmail."]
    : lid ? ["Niet betaald", "De betaling is niet gelukt of afgebroken. Je krijgt geen maandmail."]
    : ["Niet gevonden", "Deze link klopt niet. Gebruik de knop in je welkomstmail."]

  return (
    <>
      <Opening label="Maandmail" titel={titel} zin={zin} />
      <div className="wrap mt-[clamp(48px,6vw,96px)]">
        {lid?.status === "actief" ? (
          <form action={opzeggen.bind(null, lid.id)}>
            <p className="mt-0 mb-5 max-w-[60ch] text-[16px] leading-[1.55]">
              {terug === MAANDMAIL_PRIJS ? `Je zit nog in de bedenktijd. Herroep je nu, dan krijg je ${priceLabel(terug)} terug en stopt de mail meteen.`
                : terug ? `Zeg je nu op, dan stopt de mail meteen en krijg je ${priceLabel(terug)} terug.`
                : `Zeg je nu op, dan krijg je de mails nog tot en met ${datumLang(lid.tot!)} en wordt er niets meer afgeschreven.`}
            </p>
            <button className="knop border border-inkt">{terug === MAANDMAIL_PRIJS ? "Herroepen" : "Opzeggen"}</button>
          </form>
        ) : (
          <Link href={lid?.status === "mislukt" || (lid && !wacht && lid.status === "open") ? "/maandmail" : "/"} className="lnk">{lid?.status === "mislukt" || (lid && !wacht && lid.status === "open") ? "Opnieuw proberen" : "Naar de voorpagina"}</Link>
        )}
      </div>
    </>
  )
}
