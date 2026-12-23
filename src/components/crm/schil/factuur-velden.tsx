"use client"

import { useState } from "react"

/** De velden van een nieuwe factuur. Je ziet alleen wat bij je keuze hoort: een deel van een offerte, of een eigen regel. */
export function FactuurVelden({ offertes, nummer, nu }: { offertes: { link: string; naam: string; rest: number }[]; nummer: string; nu: string }) {
  const [bron, setBron] = useState(offertes.at(-1)?.link ?? "")
  const o = offertes.find((x) => x.link === bron)
  return (
    <>
      <label className="heel">
        Waarvoor is de factuur?
        <select name="bron" value={bron} onChange={(e) => setBron(e.target.value)}>
          {offertes.map((x) => <option key={x.link} value={x.link}>{x.naam}</option>)}
          <option value="">Iets anders, zonder offerte</option>
        </select>
      </label>
      {o ? (
        <>
          <label>Hoeveel procent?<input key={o.link} name="procent" inputMode="decimal" required defaultValue={String(o.rest).replace(".", ",")} /></label>
          <label>Naam van dit deel<input name="label" placeholder="Bijvoorbeeld termijn 1 van 3" /></label>
        </>
      ) : (
        <>
          <label className="heel">Omschrijving<input name="omschrijving" required placeholder="Bijvoorbeeld snoeiwerk 4 november" /></label>
          <label>Bedrag in euro<input name="bedrag" inputMode="decimal" required /></label>
          <label>Dat bedrag is<select name="metbtw" defaultValue="1"><option value="1">met btw</option><option value="0">zonder btw</option></select></label>
          <label>Btw<select name="btw" defaultValue="21"><option value="21">21%</option><option value="9">9%</option><option value="0">0%</option></select></label>
        </>
      )}
      <label>Factuurnummer<input name="nummer" required defaultValue={nummer} /></label>
      <label>Datum<input name="datum" type="date" required defaultValue={nu} /></label>
      <label className="heel">Titel op de factuur<input name="titel" placeholder={o ? "Leeg laten: de titel van de offerte" : "Mag leeg blijven"} /></label>
    </>
  )
}
