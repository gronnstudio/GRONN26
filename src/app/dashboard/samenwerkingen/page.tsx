import type { Metadata } from "next"
import { Chips, Deel, Kop, kort } from "@/components/crm/schil/delen"
import { Doe, Knop, KopieerTekst, Venster } from "@/components/crm/schil/venster"
import { leesSamenwerkingen } from "@/lib/beheer/samenwerkingen"
import { vandaagNL } from "@/lib/crm/overzicht"
import type { Regel } from "@/lib/crm/samenwerking"
import { afspraakErbij, documentErbij, partnerErbij, puntErbij, puntKlaar, puntWeg, regelWeg, zetStand } from "./acties"

export const metadata: Metadata = { title: "Samenwerkingen" }
export const dynamic = "force-dynamic"

function Regels({ lijst, weg }: { lijst: Regel[]; weg?: (titel: string) => () => Promise<void> }) {
  return <ul className="lijst">{lijst.map((r) => <li key={r.titel} className="linkregel"><b>{r.titel}</b><span>{r.tekst}</span>{r.eigen && weg && <Doe actie={weg(r.titel)} className="link klein" aria-label={`${r.titel} weghalen`}>Weg</Doe>}</li>)}</ul>
}

const PartnerErbij = () => (
  <Venster knop="Partner erbij" titel="Partner erbij" uitleg="Je begint met een vaste lijst: verzekering, btw, overeenkomst en betalen." actie={partnerErbij}>
    <label>Naam<input name="naam" required maxLength={80} autoComplete="off" /></label>
    <label>Wat doet hij of zij?<input name="sub" maxLength={160} autoComplete="off" /></label>
  </Venster>
)

export default async function Samenwerkingen({ searchParams }: { searchParams: Promise<{ met?: string }> }) {
  const [{ met }, alle] = await Promise.all([searchParams, leesSamenwerkingen()])
  const s = alle.find((x) => x.id === met) ?? alle[0]
  if (!s)
    return (
      <main className="nc">
        <Kop titel="Samenwerkingen"><PartnerErbij /></Kop>
        <p className="leeg">Nog geen samenwerkingen.</p>
      </main>
    )
  const nu = vandaagNL()
  const groepen = [...new Set(s.punten.map((p) => p.groep))]
  const klaar = s.punten.filter((p) => p.klaar).length

  return (
    <main className="nc">
      <Kop titel={s.naam} sub={[s.sub, s.datum && `bijgewerkt ${kort(s.datum, nu)}`].filter(Boolean).join(", ")}><PartnerErbij /></Kop>
      {alle.length > 1 && (
        <div style={{ marginTop: 18 }}>
          <Chips label="Samenwerking" keuzes={alle.map((x) => x.naam)} nu={s.naam} href={(n) => `/dashboard/samenwerkingen?met=${alle.find((x) => x.naam === n)!.id}`} />
        </div>
      )}
      <Deel titel="Stand van zaken" rechts={<Venster key={s.stand} knop="Aanpassen" className="link" titel="Stand van zaken" actie={zetStand.bind(null, s.id)}><label className="heel">Hoe staat het ervoor?<textarea name="stand" rows={6} maxLength={1000} defaultValue={s.stand} /></label></Venster>}>
        <p style={{ maxWidth: "68ch" }}>{s.stand || <span className="dim">Nog niets opgeschreven.</span>}</p>
      </Deel>

      <div className="twee">
        <div>
          {groepen.map((g, i) => (
            <Deel
              key={g}
              titel={g}
              rechts={
                i === 0 ? (
                  <Venster knop="Punt erbij" className="link" titel="Punt erbij" actie={puntErbij.bind(null, s.id)}>
                    <label className="heel">Wat moet er gebeuren?<input name="naam" required maxLength={160} /></label>
                    <label>Wie<input name="wie" maxLength={60} /></label>
                    <label>Waar hoort het bij?<select name="groep">{groepen.map((x) => <option key={x}>{x}</option>)}</select></label>
                  </Venster>
                ) : undefined
              }
            >
              {i === 0 && <p className="dim">{klaar} van de {s.punten.length} punten geregeld</p>}
              <ul className="lijst">
                {s.punten.filter((p) => p.groep === g).map((p) => (
                  <li key={p.id} className="stap afvink">
                    <form action={puntKlaar.bind(null, s.id, p.id, !p.klaar)}>
                      <Knop role="checkbox" aria-checked={p.klaar} className="vink">
                        <span><b>{p.naam}</b>{p.uitleg && <small>{p.uitleg}</small>}</span>
                      </Knop>
                    </form>
                    {p.wie && <span className="dim klein">{p.wie}</span>}
                    {p.eigen && p.klaar && <Doe actie={puntWeg.bind(null, s.id, p.id)} className="link klein">Weg</Doe>}
                  </li>
                ))}
              </ul>
            </Deel>
          ))}
        </div>
        <aside>
          <Deel
            titel="Documenten"
            rechts={
              <Venster knop="Document erbij" className="link" titel="Document erbij" uitleg="Plak de link uit Drive." actie={documentErbij.bind(null, s.id)}>
                <label>Naam<input name="titel" required maxLength={120} /></label>
                <label>Link<input name="href" type="url" required maxLength={500} /></label>
              </Venster>
            }
          >
            {s.bestanden.length > 0 ? (
              <ul className="lijst">
                {s.bestanden.map((b) => (
                  <li key={b.href}><a href={b.href} className="linkregel" {...(b.href.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})}><b>{b.titel}</b>{b.tekst && <span className="dim">{b.tekst}</span>}</a>{b.eigen && <Doe actie={regelWeg.bind(null, s.id, "bestanden", b.titel)} className="link klein" aria-label={`${b.titel} weghalen`}>Weg</Doe>}</li>
                ))}
              </ul>
            ) : <p className="dim">Nog geen documenten.</p>}
          </Deel>
          <Deel
            titel="Wat is afgesproken"
            rechts={
              <Venster knop="Afspraak erbij" className="link" titel="Afspraak erbij" actie={afspraakErbij.bind(null, s.id)}>
                <label className="heel">Waarover?<input name="titel" required maxLength={120} /></label>
                <label className="heel">Wat spreken jullie af?<textarea name="tekst" rows={3} required maxLength={2000} /></label>
              </Venster>
            }
          >
            {s.afspraken.length > 0 ? <Regels lijst={s.afspraken} weg={(t) => regelWeg.bind(null, s.id, "afspraken", t)} /> : <p className="dim">Nog geen afspraken.</p>}
          </Deel>
          {s.klus.length > 0 && <Deel titel="De eerste klus samen"><Regels lijst={s.klus} /></Deel>}
          {s.berichten.length > 0 && (
            <Deel titel="Berichten om te sturen">
              <ul className="lijst">
                {s.berichten.map((b) => (
                  <li key={b.titel} className="linkregel"><b>{b.titel}</b><span style={{ whiteSpace: "pre-line" }}>{b.tekst}</span><KopieerTekst tekst={b.tekst} wat={b.titel} /></li>
                ))}
              </ul>
            </Deel>
          )}
        </aside>
      </div>
    </main>
  )
}
