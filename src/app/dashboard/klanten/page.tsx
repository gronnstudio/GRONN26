import type { Metadata } from "next"
import { Deel, Kop } from "@/components/crm/schil/delen"
import { BreinVelden } from "@/components/crm/schil/brein"
import { DossierLade } from "@/components/crm/schil/dossier"
import { KlantTabel } from "@/components/crm/schil/klanttabel"
import { Venster } from "@/components/crm/schil/venster"
import { BRONNEN, KLANT_SOORTEN, isOpen, leesKlanten } from "@/lib/beheer/klanten"
import { leesSamenwerkingen } from "@/lib/beheer/samenwerkingen"
import { isOnderhoud } from "@/lib/crm/agenda"
import { BREIN } from "@/lib/crm/brein"
import { STRAAL, klantrij, kmVan } from "@/lib/crm/dossier"
import { vandaagNL } from "@/lib/crm/overzicht"
import { nieuweKlant } from "./acties"

export const metadata: Metadata = { title: "Klanten" }
export const dynamic = "force-dynamic"

/** De afstandslijn loopt tot hier; wie verder woont staat op het eind. */
const VERST = 50

export default async function Klanten({ searchParams }: { searchParams: Promise<{ dossier?: string; nieuw?: string }> }) {
  const [{ dossier, nieuw }, klanten, samen] = await Promise.all([searchParams, leesKlanten(), leesSamenwerkingen()])
  const nu = vandaagNL()
  const actief = klanten.filter((k) => isOpen(k.fase) || isOnderhoud(k)).map((k) => ({ id: k.id, naam: k.naam, km: kmVan(k) }))
  const ver = actief.filter((k) => k.km !== undefined && k.km > STRAAL)
  const zonder = actief.filter((k) => k.km === undefined).length
  return (
    <main className="nc">
      <Kop titel="Klanten" sub={`${klanten.length} in totaal`}>
        <Venster key={nieuw ?? "dicht"} knop="Klant erbij" className="knop vol" titel="Klant erbij" uitleg="Alleen de naam is nodig. Bestaat deze klant al, dan open je de bestaande kaart." actie={nieuweKlant} begin={nieuw === "1"}>
          <p className="heel waarschuwing"><b>Niet vergeten:</b> {BREIN[0].punten.map((p) => p.naam.charAt(0).toLowerCase() + p.naam.slice(1)).join(", ")}.</p>
          <label className="heel">Naam<input name="naam" required maxLength={80} autoComplete="off" /></label>
          <label>Telefoon<input name="telefoon" type="tel" autoComplete="off" /></label>
          <label>E-mail<input name="email" type="email" autoComplete="off" /></label>
          <label className="heel">Wat wil de klant?<input name="wat" maxLength={200} /></label>
          <label>Plaats<input name="plaats" maxLength={60} /></label>
          <label>Binnen via<select name="bron" defaultValue="WhatsApp">{BRONNEN.map((b) => <option key={b}>{b}</option>)}</select></label>
          <label>Soort<select name="soort">{KLANT_SOORTEN.map((s) => <option key={s}>{s}</option>)}</select></label>
          <BreinVelden partners={samen.map((s) => s.naam)} />
        </Venster>
      </Kop>
      <div className="stapel">
        <section>
          <KlantTabel rijen={klanten.map((k) => klantrij(k, nu)).sort((a, b) => Number(b.open) - Number(a.open) || a.naam.localeCompare(b.naam, "nl"))} nu={nu} leeg="Hier staat nog niemand. Zet je eerste klant erin met Klant erbij." />
        </section>
        <Deel titel={`Binnen ${STRAAL} km van Stein`}>
          <div className="afstand" aria-hidden>
            {actief.map((k) => k.km !== undefined && <i key={k.id} title={`${k.naam}, ${k.km} km`} data-ver={k.km > STRAAL || undefined} style={{ left: `${(Math.min(k.km, VERST) / VERST) * 100}%` }} />)}
            <u style={{ left: `${(STRAAL / VERST) * 100}%` }} />
            {[0, 15, STRAAL, VERST].map((n) => <span key={n} style={{ left: `${(n / VERST) * 100}%` }}>{n} km</span>)}
          </div>
          <p>{ver.length ? <span className="rood">Buiten de {STRAAL} km: {ver.map((k) => `${k.naam} (${k.km} km)`).join(", ")}.</span> : actief.length > zonder ? "Al het werk ligt binnen je gebied." : "Nog geen klus met een bekende afstand."}{zonder > 0 && <span className="dim"> Bij {zonder} {zonder === 1 ? "klant" : "klanten"} is de afstand nog niet bekend.</span>}</p>
        </Deel>
      </div>
      <DossierLade id={dossier} klanten={klanten} nu={nu} />
    </main>
  )
}
