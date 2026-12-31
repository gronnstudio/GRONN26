import type { Metadata } from "next"
import Link from "next/link"
import { Deel, Kop } from "@/components/crm/schil/delen"
import { Doe, Venster } from "@/components/crm/schil/venster"
import { leesPapierwinkel } from "@/lib/beheer/papierwinkel"
import { zoekIn } from "@/lib/crm/papierwinkel"
import { stukErbij, stukWeg } from "./acties"

export const metadata: Metadata = { title: "Papierwinkel" }
export const dynamic = "force-dynamic"

const buiten = (href: string) => (href.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})

export default async function Papierwinkel({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const [p, alles] = await Promise.all([searchParams, leesPapierwinkel()])
  const zoek = typeof p.q === "string" ? p.q.trim() : ""
  const rubrieken = zoekIn(alles, zoek)

  return (
    <main className="nc">
      <Kop titel="Papierwinkel" sub="Al je documenten bij elkaar, met wat erin staat. Klik op een document om het te openen.">
        <Venster knop="Document erbij" titel="Document erbij" uitleg="Plak de link uit Drive." actie={stukErbij}>
          <label>Naam<input name="titel" required maxLength={120} autoComplete="off" /></label>
          <label>Link<input name="href" type="url" required maxLength={500} /></label>
          <label className="heel">Wat staat erin?<textarea name="tekst" rows={3} required maxLength={600} /></label>
          <label>Voor wie<input name="voor" maxLength={80} autoComplete="off" /></label>
          <label>Waar hoort het bij?<select name="rubriek">{[...new Set([...alles.map((r) => r.naam), "Overig"])].map((n) => <option key={n}>{n}</option>)}</select></label>
        </Venster>
      </Kop>
      <form action="/dashboard/papierwinkel" role="search" className="rij los zoekrij">
        <input type="search" name="q" defaultValue={zoek} aria-label="Zoek in je documenten" placeholder="Zoek in je documenten" />
        <button className="knop">Zoeken</button>
      </form>
      {zoek && (
        <p className="dim gevonden" style={{ marginTop: 14 }}>
          {rubrieken.flatMap((r) => r.stukken).length} gevonden met &quot;{zoek}&quot;. <Link href="/dashboard/papierwinkel">Alles tonen</Link> of <Link href={`/dashboard/drive?q=${encodeURIComponent(zoek)}`}>zoeken in heel Drive</Link>
        </p>
      )}
      {!zoek && alles.length === 0 && <p className="leeg">Nog geen documenten.</p>}
      <div className="papier">
        {rubrieken.map((r) => (
          <Deel key={r.naam} titel={r.naam} rechts={r.map ? <a href={r.map} className="link" {...buiten(r.map)} aria-label={`Hele map ${r.naam}`}>Hele map</a> : undefined}>
            <ul className="lijst">
              {r.stukken.map((s) => (
                <li key={`${s.titel} ${s.href}`}>
                  <a href={s.href} className="linkregel" {...buiten(s.href)}><b>{s.titel}</b><span>{s.tekst}</span>{s.voor && <span className="dim klein">Voor {s.voor}</span>}</a>
                  {s.eigen && <Doe actie={stukWeg.bind(null, r.naam, s.titel, s.href)} className="link klein" aria-label={`${s.titel} weghalen`}>Weg</Doe>}
                </li>
              ))}
            </ul>
          </Deel>
        ))}
      </div>
    </main>
  )
}
