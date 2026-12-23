import Link from "next/link"
import { inkoopBetaald, inkoopWeg } from "@/app/dashboard/inkoop/acties"
import { metBtw, type Inkoop } from "@/lib/crm/inkoop"
import { euro } from "@/lib/format"
import { Tabel, hoofd, kort } from "./delen"
import { Doe, Meer } from "./venster"

/** Inkoopfacturen als tabel; `namen` weglaten als alles al van één klant is. */
export function Inkooplijst({ lijst, namen, nu, leeg }: { lijst: Inkoop[]; namen?: Map<string, string>; nu: string; leeg: string }) {
  const kop = ["Leverancier", ...(namen ? ["Klant"] : []), "Datum", "Betalen", "Zonder btw", "Met btw", ""]
  return (
    <Tabel
      kop={kop}
      rechts={[kop.length - 3, kop.length - 2, kop.length - 1]}
      leeg={leeg}
      rijen={lijst.map((i) => {
        const wat = [i.leverancier, i.nummer].filter(Boolean).join(" ")
        const laat = !i.betaald && !!i.vervalt && i.vervalt < nu
        return {
          id: i.id,
          cellen: [
            <span key="l">{i.leverancier}<small>{[i.omschrijving, i.nummer].filter(Boolean).join(", ")}</small></span>,
            ...(namen ? [i.klantId ? <Link key="k" href={`/dashboard/klanten/${i.klantId}`}>{namen.get(i.klantId) ?? "Klant niet meer bekend"}</Link> : "Algemene kosten"] : []),
            <span key="d" className="dag">{hoofd(kort(i.datum, nu))}</span>,
            i.betaald ? "Betaald" : <span key="b" className={laat ? "rood" : undefined}>{i.vervalt ? `Voor ${kort(i.vervalt, nu)}` : "Nog niet betaald"}</span>,
            euro(i.bedrag / 100),
            euro(metBtw(i) / 100),
            <span key="a" className="rij acties">
              {!i.betaald && <Doe actie={inkoopBetaald.bind(null, i.id, true)} klaar="Betaald">Betaald<span className="weg-uit-beeld">: {wat}</span></Doe>}
              <Meer bij={wat}>
                {i.bestand && <a href={`/api/crm/inkoop?id=${i.id}`} target="_blank" rel="noreferrer" className="link">Factuur bekijken</a>}
                {i.betaald && <Doe actie={inkoopBetaald.bind(null, i.id, false)} klaar="Teruggezet" className="link">Toch niet betaald</Doe>}
                <Doe actie={inkoopWeg.bind(null, i.id)} klaar="Weggehaald" className="link">Weghalen</Doe>
              </Meer>
            </span>,
          ],
        }
      })}
    />
  )
}
