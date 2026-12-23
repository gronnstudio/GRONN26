import type { Metadata } from "next"
import { CatalogusImport } from "@/components/crm/catalogus-import"
import { Kop, Tabel, hoofd, kort } from "@/components/crm/schil/delen"
import { Doe, Venster } from "@/components/crm/schil/venster"
import { leesCatalogus } from "@/lib/beheer/catalogus"
import { BTW_TARIEVEN, EENHEDEN, SOORTEN, isSoort, type Soort } from "@/lib/crm/calculatie"
import { zoekItems, type Item } from "@/lib/crm/catalogus"
import { toonDecimaal } from "@/lib/crm/geld"
import { vandaagNL } from "@/lib/crm/overzicht"
import { euro } from "@/lib/format"
import { bewaarCatalogusItem, catalogusItemWeg, importeerCatalogus, nieuwCatalogusItem } from "./acties"

// Wat je inkoopt en wat het kost. Het rekenblad leest hieruit. Een andere prijs bewaart de oude erbij.
export const metadata: Metadata = { title: "Catalogus" }
export const dynamic = "force-dynamic"

// Met de prijslijsten erin zijn het duizenden regels; zoveel tegelijk is genoeg om te lezen.
const TONEN = 100

function Velden({ i }: { i?: Item }) {
  return (
    <>
      <label className="heel">Naam<input name="naam" required maxLength={120} defaultValue={i?.naam} /></label>
      <label>Inkoop zonder btw, in euro<input name="inkoop" inputMode="decimal" required defaultValue={i && toonDecimaal(i.inkoop, 2, 2)} /></label>
      <label>Per<input name="eenheid" list="eenheden" maxLength={12} defaultValue={i?.eenheid ?? "st"} /></label>
      <label>Soort<select name="soort" defaultValue={i?.soort}>{(Object.keys(SOORTEN) as Soort[]).map((s) => <option key={s} value={s}>{SOORTEN[s].naam}</option>)}</select></label>
      <label>Leverancier<input name="leverancier" maxLength={80} defaultValue={i?.leverancier} /></label>
      <label>Opslag, in procent<input name="opslag" inputMode="decimal" defaultValue={i && toonDecimaal(i.opslag, 2)} /></label>
      <label>Snijverlies, in procent<input name="afval" inputMode="decimal" defaultValue={i && toonDecimaal(i.afval, 2)} /></label>
      <label>Btw<select name="btw" defaultValue={i?.btw ?? 2100}>{BTW_TARIEVEN.map((b) => <option key={b} value={b}>{b / 100}%</option>)}</select></label>
      <label>Artikelnummer<input name="sku" maxLength={40} defaultValue={i?.sku} /></label>
      <label className="heel">Link<input name="link" type="url" maxLength={300} defaultValue={i?.link} /></label>
      <label className="heel">Notitie<input name="notitie" maxLength={300} defaultValue={i?.notitie} /></label>
    </>
  )
}

export default async function Catalogus({ searchParams }: { searchParams: Promise<{ soort?: string; q?: string; nieuw?: string }> }) {
  const [{ soort, q, nieuw }, alle] = await Promise.all([searchParams, leesCatalogus()])
  const nu = vandaagNL()
  const gevonden = zoekItems(alle, q ?? "").filter((i) => !soort || i.soort === soort).sort((a, b) => a.naam.localeCompare(b.naam, "nl"))
  const items = gevonden.slice(0, TONEN)
  const nl = (n: number) => n.toLocaleString("nl-NL")
  return (
    <main className="nc">
      <Kop titel="Catalogus" sub="Je inkoopprijzen zonder btw. Een calculatie die al bewaard is, houdt de prijs van toen.">
        <Venster key={nieuw ?? "dicht"} knop="Artikel erbij" className="knop vol" titel="Artikel erbij" actie={nieuwCatalogusItem} begin={nieuw === "1"}><Velden /></Venster>
        <a href="/dashboard/catalogus/export" download className="knop">Naar Excel</a>
      </Kop>
      <datalist id="eenheden">{EENHEDEN.map((e) => <option key={e} value={e} />)}</datalist>
      <form action="/dashboard/catalogus" role="search" className="rij los zoekrij" style={{ marginTop: 22 }}>
        <input name="q" type="search" defaultValue={q} aria-label="Zoek een artikel" placeholder="Naam, leverancier of nummer" />
        <select name="soort" defaultValue={soort && isSoort(soort) ? soort : ""} aria-label="Soort"><option value="">Alle soorten</option>{Object.entries(SOORTEN).map(([id, s]) => <option key={id} value={id}>{s.naam}</option>)}</select>
        <button className="knop">Zoek</button>
      </form>
      <p role="status" data-stil className="dim klein" style={{ marginTop: 12 }}>
        {gevonden.length > TONEN ? `De eerste ${TONEN} van ${nl(gevonden.length)} artikelen. Zoek om er minder te zien.` : `${nl(gevonden.length)} van ${nl(alle.length)} artikelen`}
      </p>
      <Tabel
        kop={["Artikel", "Soort", "Leverancier", "Bijgewerkt", "Inkoop", ""]}
        rechts={[4, 5]}
        leeg="Niets gevonden. Zoek op iets anders of zet het artikel erbij."
        rijen={items.map((i) => ({
          id: i.id,
          cellen: [
            <span key="n">{i.naam}<small>{[i.groep, i.sku && `art. ${i.sku}`, i.notitie].filter(Boolean).join(", ")}</small></span>,
            SOORTEN[i.soort].naam,
            i.leverancier || null,
            <span key="d" className="dag">{hoofd(kort(i.bijgewerkt, nu))}</span>,
            <span key="p">{euro(i.inkoop / 100)} per {i.eenheid}{i.historie[0] && <small>Eerder {euro(i.historie[0].inkoop / 100)}</small>}</span>,
            <span key="a" className="rij acties">
              <Venster knop={<>Wijzig<span className="weg-uit-beeld">: {i.naam}</span></>} titel={i.naam} actie={bewaarCatalogusItem.bind(null, i.id)}>
                <Velden i={i} />
                {i.historie.length > 0 && <p className="heel dim klein" style={{ marginTop: 14 }}>Eerder: {i.historie.map((h) => `${euro(h.inkoop / 100)} op ${kort(h.datum, nu)}${h.leverancier ? ` bij ${h.leverancier}` : ""}`).join("; ")}</p>}
              </Venster>
              <Doe actie={catalogusItemWeg.bind(null, i.id)} klaar="Weggehaald" className="link">Weg<span className="weg-uit-beeld">: {i.naam}</span></Doe>
            </span>,
          ],
        }))}
      />
      <CatalogusImport actie={importeerCatalogus} />
    </main>
  )
}
