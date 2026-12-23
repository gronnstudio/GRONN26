import type { Metadata } from "next"
import Link from "next/link"
import { Chips, Kop, Tabel, hoofd, kort } from "@/components/crm/nieuwe-schil/delen"
import { Venster } from "@/components/crm/nieuwe-schil/venster"
import { BRONNEN, KLANT_SOORTEN, leesKlanten } from "@/lib/beheer/klanten"
import { vandaagNL, waardeVan } from "@/lib/crm/overzicht"
import { KLANTKEUZES, kiesKlanten, openBedrag } from "@/lib/crm/werkdag"
import { euro } from "@/lib/format"
import { nieuweKlant } from "../../klanten/acties"

export const metadata: Metadata = { title: "Klanten" }
export const dynamic = "force-dynamic"

export default async function Klanten({ searchParams }: { searchParams: Promise<{ toon?: string; nieuw?: string }> }) {
  const [{ toon, nieuw }, klanten] = await Promise.all([searchParams, leesKlanten()])
  const keuze = KLANTKEUZES.find((k) => k === toon) ?? "Iedereen"
  const nu = vandaagNL()
  const lijst = kiesKlanten(klanten, keuze).sort((a, b) => a.naam.localeCompare(b.naam, "nl"))
  return (
    <main className="nc">
      <Kop titel="Klanten" sub={lijst.length === klanten.length ? `${klanten.length} in totaal` : `${lijst.length} van ${klanten.length}`}>
        <Venster key={nieuw ?? "dicht"} knop="Klant erbij" className="knop vol" titel="Klant erbij" uitleg="Alleen de naam is nodig. Bestaat deze klant al, dan open je de bestaande kaart." actie={nieuweKlant} begin={nieuw === "1"}>
          <label className="heel">Naam<input name="naam" required maxLength={80} autoComplete="off" /></label>
          <label>Telefoon<input name="telefoon" type="tel" autoComplete="off" /></label>
          <label>E-mail<input name="email" type="email" autoComplete="off" /></label>
          <label className="heel">Wat wil de klant?<input name="wat" maxLength={200} /></label>
          <label>Plaats<input name="plaats" maxLength={60} /></label>
          <label>Binnen via<select name="bron" defaultValue="WhatsApp">{BRONNEN.map((b) => <option key={b}>{b}</option>)}</select></label>
          <label>Soort<select name="soort">{KLANT_SOORTEN.map((s) => <option key={s}>{s}</option>)}</select></label>
        </Venster>
      </Kop>
      <div style={{ marginTop: 22 }}>
        <Chips label="Welke klanten" keuzes={KLANTKEUZES} nu={keuze} href={(k) => (k === "Iedereen" ? "/dashboard/nieuw/klanten" : `/dashboard/nieuw/klanten?toon=${encodeURIComponent(k)}`)} />
      </div>
      <Tabel
        kop={["Naam", "Werk", "Fase", "Volgende stap", "Via", "Open", "Waarde"]}
        rechts={[5, 6]}
        leeg="Geen klanten in deze lijst."
        rijen={lijst.map((k) => {
          const open = openBedrag(k)
          const waarde = waardeVan(k)
          return {
            id: k.id,
            cellen: [
              <Link key="n" href={`/dashboard/nieuw/klanten/${k.id}`}>{k.naam}{k.plaats && <small>{k.plaats}</small>}</Link>,
              k.wat,
              k.fase,
              k.volgende || k.opvolgen ? <>{k.volgende || "Opvolgen"}{k.opvolgen && <small className={k.opvolgen < nu ? "rood" : undefined}>{hoofd(kort(k.opvolgen, nu))}</small>}</> : null,
              k.bron || null,
              open > 0 ? euro(open) : null,
              waarde ? euro(waarde) : null,
            ],
          }
        })}
      />
    </main>
  )
}
