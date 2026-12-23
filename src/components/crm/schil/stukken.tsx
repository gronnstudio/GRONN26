import Link from "next/link"
import { stukHerinnerd, stukRond, stukWeg } from "@/app/dashboard/klanten/acties"
import { trekOfferteIn, verwijderOfferte } from "@/app/dashboard/klanten/offerte-acties"
import { betaalstand, type Klant, type Stuk } from "@/lib/crm/klant"
import { mailVoor, mailtoLink } from "@/lib/crm/mail"
import { toonNummer } from "@/lib/crm/nummer"
import { euro } from "@/lib/format"
import { kort } from "./delen"
import { Mail } from "./mail"
import { Doe, Kopieer, Meer, Verwijder } from "./venster"

export const padVan = (s: Stuk) => (s.factuur ? `/factuur/${s.factuur}` : s.link ? `/offerte/${s.link}` : undefined)

export function Stand({ s, nu }: { s: Stuk; nu: string }) {
  if (s.soort === "Offerte") return <>{s.rond ? "akkoord" : "wacht op antwoord"}</>
  const b = betaalstand(s, nu)
  if (b.stand === "betaald") return <>betaald</>
  if (b.stand === "te laat") return <span className="rood">{b.dagen} {b.dagen === 1 ? "dag" : "dagen"} te laat</span>
  if (b.stand === "herinnerd") return <span className={b.voorbij ? "rood" : undefined}>herinnerd, betalen voor {kort(b.uiterlijk, nu)}{b.voorbij && ". Nu mogen rente en incassokosten erbij"}</span>
  return <>betalen voor {kort(b.vervalt, nu)}</>
}

/** De offertes en facturen van een klant, kort: voor naast het overzicht. */
export function Stukkenlijst({ k, nu }: { k: Klant; nu: string }) {
  if (!k.stukken.length) return <p className="leeg">Nog geen offerte of factuur.</p>
  return (
    <ul className="lijst">
      {[...k.stukken].reverse().map((s) => (
        <li key={s.id}>
          <Link href={padVan(s) ?? `/dashboard/klanten/${k.id}?tab=stukken`} className="kort">
            <span style={{ overflowWrap: "anywhere" }}>{s.soort} {toonNummer(s.nummer)}<br /><span className="dim klein"><Stand s={s} nu={nu} /></span></span>
            <span>{euro(s.bedrag)}</span>
          </Link>
        </li>
      ))}
    </ul>
  )
}

/** Wat je met een offerte of factuur kunt doen: de eerstvolgende stap als knop, de rest onder Meer. */
export function StukActies({ klant, s, nu, vast }: { klant: Pick<Klant, "id" | "naam" | "email">; s: Stuk; nu: string; vast: boolean }) {
  const pad = padVan(s)
  const offerte = s.soort === "Offerte"
  const stand = offerte ? "" : betaalstand(s, nu).stand
  const herinner = stand === "te laat" || stand === "herinnerd"
  const m = pad && !s.rond ? mailVoor(offerte ? "offerte" : herinner ? "herinnering" : "factuur", { naam: klant.naam, nummer: s.nummer, pad, bedrag: euro(s.bedrag) }) : undefined
  return (
    <span className="rij acties">
      {m && <Mail href={mailtoLink(klant.email, m.onderwerp, m.tekst)} klantId={klant.id} wat={`${herinner ? "Herinnering" : s.soort} ${s.nummer}`}>{herinner ? "Herinneren" : "Mailen"}<span className="weg-uit-beeld">: {s.soort.toLowerCase()} {s.nummer}</span></Mail>}
      {!s.rond && <Doe actie={stukRond.bind(null, klant.id, s.id, true)} klaar={offerte ? "Akkoord" : "Betaald"}>{offerte ? "Akkoord" : "Betaald"}<span className="weg-uit-beeld">: {s.soort.toLowerCase()} {s.nummer}</span></Doe>}
      <Meer bij={`${s.soort.toLowerCase()} ${s.nummer}`}>
        {pad && <a href={pad} className="link">{offerte ? "Bekijk als klant" : "Factuur bekijken"}</a>}
        {pad && <Kopieer pad={pad} />}
        {offerte && pad && <a href={`${pad}?specificatie=1`} className="link">Specificatie voor de factuur</a>}
        {offerte && !s.rond && s.link && <Doe actie={trekOfferteIn.bind(null, klant.id, s.link)} klaar="Offerte ingetrokken" className="link">Intrekken</Doe>}
        {herinner && <Doe actie={stukHerinnerd.bind(null, klant.id, s.id, !s.herinnerd)} klaar="Bijgewerkt" className="link">{s.herinnerd ? "Toch niet herinnerd" : "Herinnering is verstuurd"}</Doe>}
        {s.rond && <Doe actie={stukRond.bind(null, klant.id, s.id, false)} klaar="Teruggezet" className="link">{offerte ? "Toch geen akkoord" : "Toch niet betaald"}</Doe>}
        {offerte && !vast && <Verwijder wat={`Offerte ${toonNummer(s.nummer)}`} actie={verwijderOfferte.bind(null, klant.id, s.id)} />}
        {!offerte && !s.factuur && <Doe actie={stukWeg.bind(null, klant.id, s.id)} klaar="Weggehaald" className="link">Weghalen</Doe>}
        {!offerte && s.factuur && <span className="dim klein" style={{ padding: "10px 0", maxWidth: 220 }}>Een verstuurde factuur blijft altijd bewaard.</span>}
      </Meer>
    </span>
  )
}
