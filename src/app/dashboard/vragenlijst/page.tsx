import type { Metadata } from "next"
import { Kop } from "@/components/crm/schil/delen"
import { Venster, Vorm } from "@/components/crm/schil/venster"
import { leesVragenlijst } from "@/lib/beheer/vragenlijst"
import { SOORT_NAAM, VRAAG_SOORTEN, alleVragen, type Vraag } from "@/lib/crm/vragenlijst"
import { bewaarCategorie, bewaarDiensten, nieuweCategorie } from "./acties"

// De vragen die je bij een opname stelt (ADR 0008). Per categorie één formulier,
// zodat bewaren nooit iets anders overschrijft.
export const metadata: Metadata = { title: "Vragenlijst" }
export const dynamic = "force-dynamic"

function AlleenBij({ naam, diensten, gekozen }: { naam: string; diensten: string[]; gekozen?: string[] }) {
  return (
    <details className="uitklap">
      <summary>{gekozen?.length ? `Alleen bij ${gekozen.join(", ").toLowerCase()}` : "Altijd stellen"}</summary>
      <div className="vinken">
        {diensten.map((d) => (
          <label key={d} className="aan"><input type="checkbox" name={naam} value={d} defaultChecked={gekozen?.includes(d)} />{d}</label>
        ))}
      </div>
    </details>
  )
}

function VraagVelden({ p, v, diensten }: { p: string; v?: Vraag; diensten: string[] }) {
  return (
    <fieldset className="vraag">
      <legend className="weg-uit-beeld">{v?.tekst ?? "Nieuwe vraag"}</legend>
      <div className="velden">
        <label>{v ? (v.vervallen ? "Vraag, wordt niet meer gesteld" : "Vraag") : "Nieuwe vraag"}<input name={`${p}tekst`} maxLength={200} defaultValue={v?.tekst} /></label>
        <label>Antwoord<select name={`${p}soort`} defaultValue={v?.soort ?? "jnov"}>{VRAAG_SOORTEN.map((s) => <option key={s} value={s}>{SOORT_NAAM[s]}</option>)}</select></label>
        <label>Uitleg erbij<input name={`${p}hulp`} maxLength={200} defaultValue={v?.hulp} /></label>
      </div>
      <details className="uitklap">
        <summary>Meer over deze vraag</summary>
        <div className="velden">
          <label>Keuzes, elk op een regel<textarea name={`${p}opties`} defaultValue={v?.opties?.join("\n")} /></label>
          <label>Eenheid bij een getal<input name={`${p}eenheid`} maxLength={12} defaultValue={v?.eenheid} /></label>
          <div style={{ paddingTop: 14 }}>
            <label className="aan"><input type="checkbox" name={`${p}snel`} value="1" defaultChecked={v?.snel} />Ook in de snelle opname</label>
            {v && <label className="aan"><input type="checkbox" name={`${p}vervallen`} value="1" defaultChecked={v.vervallen} />Niet meer stellen</label>}
          </div>
        </div>
        <AlleenBij naam={`${p}toonBij`} diensten={diensten} gekozen={v?.toonBij} />
      </details>
    </fieldset>
  )
}

export default async function VragenlijstPagina() {
  const lijst = await leesVragenlijst()
  const aantal = alleVragen(lijst).filter((v) => !v.vervallen).length
  return (
    <main className="nc">
      <Kop titel="Vragenlijst" sub={`${aantal} vragen voor de opname van een tuin. Wat je hier aanpast geldt voor nieuwe opnames, oude antwoorden blijven staan.`}>
        <Venster knop="Categorie erbij" className="knop vol" titel="Categorie erbij" actie={nieuweCategorie}>
          <label className="heel">Naam<input name="naam" required maxLength={80} autoComplete="off" /></label>
        </Venster>
      </Kop>
      <ul className="lijst" style={{ marginTop: 24 }}>
        <li>
          <details className="categorie">
            <summary className="kort"><b>Werkzaamheden</b><span className="dim">{lijst.diensten.length} soorten werk</span></summary>
            <Vorm key={lijst.versie} actie={bewaarDiensten}>
              <label style={{ maxWidth: 460 }}>Elk soort werk op een regel<textarea name="diensten" rows={8} defaultValue={lijst.diensten.join("\n")} /></label>
              <p className="dim klein" style={{ marginTop: 8 }}>Geef je iets een andere naam, kies het dan opnieuw bij de vragen die er alleen bij horen.</p>
            </Vorm>
          </details>
        </li>
        {lijst.categorieen.map((c) => (
          <li key={c.id}>
            <details className="categorie">
              <summary className="kort"><b>{c.naam.replace(/^[A-Z] · /, "")}</b><span className="dim">{c.vragen.filter((v) => !v.vervallen).length} vragen</span></summary>
              <Vorm key={lijst.versie} actie={bewaarCategorie.bind(null, c.id)}>
                <label style={{ maxWidth: 460 }}>Naam van de categorie<input name="naam" maxLength={80} defaultValue={c.naam} /></label>
                <AlleenBij naam="toonBij" diensten={lijst.diensten} gekozen={c.toonBij} />
                {c.vragen.map((v) => <VraagVelden key={v.id} p={`v-${v.id}-`} v={v} diensten={lijst.diensten} />)}
                <VraagVelden p="nieuw-" diensten={lijst.diensten} />
              </Vorm>
            </details>
          </li>
        ))}
      </ul>
    </main>
  )
}
