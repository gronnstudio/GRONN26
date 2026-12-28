import Link from "next/link"
import { leesKlanten } from "@/lib/beheer/klanten"
import { ARCHIEF, STATUSSEN, documentRijen, filterRijen, somEuro, type Filter } from "@/lib/crm/documenten"
import { toonNummer } from "@/lib/crm/nummer"
import { vandaagNL } from "@/lib/crm/overzicht"
import { euro } from "@/lib/format"
import { Kop, Tabel, hoofd, kort } from "./delen"
import { Stand, StukActies, padVan } from "./stukken"

/** Alle offertes of alle facturen. Zoeken en filteren staat in het adres, dus terug en verversen werken gewoon. */
export async function Documenten({ soort, filter }: { soort: "Offerte" | "Factuur"; filter: Filter }) {
  const nu = vandaagNL()
  const alle = documentRijen(await leesKlanten(), soort, nu)
  const status = [...STATUSSEN[soort], ARCHIEF].includes(filter.status as never) ? filter.status : undefined
  const jaren = [...new Set(alle.map((r) => r.stuk.datum.slice(0, 4)))].sort().reverse()
  const jaar = filter.jaar && jaren.includes(filter.jaar) ? filter.jaar : undefined
  const basis = soort === "Offerte" ? "/dashboard/offertes" : "/dashboard/facturen"
  const zonderStatus = filterRijen(alle, { q: filter.q, jaar })
  const rijen = filterRijen(alle, { q: filter.q, jaar, status })
  const archief = filterRijen(alle, { q: filter.q, jaar, status: ARCHIEF }).length
  const vraag = (s?: string) => new URLSearchParams({ ...(filter.q ? { q: filter.q } : {}), ...(jaar ? { jaar } : {}), ...(s ? { status: s } : {}) }).toString()
  const naar = (s?: string) => (vraag(s) ? `${basis}?${vraag(s)}` : basis)
  const open = zonderStatus.filter((r) => r.status !== "Betaald" && r.status !== "Akkoord")
  const ja = zonderStatus.length - open.length

  return (
    <main className="nc">
      <Kop
        titel={soort === "Offerte" ? "Offertes" : "Facturen"}
        sub={
          !zonderStatus.length ? undefined
          : soort === "Factuur" ? `${euro(somEuro(open))} staat nog open`
          : `${euro(somEuro(open))} wacht op antwoord. ${ja} van de ${zonderStatus.length} zijn akkoord.`
        }
      >
        <a href={`${basis}/export?${vraag(status)}`} download className="knop">Naar Excel</a>
      </Kop>
      <div className="kop" style={{ marginTop: 22 }}>
        <nav aria-label="Status" className="chips">
          <Link href={naar()} scroll={false} aria-current={status ? undefined : "true"}>Alles</Link>
          {STATUSSEN[soort].map((s) => {
            const n = zonderStatus.filter((r) => r.status === s).length
            return <Link key={s} href={naar(s)} scroll={false} aria-current={status === s ? "true" : undefined}>{s}{n > 0 && ` ${n}`}</Link>
          })}
          {(archief > 0 || status === ARCHIEF) && <Link href={naar(ARCHIEF)} scroll={false} aria-current={status === ARCHIEF ? "true" : undefined}>{ARCHIEF} {archief}</Link>}
        </nav>
        <form action={basis} role="search" className="rij los zoekrij">
          <input name="q" type="search" defaultValue={filter.q} aria-label="Zoek op nummer of klant" placeholder="Nummer of klant" />
          {jaren.length > 1 && <select name="jaar" defaultValue={jaar ?? ""} aria-label="Jaar"><option value="">Alle jaren</option>{jaren.map((j) => <option key={j}>{j}</option>)}</select>}
          {status && <input type="hidden" name="status" value={status} />}
          <button className="knop">Zoek</button>
        </form>
      </div>
      <Tabel
        kop={["Klant", "Nummer", "Datum", "Stand", "Met btw", ""]}
        rechts={[4, 5]}
        leeg={alle.length ? "Niets gevonden. Zoek op iets anders of kies Alles." : soort === "Offerte" ? "Nog geen offertes. Je maakt er een vanuit een calculatie bij de klant." : "Nog geen facturen. Je maakt er een bij de klant, onder Offertes en facturen."}
        rijen={rijen.map((r) => ({
          id: `${r.klant.id}-${r.stuk.id}`,
          cellen: [
            <Link key="k" href={`/dashboard/klanten/${r.klant.id}?tab=stukken`}>{r.klant.naam}</Link>,
            padVan(r.stuk) ? <a key="n" href={padVan(r.stuk)}>{toonNummer(r.stuk.nummer)}</a> : toonNummer(r.stuk.nummer),
            <span key="d" className="dag">{hoofd(kort(r.stuk.datum, nu))}</span>,
            <span key="s"><Stand s={r.stuk} nu={nu} /></span>,
            euro(r.stuk.bedrag),
            <StukActies key="a" klant={r.klant} s={r.stuk} nu={nu} vast={!!r.vastAanFactuur} />,
          ],
        }))}
      />
      {rijen.length > 1 && <p className="kort"><b>Samen, {rijen.length} stuks</b><b>{euro(somEuro(rijen))}</b></p>}
    </main>
  )
}
