"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState } from "react"
import { STRAAL, type Klantrij } from "@/lib/crm/dossier"
import { DIENSTEN } from "@/lib/crm/klant"
import { hoofd, kort } from "./delen"
import { GroepIcoon } from "./groep"

const geld = (n: number) => `€\u00a0${n.toLocaleString("nl-NL", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}`
const plat = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
const LEEG = { q: "", dienst: "", seizoen: "", straal: "", rest: "" }

/** De klantentabel met zoeken en filteren. Een naam opent het dossier aan de zijkant. */
export function KlantTabel({ rijen, nu, leeg }: { rijen: Klantrij[]; nu: string; leeg: string }) {
  const pad = usePathname()
  const [f, setF] = useState(LEEG)
  if (!rijen.length) return <p className="leeg">{leeg}</p>
  const kies = (naam: keyof typeof LEEG, alles: string, keuzes: readonly string[]) => (
    <select aria-label={alles} value={f[naam]} onChange={(e) => setF({ ...f, [naam]: e.target.value })}>
      <option value="">{alles}</option>
      {keuzes.map((k) => <option key={k}>{k}</option>)}
    </select>
  )
  const lijst = rijen.filter(
    (r) =>
      (!f.q || plat(`${r.naam} ${r.plaats}`).includes(plat(f.q.trim()))) &&
      (!f.dienst || r.dienst === f.dienst) &&
      (!f.seizoen || r.seizoen === f.seizoen) &&
      (!f.straal || (r.km !== undefined && r.km <= STRAAL === f.straal.startsWith("Binnen"))) &&
      (!f.rest || (f.rest === "Met aandachtspunt" ? r.letOp.length > 0 : f.rest === "Lopend werk" ? r.open : r.zakelijk)),
  )
  return (
    <>
      {rijen.length > 5 && <div className="filters">
        <input type="search" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} aria-label="Zoek op naam of plaats" placeholder="Zoek op naam of plaats" />
        {kies("dienst", "Alle diensten", DIENSTEN)}
        {kies("seizoen", "Alle seizoenen", [...new Set(rijen.map((r) => r.seizoen).filter(Boolean))].sort((a, b) => a.slice(-4).localeCompare(b.slice(-4)) || b.localeCompare(a)))}
        {kies("straal", "Elke afstand", [`Binnen ${STRAAL} km`, `Buiten ${STRAAL} km`])}
        {kies("rest", "Iedereen", ["Met aandachtspunt", "Lopend werk", "Zakelijk"])}
      </div>}
      {!lijst.length ? (
        <div className="leeg midden">
          <b>Niemand past bij dit filter</b>
          <button type="button" className="knop" onClick={() => setF(LEEG)}>Filters wissen</button>
        </div>
      ) : (
        <table className="klanten">
          <thead>
            <tr>{["Naam", "Plaats", "Dienst en planten", "Doorlichting", "Vaste prijs", "Beeld", "Volgende stap"].map((k) => <th key={k}>{k}</th>)}</tr>
          </thead>
          <tbody>
            {lijst.map((r) => (
              <tr key={r.id}>
                <td>
                  <Link href={`${pad}?dossier=${r.id}`} scroll={false}>{r.naam}</Link>
                  <small>{r.fase}</small>
                  {r.letOp.map((l) => <small key={l} className="rood">{l}</small>)}
                </td>
                <td data-l="Plaats">{r.plaats || "Onbekend"}{r.km !== undefined && <small>{r.km} km</small>}</td>
                <td data-l="Dienst"><span className="dienst"><GroepIcoon groep={r.groep} /><span>{r.dienst || "Nog kiezen"}{r.groepNaam && <small>{r.groepNaam}</small>}</span></span></td>
                <td data-l="Doorlichting">{r.doorlichting ? <>{geld(r.doorlichting)}<small>{r.verreken ? "te verrekenen" : "verrekend"}</small></> : "Geen"}</td>
                <td data-l="Vaste prijs">{r.prijs ? <>{geld(r.prijs)}<small>incl. btw</small></> : "Nog niet"}{r.schuld > 0 && <small>{geld(r.schuld)} open</small>}</td>
                <td data-l="Beeld">{r.beeld ? <>{r.beeld}<small>{r.beeld === "Echt werk" ? (r.akkoord ? "met toestemming" : "zonder toestemming") : ""}</small></> : "Geen"}</td>
                <td data-l="Volgende stap">{r.stap ? <>{hoofd(r.stap)}{r.wanneer && <small className={r.wanneer < nu ? "rood" : undefined}>{hoofd(kort(r.wanneer, nu))}</small>}</> : "Nog kiezen"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  )
}
