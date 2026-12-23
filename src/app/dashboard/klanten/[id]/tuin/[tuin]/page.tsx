import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Deel, Kop, hoofd, kort } from "@/components/crm/schil/delen"
import { Meer, Venster, Verwijder } from "@/components/crm/schil/venster"
import { vandaagNL } from "@/lib/crm/overzicht"
import { Intake } from "@/components/crm/intake"
import { TuinFotos } from "@/components/beheer/tuin-fotos"
import { Bevindingen } from "@/components/crm/bevindingen"
import { Meetstaat } from "@/components/crm/meetstaat"
import { zetBevinding } from "../../../intake-acties"
import { leesKlanten } from "@/lib/beheer/klanten"
import { leesVragenlijst } from "@/lib/beheer/vragenlijst"
import { oppervlakUit, vraagMap, vragenVoor } from "@/lib/crm/vragenlijst"
import { toonDecimaal } from "@/lib/crm/geld"
import { bewaarTuinKop, fotoWeg, tuinWeg } from "../../../acties"
import { AdresVeld } from "@/components/adres-veld"

// De opname per tuin (docs/architecture/intake.md): de vragenlijst uit
// /dashboard/vragenlijst, eerst voor de telefoon, tussentijds bewaard. Foto's
// per moment, en per dag blijft een eerdere versie van de antwoorden staan.
export const metadata: Metadata = { title: "Tuinopname" }
export const dynamic = "force-dynamic"

export default async function TuinOpname({ params }: { params: Promise<{ id: string; tuin: string }> }) {
  const { id, tuin: tuinId } = await params
  const [klanten, lijst] = await Promise.all([leesKlanten(), leesVragenlijst()])
  const k = klanten.find((x) => x.id === id)
  const t = k?.tuinen.find((x) => x.id === tuinId)
  if (!k || !t) notFound()
  const nu = vandaagNL()
  const opp = oppervlakUit(t.antwoorden)
  const vragen = vraagMap(lijst)
  // De tekst van toen het antwoord gegeven werd gaat voor: een hernoemde vraag geeft een oud antwoord geen andere betekenis.
  const naam = (vid: string) => t.vragen[vid] ?? vragen.get(vid)?.tekst ?? vid
  // Antwoorden die de intake nu niet toont: vervallen vragen, vervolgvragen van een werkzaamheid die
  // niet meer gekozen is, en vinkjes van de oude checklist. Zo blijft elk antwoord terug te lezen.
  const getoond = new Set(vragenVoor(lijst, t, "uitgebreid").flatMap((c) => c.vragen.map((v) => v.id)))
  const los = [...new Set([...Object.keys(t.antwoorden), ...Object.keys(t.notities)])].filter((vid) => !getoond.has(vid))

  // De laatste calculatie van deze tuin krijgt een nieuwe versie; anders een nieuwe calculatie.
  const calculatie = k.calculaties.filter((x) => x.tuinId === t.id).at(-1)
  const naarCalculatie = calculatie ? `/dashboard/klanten/${k.id}/calculatie/${calculatie.id}?meetstaat=1` : `/dashboard/klanten/${k.id}/calculatie/nieuw?tuin=${t.id}&meetstaat=1`

  return (
    <main className="nc">
      <Kop titel={t.naam} sub={<>Opname bij <Link href={`/dashboard/klanten/${k.id}?tab=tuinen`} className="inzin">{k.naam}</Link>{opp ? `, ${toonDecimaal(opp, 3)} m²` : ""}. Alles wordt meteen bewaard, ook zonder bereik.</>}>
        <Link href={`/dashboard/klanten/${k.id}/calculatie/nieuw?tuin=${t.id}`} className="knop vol">Calculatie maken</Link>
        <Meer bij="deze tuin">
          <Venster key={`${t.naam}|${t.adres}`} knop="Naam en adres" className="link" titel="Naam en adres" actie={bewaarTuinKop.bind(null, k.id, t.id)}>
            <label className="heel">Naam<input name="naam" required defaultValue={t.naam} /></label>
            <AdresVeld naam="adres" label="Adres van de tuin" waarde={t.adres} className="" labelClassName="heel" />
          </Venster>
          <Link href="/dashboard/vragenlijst" className="link">Vragen aanpassen</Link>
          <Verwijder wat={t.naam} knop="Tuin verwijderen" actie={tuinWeg.bind(null, k.id, t.id)} />
        </Meer>
      </Kop>
      <div className="twee dicht">
        <Intake klant={k.id} tuin={t.id} lijst={lijst} begin={{ antwoorden: t.antwoorden, notities: t.notities, aandacht: t.aandacht, diensten: t.diensten, soort: t.soort, zones: t.zones }} />
        <aside>
          <TuinFotos klant={k.id} tuin={t.id} fotos={t.fotos} zones={t.zones} weg={fotoWeg.bind(null, k.id, t.id)} />
          {t.fotos.some((f) => f.moment === "Opname") && (
            <Bevindingen
              klant={k.id}
              tuin={t.id}
              fotos={t.fotos}
              bevindingen={t.bevindingen}
              vragen={Object.fromEntries(t.bevindingen.flatMap((b) => (b.vraag ? [[b.vraag, naam(b.vraag)]] : [])))}
              zet={zetBevinding.bind(null, k.id, t.id)}
            />
          )}
          <Meetstaat tuin={t.id} zones={t.zones} naarCalculatie={naarCalculatie} />
          {los.length > 0 && (
            <Deel titel="Antwoorden op oude vragen">
              <ul className="lijst">
                {los.map((vid) => <li key={vid} style={{ padding: "9px 0" }}>{naam(vid)}: <b>{t.antwoorden[vid] || "leeg"}</b>{t.notities[vid] && <p className="dim">{t.notities[vid]}</p>}</li>)}
              </ul>
            </Deel>
          )}
          {t.geschiedenis.length > 0 && (
            <Deel titel="Eerdere versies">
              <ul className="lijst">
                {t.geschiedenis.map((o, i) => {
                  const daarna = i === 0 ? t.antwoorden : t.geschiedenis[i - 1].antwoorden
                  const anders = [...new Set([...Object.keys(o.antwoorden), ...Object.keys(daarna)])].filter((vid) => (o.antwoorden[vid] ?? "") !== (daarna[vid] ?? ""))
                  return (
                    <li key={i}>
                      <details>
                        <summary className="kort"><b>{hoofd(kort(o.datum.slice(0, 10), nu))}</b><span className="dim">{anders.length} daarna veranderd</span></summary>
                        <dl style={{ marginBottom: 14 }}>{anders.map((vid) => <div key={vid}><dt>{o.vragen?.[vid] ?? naam(vid)}</dt><dd>{o.antwoorden[vid] || "leeg"}</dd></div>)}</dl>
                      </details>
                    </li>
                  )
                })}
              </ul>
            </Deel>
          )}
        </aside>
      </div>
    </main>
  )
}
