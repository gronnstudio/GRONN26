import Link from "next/link"
import { betaalstand, type Klant, type Stuk } from "@/lib/crm/klant"
import { toonNummer } from "@/lib/crm/nummer"
import { euro } from "@/lib/format"
import { kort } from "./delen"

function Stand({ s, nu }: { s: Stuk; nu: string }) {
  if (s.soort === "Offerte") return <>{s.rond ? "akkoord" : "wacht op antwoord"}</>
  const b = betaalstand(s, nu)
  if (b.stand === "betaald") return <>betaald</>
  if (b.stand === "te laat") return <span className="rood">{b.dagen} {b.dagen === 1 ? "dag" : "dagen"} te laat</span>
  if (b.stand === "herinnerd") return <span className={b.voorbij ? "rood" : undefined}>herinnerd, betalen voor {kort(b.uiterlijk, nu)}</span>
  return <>betalen voor {kort(b.vervalt, nu)}</>
}

/** De offertes en facturen van een klant, nieuwste eerst; versturen en afvinken doe je bij Beheren. */
export function Stukkenlijst({ k, nu }: { k: Klant; nu: string }) {
  if (!k.stukken.length) return <p className="leeg">Nog geen offerte of factuur.</p>
  return (
    <ul className="lijst">
      {[...k.stukken].reverse().map((s) => (
        <li key={s.id}>
          <Link href={s.factuur ? `/factuur/${s.factuur}` : s.link ? `/offerte/${s.link}` : `/dashboard/klanten/${k.id}?tab=stukken`} className="kort">
            <span style={{ overflowWrap: "anywhere" }}>{s.soort} {toonNummer(s.nummer)}<br /><span className="dim klein"><Stand s={s} nu={nu} /></span></span>
            <span>{euro(s.bedrag)}</span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
