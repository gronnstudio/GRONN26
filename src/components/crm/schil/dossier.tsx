import Link from "next/link"
import { bewaarConcept, bewaarDossier } from "@/app/dashboard/dossier-acties"
import { stapGedaan, zetStap } from "@/app/dashboard/klanten/acties"
import { PLANTGROEP_ICONEN, PLANTGROEP_VOLGORDE } from "@/lib/iconen"
import { DOORLICHTING_PRIJS, STRAAL, VERREKEN_VANAF, dienstVan, groepNaam, kmVan, letOp, plek, seizoenVan, seizoenen, teVerrekenen, vastePrijs } from "@/lib/crm/dossier"
import { reken } from "@/lib/crm/calculatie"
import { moodboardVan, BEELDSOORTEN, DIENSTEN, laatsteCalculatie, type Klant } from "@/lib/crm/klant"
import { contactKnoppen, plusDagen } from "@/lib/crm/overzicht"
import { euro } from "@/lib/format"
import { Feiten, hoofd, kort } from "./delen"
import { GroepIcoon } from "./groep"
import { Lade } from "./lade"
import { Doe, Venster } from "./venster"

/** Alles wat het overzicht over een klus wil weten, in één formulier. Staat in het dossier en op de klantpagina. */
export function DossierAanpassen({ k, nu, className = "knop" }: { k: Klant; nu: string; className?: string }) {
  const d = k.dossier
  const km = kmVan(k)
  const keuzes = [...new Set([...(d.seizoen ? [d.seizoen] : []), ...seizoenen(nu)])]
  return (
    <Venster key={JSON.stringify(d)} knop="Dossier aanpassen" className={className} titel={`Dossier van ${k.naam}`} actie={bewaarDossier.bind(null, k.id)}>
      <label>Dienst<select name="dienst" defaultValue={d.dienst}><option value="">Nog kiezen</option>{DIENSTEN.map((x) => <option key={x}>{x}</option>)}</select></label>
      <label>Plantgroep<select name="groep" defaultValue={d.groep}><option value="">Geen</option>{PLANTGROEP_VOLGORDE.map((x) => <option key={x} value={x}>{PLANTGROEP_ICONEN[x].naam.nl}</option>)}</select></label>
      <label>Seizoen<select name="seizoen" defaultValue={d.seizoen}><option value="">Volgens de planning</option>{keuzes.map((x) => <option key={x}>{x}</option>)}</select></label>
      <label>Kilometers vanaf Stein<input name="km" inputMode="numeric" maxLength={3} defaultValue={d.km} placeholder={km === undefined ? "" : `${km}, uit de plaats`} /></label>
      <label>Betaald voor de doorlichting<input name="doorlichting" inputMode="decimal" defaultValue={d.doorlichting ? String(d.doorlichting / 100).replace(".", ",") : ""} placeholder={`Meestal ${DOORLICHTING_PRIJS / 100}`} /></label>
      <label>Beeld bij deze klus<select name="beeld" defaultValue={d.beeld}><option value="">Geen</option>{BEELDSOORTEN.map((x) => <option key={x}>{x}</option>)}</select></label>
      <label className="heel aan"><input type="checkbox" name="verreken" defaultChecked={d.verreken || !d.doorlichting} />Doorlichting gaat nog van de offerte af</label>
      <label className="heel aan"><input type="checkbox" name="akkoord" defaultChecked={d.akkoord} />Toestemming van de klant, of label bij het beeld</label>
      <label className="heel aan"><input type="checkbox" name="schoon" defaultChecked={d.schoon} />Locatie en cameragegevens uit de foto&apos;s gehaald</label>
    </Venster>
  )
}

