import type { Metadata } from "next"
import Link from "next/link"
import { Deel, Kop, kort } from "@/components/crm/schil/delen"
import { Vorm } from "@/components/crm/schil/venster"
import { TODOS } from "@/lib/beheer/data"
import { leesTeksten } from "@/lib/beheer/teksten"
import { DIENSTEN } from "@/lib/crm/klant"
import { vandaagNL } from "@/lib/crm/overzicht"
import { DOCUMENTEN } from "@/lib/data/legal"
import { bewaarCapaciteit } from "../dossier-acties"
import { bewaarReviewLink, bewaarVasteTeksten } from "../geld/acties"

export const metadata: Metadata = { title: "Instellingen" }
export const dynamic = "force-dynamic"

export default async function Instellingen() {
  const teksten = await leesTeksten()
  const nu = vandaagNL()
  const documenten = [
    ...DOCUMENTEN.map(({ doc, pagina, pdf }) => ({ titel: doc.title, sub: `${doc.status === "vastgesteld" ? "Vastgesteld" : "Concept"}, ${kort(doc.updated, nu)}`, pagina, pdf })),
    { titel: "Fototoestemming", sub: "Leeg formulier", pagina: "", pdf: "GRONN-fototoestemming.pdf" },
  ]
  return (
    <main className="nc">
      <Kop titel="Instellingen">
        <Link href="/" className="knop">Naar de website</Link>
        <a href="/api/uitloggen" className="knop">Uitloggen</a>
      </Kop>
      <div className="twee dicht">
        <div>
          <Deel titel="Vaste teksten op je offertes">
            <p className="dim">Schrijf {"{naam}"} waar de naam van de klant moet komen.</p>
            <Vorm key={teksten.begin + teksten.slot} actie={bewaarVasteTeksten}>
              <label>Bovenaan<textarea name="begin" rows={5} defaultValue={teksten.begin} /></label>
              <label>Onderaan<textarea name="slot" rows={5} defaultValue={teksten.slot} /></label>
            </Vorm>
          </Deel>
          <Deel titel="Reviews op Google">
            <p className="dim">Deze link komt in het bericht dat twee weken na een oplevering voor je klaarstaat. Je vindt hem in je Bedrijfsprofiel, bij Om reviews vragen.</p>
            <Vorm key={teksten.review} actie={bewaarReviewLink}>
              <label>Link naar je reviews<input name="review" type="url" inputMode="url" maxLength={300} defaultValue={teksten.review} placeholder="https://g.page/r/…/review" /></label>
            </Vorm>
          </Deel>
          <Deel titel="Nog te regelen">
            <ul className="lijst">
              {TODOS.map((t) => (
                <li key={t.wat} style={{ padding: "12px 0" }}><b>{t.wat}</b>{t.dringend && <span className="rood"> (eerst)</span>}<p className="dim">{t.waarom}</p><p className="klein">{t.kosten}</p></li>
              ))}
            </ul>
          </Deel>
        </div>
        <aside>
          <Deel titel="Ruimte per seizoen">
            <p className="dim" id="ruimte">Hoeveel uur heb je in een half jaar? Op het overzicht zie je dan wat er nog past.</p>
            <Vorm key={JSON.stringify(teksten.capaciteit)} actie={bewaarCapaciteit}>
              {DIENSTEN.map((d) => <label key={d}>{d}<input name={d} type="number" inputMode="numeric" min={0} max={2000} defaultValue={teksten.capaciteit[d] || ""} /></label>)}
            </Vorm>
          </Deel>
          <Deel titel="Documenten">
            <ul className="lijst">
              {documenten.map((d) => (
                <li key={d.titel} className="kort">
                  <span>{d.pagina ? <Link href={d.pagina}>{d.titel}</Link> : d.titel}<br /><span className="dim klein">{d.sub}</span></span>
                  <a href={`/documenten/${d.pdf}`} download className="link">PDF<span className="weg-uit-beeld"> van {d.titel}</span></a>
                </li>
              ))}
            </ul>
            <a href="/documenten/GRONN-bijlagen-particulier.zip" download className="link">Alle bijlagen voor een offerte</a>
          </Deel>
        </aside>
      </div>
    </main>
  )
}
