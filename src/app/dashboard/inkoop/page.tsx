import type { Metadata } from "next"
import { Chips, Kop, Tabel, hoofd, kort } from "@/components/crm/schil/delen"
import { InkoopErbij } from "@/components/crm/schil/inkoop"
import { Inkooplijst } from "@/components/crm/schil/inkooplijst"
import { TE_BETALEN } from "@/lib/beheer/data"
import { leesInkoop } from "@/lib/beheer/inkoop"
import { leesKlanten } from "@/lib/beheer/klanten"
import { GROEPEN } from "@/lib/beheer/leveranciers"
import { metBtw, teBetalen } from "@/lib/crm/inkoop"
import { toonNummer } from "@/lib/crm/nummer"
import { vandaagNL } from "@/lib/crm/overzicht"
import { euro } from "@/lib/format"

export const metadata: Metadata = { title: "Inkoop" }
export const dynamic = "force-dynamic"

const KEUZES = { "Te betalen": "", Alles: "alle", "Zonder klant": "algemeen" } as const

export default async function Inkoop({ searchParams }: { searchParams: Promise<{ tab?: string; nieuw?: string }> }) {
  const [{ tab, nieuw }, lijst, klanten] = await Promise.all([searchParams, leesInkoop(), leesKlanten()])
  const nu = vandaagNL()
  const open = teBetalen(lijst)
  const keuze = (Object.keys(KEUZES) as (keyof typeof KEUZES)[]).find((k) => KEUZES[k] === tab) ?? "Te betalen"
  const zichtbaar = keuze === "Alles" ? lijst : keuze === "Zonder klant" ? lijst.filter((i) => !i.klantId) : open
  const laat = open.filter((i) => i.vervalt && i.vervalt < nu).length
  const leveranciers = [...new Set([...lijst.map((i) => i.leverancier), ...GROEPEN.flatMap((g) => g.leveranciers.map((l) => l.naam))])].sort((a, b) => a.localeCompare(b, "nl"))
  return (
    <main className="nc">
      <Kop titel="Inkoop" sub={open.length ? <>Nog {euro(open.reduce((t, i) => t + metBtw(i), 0) / 100)} te betalen{laat > 0 && <span className="rood">, {laat} {laat === 1 ? "factuur is" : "facturen zijn"} te laat</span>}</> : "Alles is betaald"}>
        <InkoopErbij key={nieuw ?? "dicht"} klanten={klanten.map((k) => ({ id: k.id, naam: k.naam }))} leveranciers={leveranciers} nu={nu} className="knop vol" begin={nieuw === "1"} />
      </Kop>
      <div style={{ marginTop: 22 }}>
        <Chips label="Welke inkoop" keuzes={Object.keys(KEUZES)} nu={keuze} href={(k) => { const t = KEUZES[k as keyof typeof KEUZES]; return t ? `/dashboard/inkoop?tab=${t}` : "/dashboard/inkoop" }} />
      </div>
      <Inkooplijst lijst={zichtbaar} namen={new Map(klanten.map((k) => [k.id, k.naam]))} nu={nu} leeg={keuze === "Te betalen" ? "Je hebt niets meer te betalen." : "Nog geen inkoop."} />
      {keuze === "Te betalen" && (
        <details className="uitklap" style={{ marginTop: 26 }}>
          <summary>Oude lijst uit je mail, van 7 oktober 2026</summary>
          <Tabel
            kop={["Van", "Waarvoor", "Stand", "Betalen voor", "Bedrag"]}
            rechts={[4]}
            leeg=""
            rijen={TE_BETALEN.map((f) => ({ id: f.nummer, cellen: [toonNummer(f.nummer).replace(" · ", ", "), f.aan, f.stand, <span key="v" className="dag">{hoofd(kort(f.vervalt, nu))}</span>, f.bedrag ? euro(f.bedrag) : null] }))}
          />
        </details>
      )}
    </main>
  )
}