/** Het paneel rechts bij ?dossier=…, voor elke pagina met een klantentabel. */
export function DossierLade({ id, klanten, nu }: { id?: string; klanten: Klant[]; nu: string }) {
  const k = klanten.find((x) => x.id === id)
  if (!k) return null
  const pad = `/dashboard/klanten/${k.id}`
  const d = k.dossier
  const km = kmVan(k)
  const p = plek(k)
  const prijs = vastePrijs(k)
  const calc = laatsteCalculatie(k)?.v
  const btw = calc && prijs.offerte === calc.totaal / 100 ? reken(calc).btwTotaal : undefined
  const punten = letOp(k, nu)
  return (
    <Lade key={k.id} naam={k.naam}>
      <header>
        <h2>{k.naam}</h2>
        <p className="dim">{[k.fase, k.wat].filter(Boolean).join(", ")}</p>
        <div className="rij">
          <Link href={pad} className="knop vol">Open klantpagina</Link>
          {contactKnoppen(k).map((c) => <a key={c.label} href={c.href} className="knop" {...(c.href.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})}>{c.label}</a>)}
          {moodboardVan(k) && <a href={moodboardVan(k)} target="_blank" rel="noreferrer" className="knop">Bekijk moodboard</a>}
        </div>
      </header>
      {punten.length > 0 && (
        <section>
          <h3>Let op</h3>
          <ul>{punten.map((x) => <li key={x} className="rood">{x}</li>)}</ul>
        </section>
      )}
      <section>
        <h3>De klus</h3>
        <Feiten
          lijst={[
            ["Adres", [k.adres, k.plaats].filter(Boolean).join(", ") || "Nog niet bekend"],
            ["Afstand", km === undefined ? "Nog niet bekend" : `${km} km, ${km > STRAAL ? "buiten" : "binnen"} ${STRAAL} km`],
            ["Dienst", dienstVan(k) || "Nog kiezen"],
            ["Plantgroep", d.groep && <span className="dienst"><GroepIcoon groep={d.groep} />{groepNaam(k)}</span>],
            ["Seizoen", seizoenVan(k) || "Nog niet gepland"],
          ]}
        />
        <DossierAanpassen k={k} nu={nu} />
      </section>
      <section>
        <h3>Bodem, water en licht</h3>
        <Feiten lijst={[["Bodem", p.bodem || "Nog opmeten"], ["Water", p.water || "Nog opmeten"], ["Licht", p.licht || "Nog opmeten"]]} />
        <Link href={`${pad}?tab=tuinen`} className="link">Naar de opname</Link>
      </section>
      <section>
        <h3>Vaste prijs</h3>
        {prijs.offerte ? (
          <Feiten
            lijst={[
              ["Zonder btw", btw !== undefined && euro(prijs.offerte - btw / 100)],
              ["Btw", btw !== undefined && euro(btw / 100)],
              ["Offerte, incl. btw", euro(prijs.offerte)],
              ["Doorlichting eraf", prijs.eraf > 0 && `min ${euro(prijs.eraf)}`],
              ["Klant betaalt nog", prijs.eraf > 0 && <b>{euro(prijs.totaal)}</b>],
            ]}
          />
        ) : <p className="dim">Er is nog geen offerte.</p>}
        <p className="dim klein">{d.doorlichting ? `Doorlichting van ${euro(d.doorlichting / 100)} betaald, ${teVerrekenen(k) ? `gaat van een offerte boven ${euro(VERREKEN_VANAF)} af` : "al verrekend"}.` : "Geen betaalde doorlichting."}</p>
        <Link href={`${pad}?tab=stukken`} className="link">Offertes en facturen</Link>
      </section>
      <section>
        <h3>Beeld</h3>
        {d.beeld ? (
          <ul>
            <li>{d.beeld}</li>
            <li className={d.akkoord ? undefined : "rood"}>{d.beeld === "Echt werk" ? (d.akkoord ? "De klant geeft toestemming" : "Nog geen toestemming van de klant") : d.akkoord ? "Het label staat erbij" : "Zet het label erbij"}</li>
            <li className={d.schoon ? undefined : "rood"}>{d.schoon ? "Geen locatie of cameragegevens in de foto's" : "Haal de locatie nog uit de foto's"}</li>
          </ul>
        ) : <p className="dim">Er hoort nog geen beeld bij deze klus.</p>}
      </section>
      <section>
        <h3>Volgende stap</h3>
        <p>{k.volgende || k.opvolgen ? <>{hoofd(k.volgende || "Opvolgen")}{k.opvolgen && <span className={k.opvolgen < nu ? "rood" : "dim"}>, {kort(k.opvolgen, nu)}</span>}</> : <span className="dim">Nog geen volgende stap.</span>}</p>
        <div className="rij">
          {(k.volgende || k.opvolgen) && <Doe actie={stapGedaan.bind(null, k.id)} klaar="Gedaan">Gedaan</Doe>}
          <Venster key={k.volgende + k.opvolgen} knop={k.volgende ? "Stap aanpassen" : "Stap erbij"} titel="Volgende stap" uitleg="Op die dag staat hij vanzelf op het overzicht." actie={zetStap.bind(null, k.id)}>
            <label className="heel">Wat ga je doen?<input name="volgende" required maxLength={300} defaultValue={k.volgende} /></label>
            <label className="heel">Wanneer<input name="opvolgen" type="date" defaultValue={k.opvolgen || plusDagen(nu, 1)} /></label>
          </Venster>
          <Venster key={d.concept} knop={d.concept ? "Bericht aanpassen" : "Bericht schrijven"} titel={`Bericht voor ${k.naam}`} uitleg="Er gaat niets weg. Het bericht komt bij Drafts en log te staan, daar keur je het goed." actie={bewaarConcept.bind(null, k.id)}>
            <label className="heel">Bericht<textarea name="concept" required rows={7} maxLength={2000} defaultValue={d.concept} /></label>
          </Venster>
        </div>
      </section>
    </Lade>
  )
}
