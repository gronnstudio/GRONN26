"use client"

import { useActionState } from "react"
import type { ImportUitkomst } from "@/lib/crm/catalogus-import"
import { Knop } from "./schil/venster"

const aantal = (n: number, een: string, meer: string) => `${n.toLocaleString("nl-NL")} ${n === 1 ? een : meer}`

/** Een prijslijst van een leverancier inlezen (CSV, dezelfde kolommen als de download). */
export function CatalogusImport({ actie }: { actie: (vorig: ImportUitkomst | null, d: FormData) => Promise<ImportUitkomst> }) {
  const [uit, verstuur] = useActionState(actie, null)
  return (
    <details className="uitklap" open={uit !== null} style={{ marginTop: 34 }}>
      <summary>Prijslijst van een leverancier inlezen</summary>
      <p className="dim" style={{ maxWidth: "75ch" }}>
        Gebruik een CSV-bestand met dezelfde kolommen als de download: Naam, Soort, Eenheid, Inkoop excl. btw, Opslag %, Btw %, Afval %, Leverancier, Artikelnummer, Link, Bijgewerkt en eventueel Groep. Bestaat een artikel al bij die leverancier, dan wordt alleen de prijs bijgewerkt. Je eigen opslag en snijverlies blijven staan.
      </p>
      <form action={verstuur} className="rij" style={{ marginTop: 10 }}>
        <input type="file" name="bestand" accept=".csv,text/csv" required aria-label="CSV-bestand" style={{ width: "auto" }} />
        <Knop className="knop">Inlezen</Knop>
      </form>
      {uit && (
        <p role={uit.fout ? "alert" : "status"} style={{ marginTop: 12 }}>
          {uit.fout ??
            `Klaar: ${aantal(uit.nieuw, "nieuw item", "nieuwe items")}, ${uit.bijgewerkt.toLocaleString("nl-NL")} bijgewerkt, ${uit.gelijk.toLocaleString("nl-NL")} ongewijzigd.` +
              (uit.afgewezen.length ? ` ${aantal(uit.afgewezen.length, "regel", "regels")} overgeslagen zonder naam of prijs (regel ${uit.afgewezen.slice(0, 10).join(", ")}${uit.afgewezen.length > 10 ? ", …" : ""}).` : "")}
        </p>
      )}
    </details>
  )
}
