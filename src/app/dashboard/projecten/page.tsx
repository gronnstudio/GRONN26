import type { Metadata } from "next"
import Link from "next/link"
import { STAPPEN, type Klant } from "@/lib/crm/klant"
import { Deel, Kop, Tabel } from "@/components/crm/schil/delen"
import { leesInkoop } from "@/lib/beheer/inkoop"
import { leesKlanten } from "@/lib/beheer/klanten"
import { leesUren } from "@/lib/beheer/uren"
import { LOPEND, winstVan, type Winst } from "@/lib/crm/overzicht"

// Elke klant heeft één project: het werk en de fase staan al op de klantkaart. Hier staat wat elke klus
// oplevert (Nick koos winst per klus als volgende stap). Het bord is een eigen blad: /dashboard/pipeline.
export const metadata: Metadata = { title: "Projecten" }
export const dynamic = "force-dynamic"

const uur = (n: number) => n.toLocaleString("nl-NL", { maximumFractionDigits: 1 })
const heel = (centen: number) => (centen / 100).toLocaleString("nl-NL", { style: "currency", currency: "EUR", maximumFractionDigits: 0 })
type Rij = { k: Klant; w: Winst }

const Lijst = ({ rijen, leeg }: { rijen: Rij[]; leeg: string }) => (
  <Tabel
    kop={["Klant", "Afgesproken", "Inkoop", "Blijft over", "Uren", "Per uur"]}
    rechts={[1, 2, 3, 4, 5]}
    leeg={leeg}
    rijen={rijen.map(({ k, w }) => ({
      id: k.id,
      cellen: [
        <Link key="n" href={`/dashboard/projecten/${k.id}`}>{k.naam}<small>{[k.wat, w.verwacht && k.fase].filter(Boolean).join(", ")}</small></Link>,
        w.omzet ? heel(w.omzet) : null,
        <span key="i">{w.inkoop ? heel(w.inkoop) : <span className="dim">Nog geen</span>}{w.gerekend && w.gerekend.inkoop > 0 && <small>gerekend {heel(w.gerekend.inkoop)}</small>}</span>,
        w.omzet ? <span key="o"><b className={w.over < 0 ? "rood" : undefined}>{heel(w.over)}</b>{w.verwacht && <small>{w.gerekend ? "verwacht" : "tot nu toe"}</small>}</span> : null,
        <span key="u">{w.uren ? uur(w.uren) : <span className="dim">Nog geen</span>}{w.gerekend && <small>gerekend {uur(w.gerekend.uren)}</small>}</span>,
        w.perUur !== undefined ? <span key="p"><b className={w.perUur < 0 ? "rood" : undefined}>{heel(w.perUur)}</b><small>{w.verwacht ? "verwacht" : w.gerekend ? `gerekend ${heel(w.gerekend.perUur)}` : ""}</small></span> : null,
      ],
    }))}
  />
)

export default async function Projecten() {
  const [klanten, uren, inkoop] = await Promise.all([leesKlanten(), leesUren(), leesInkoop()])
  const alle = klanten
    .filter((k) => k.fase !== "Verloren")
    .map((k) => ({ k, w: winstVan(k, inkoop, uren) }))
    .filter(({ k, w }) => LOPEND.includes(k.fase) || w.omzet || w.uren || w.inkoop)
    .sort((a, b) => STAPPEN.indexOf(b.k.fase) - STAPPEN.indexOf(a.k.fase) || a.k.naam.localeCompare(b.k.naam, "nl"))
  const klaar = alle.filter(({ k }) => k.fase === "Opgeleverd")
  const telt = klaar.filter(({ w }) => w.perUur !== undefined)
  const uurtotaal = telt.reduce((t, { w }) => t + w.uren, 0)
  return (
    <main className="nc">
      <Kop titel="Projecten" sub={uurtotaal ? `Op klaar werk hield je gemiddeld ${heel(telt.reduce((t, { w }) => t + w.over, 0) / uurtotaal)} per uur over.` : "Wat elke klus oplevert."}>
        <Link href="/dashboard/pipeline" className="knop">Naar de pipeline</Link>
      </Kop>
      <div className="stapel">
        <Deel titel="Loopt nu"><Lijst rijen={alle.filter(({ k }) => k.fase !== "Opgeleverd")} leeg="Er loopt nu geen klus." /></Deel>
        <Deel titel="Klaar"><Lijst rijen={klaar} leeg="Nog geen klus afgerond." /></Deel>
      </div>
      <p className="dim klein" style={{ marginTop: 14 }}>Alles zonder btw. Afgesproken is je akkoord op de offerte, of wat je factureerde als dat meer is, met 21% btw eraf. Per uur is wat er na inkoop overblijft voor je werk.</p>
    </main>
  )
}
