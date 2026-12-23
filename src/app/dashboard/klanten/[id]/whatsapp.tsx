import Link from "next/link"
import { Kop, hoofd, kort } from "@/components/crm/schil/delen"
import type { Klant } from "@/lib/beheer/klanten"
import { leesWhatsapp, whatsappAan } from "@/lib/beheer/whatsapp"
import { vandaagNL } from "@/lib/crm/overzicht"
import { naarE164 } from "@/lib/crm/whatsapp"

// Het gesprek met één klant, nieuwste bovenaan. Alleen lezen: antwoorden doe je in WhatsApp zelf.

const klok = (d: string) => new Date(d).toLocaleTimeString("nl-NL", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Amsterdam" })

export default async function Whatsapp({ k }: { k: Klant }) {
  const { berichten, bijgewerkt } = await leesWhatsapp(k)
  const nu = vandaagNL()
  const pad = `/dashboard/klanten/${k.id}`
  const nummer = naarE164(k.telefoon)
  const melding = !whatsappAan()
    ? "WhatsApp is nog niet gekoppeld."
    : !k.telefoon
      ? "Vul bij Gegevens een telefoonnummer in, dan komt het gesprek hier vanzelf."
      : !nummer
        ? "Het telefoonnummer bij Gegevens klopt niet. Schrijf het als 06 12345678 of +32 470 12 34 56."
        : !bijgewerkt
          ? "Nieuwe berichten ophalen lukte niet. Je ziet wat al bewaard was."
          : !berichten.length
            ? "Nog geen berichten sinds de koppeling."
            : ""
  return (
    <main className="nc">
      <Kop titel="WhatsApp" sub={<Link href={pad} className="link">Terug naar {k.naam}</Link>}>
        {nummer && <a href={`https://wa.me/${nummer.slice(1)}`} target="_blank" rel="noreferrer" className="knop vol">Antwoord in WhatsApp</a>}
        {!nummer && <Link href={`${pad}?tab=gegevens`} className="knop">Wijzig gegevens</Link>}
      </Kop>
      {melding && <p role="status" className="leeg">{melding}</p>}
      <ul className="lijst log">
        {berichten.map((b) => (
          <li key={b.id}>
            <time dateTime={b.datum} className="dim klein">{hoofd(kort(b.datum, nu))} {klok(b.datum)}</time>
            <p style={{ whiteSpace: "pre-line", overflowWrap: "anywhere" }}><span className="dim">{b.van === "klant" ? k.naam : "Nick"}: </span>{[b.soort, b.tekst].filter(Boolean).join(": ")}</p>
          </li>
        ))}
      </ul>
    </main>
  )
}
