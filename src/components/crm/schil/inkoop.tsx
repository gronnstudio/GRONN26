"use client"

import { useRouter } from "next/navigation"
import { Venster } from "./venster"

/** Een inkoopfactuur erbij, met de PDF of foto. Gaat naar /api/crm/inkoop: een server-actie stopt bij 1 MB. */
export function InkoopErbij({ klanten, leveranciers, nu, klantId, className, begin }: { klanten: { id: string; naam: string }[]; leveranciers: string[]; nu: string; klantId?: string; className?: string; begin?: boolean }) {
  const router = useRouter()
  return (
    <Venster
      knop="Inkoop erbij"
      className={className}
      begin={begin}
      titel="Inkoop erbij"
      actie={async (d) => {
        const r = await fetch("/api/crm/inkoop", { method: "POST", body: d }).catch(() => null)
        if (!r?.ok) return ((await r?.json().catch(() => null)) as { fout?: string } | null)?.fout ?? "Bewaren lukte niet. Probeer het opnieuw."
        router.refresh()
      }}
    >
      <label className="heel">Leverancier<input name="leverancier" required list="inkoop-leveranciers" autoComplete="off" /></label>
      <datalist id="inkoop-leveranciers">{leveranciers.map((l) => <option key={l} value={l} />)}</datalist>
      <label>Bedrag in euro<input name="bedrag" required inputMode="decimal" /></label>
      <label>Dat bedrag is<select name="metbtw" defaultValue="1"><option value="1">met btw</option><option value="0">zonder btw</option></select></label>
      <label className="heel">Voor welke klant?<select name="klantId" defaultValue={klantId ?? ""}><option value="">Geen klant, algemene kosten</option>{klanten.map((k) => <option key={k.id} value={k.id}>{k.naam}</option>)}</select></label>
      <label className="heel">Wat heb je gekocht?<input name="omschrijving" /></label>
      <label className="heel">Factuur als PDF of foto, tot 4 MB<input name="bestand" type="file" accept="application/pdf,image/jpeg,image/png" /></label>
      <label>Datum<input name="datum" type="date" required defaultValue={nu} /></label>
      <label>Betalen voor<input name="vervalt" type="date" /></label>
      <label className="aan heel"><input name="betaald" type="checkbox" value="1" />Al betaald</label>
      <details className="uitklap heel">
        <summary>Factuurnummer en btw</summary>
        <div className="velden">
          <label>Factuurnummer<input name="nummer" /></label>
          <label>Btw<select name="btw" defaultValue="21"><option value="21">21%</option><option value="9">9%</option><option value="0">0%</option></select></label>
          <label className="heel">Btw-bedrag in euro<input name="btwbedrag" inputMode="decimal" /><span className="dim">Alleen nodig als er 9% en 21% op één factuur staan.</span></label>
        </div>
      </details>
    </Venster>
  )
}
