import Link from "next/link"
import { voegKlantenSamen } from "@/app/dashboard/klanten/acties"
import type { Inkoop } from "@/lib/crm/inkoop"
import { zoekParen, type Klant } from "@/lib/crm/klant"
import { Deel } from "./delen"
import { Doe } from "./venster"

/** Kaarten die van dezelfde persoon lijken, met één knop om ze samen te voegen. Leeg als er niets dubbel is. */
export function Dubbelen({ klanten, inkoop }: { klanten: Klant[]; inkoop: Inkoop[] }) {
  // Inkoop wijst naar de kaart, dus zo'n kaart verdwijnt niet.
  const paren = zoekParen(klanten).filter(([, weg]) => !inkoop.some((i) => i.klantId === weg.id))
  if (!paren.length) return null
  return (
    <div className="stapel">
      <Deel titel="Is dit dezelfde persoon?">
        <ul className="lijst">
          {paren.map(([blijft, weg]) => (
            <li key={blijft.id + weg.id} className="regel">
              <span>
                <b>{blijft.naam} en {weg.naam}</b>
                <span className="dim">Bij samenvoegen blijft alles bewaard. <Link href={`/dashboard/klanten/${weg.id}`} className="link">Bekijk {weg.naam}</Link></span>
              </span>
              <Doe actie={voegKlantenSamen.bind(null, blijft.id, weg.id)} klaar="Samengevoegd">Voeg samen<span className="weg-uit-beeld">: {blijft.naam} en {weg.naam}</span></Doe>
            </li>
          ))}
        </ul>
      </Deel>
    </div>
  )
}
