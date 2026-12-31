import type { Metadata } from "next"
import { Deel, Kop, Tabel, hoofd, kort } from "@/components/crm/schil/delen"
import { DossierLade } from "@/components/crm/schil/dossier"
import { KlantTabel } from "@/components/crm/schil/klanttabel"
import { Doe, Venster } from "@/components/crm/schil/venster"
import { bewaardeBorden } from "@/lib/beheer/moodborden"
import { leesKlanten } from "@/lib/beheer/klanten"
import { leesStand } from "@/lib/beheer/stand"
import { klantrij } from "@/lib/crm/dossier"
import { vandaagNL } from "@/lib/crm/overzicht"
import { datumLang } from "@/lib/data/cadeaubon"
import { GIDS_DOWNLOADS, gids } from "@/lib/data/gidsen"
import { euro } from "@/lib/format"
import { aanvraagKlaar, aanvraagNaarKlant, bestellingKlaar, bonIngewisseld, bonVerstuurd, gidsLinksOpnieuw, lidTerugbetaald, nieuweAanvraag } from "../acties"

// Alles wat van buiten binnenkomt. Een aanvraag wordt met één knop een klant (met dubbelcontrole);
// tot die tijd staat hij hier, en na 30 dagen gaat hij weg (privacyverklaring).
export const metadata: Metadata = { title: "Aanvragen" }
export const dynamic = "force-dynamic"

const tel = (n: number, een: string, meer: string) => (n ? `${n} ${n === 1 ? een : meer}` : "")
const isTel = (s: string) => /^[\d\s+()-]+$/.test(s)
const contactLink = (s: string) => (isTel(s) ? `tel:${s.replace(/[^\d+]/g, "")}` : `mailto:${s}`)

export default async function Aanvragen({ searchParams }: { searchParams: Promise<{ nieuw?: string; dossier?: string }> }) {
  const [{ nieuw, dossier }, stand, borden, klanten] = await Promise.all([searchParams, leesStand(), bewaardeBorden().catch(() => null), leesKlanten()])
  const nu = vandaagNL()
  const open = stand.aanvragen.filter((a) => !a.klaar)
  const gedaan = stand.aanvragen.filter((a) => a.klaar)
  const kennismaken = klanten.filter((k) => k.fase === "Aanvraag")
  const bestellingen = stand.bestellingen.filter((b) => b.status === "betaald")
  const bonnen = stand.bonnen.filter((b) => b.status === "betaald")
  const leden = stand.leden.filter((l) => l.status !== "open")
  const gidsen = stand.gidsen.filter((g) => g.status === "betaald")

  return (
    <main className="nc">
      <Kop titel={open.length ? `${open.length} ${open.length === 1 ? "aanvraag wacht" : "aanvragen wachten"} op je` : "Geen open aanvragen"} sub="Wat via de website, WhatsApp of de telefoon binnenkomt">
        <Venster key={nieuw ?? "dicht"} knop="Aanvraag erbij" className="knop vol" titel="Aanvraag erbij" uitleg="Voor een appje of telefoontje dat niet via de website kwam." actie={nieuweAanvraag} begin={nieuw === "1"}>
          <label className="heel">Naam<input name="naam" required maxLength={80} autoComplete="off" /></label>
          <label>Telefoon of e-mail<input name="contact" maxLength={160} autoComplete="off" /></label>
          <label>Binnen via<select name="bron" defaultValue="WhatsApp"><option>WhatsApp</option><option>Telefoon</option><option>Anders</option></select></label>
          <label className="heel">Waar gaat het over?<textarea name="wat" maxLength={1200} /></label>
        </Venster>
      </Kop>

      <ul className="lijst aanvragen" style={{ marginTop: 26 }}>
        {open.map((a) => (
          <li key={a.id}>
            <div>
              <h2>{a.naam}</h2>
              <p className="dim klein">{hoofd(kort(a.datum, nu))} via {a.bron}</p>
              {a.wat && <p className="tekst">{a.wat}</p>}
            </div>
            <div className="beelden">
              {a.foto && (
                // eslint-disable-next-line @next/next/no-img-element -- privé beeld achter de inlog
                <a href={`/api/vijverfoto?id=${a.foto}`} target="_blank" rel="noreferrer"><img src={`/api/vijverfoto?id=${a.foto}`} alt={`Vijverfoto van ${a.naam}`} loading="lazy" /></a>
              )}
              {a.moodboard && (
                // eslint-disable-next-line @next/next/no-img-element -- privé beeld achter de inlog
                <a href={`/api/moodboard?id=${a.moodboard}`} target="_blank" rel="noreferrer"><img src={`/api/moodboard?id=${a.moodboard}`} alt={`Moodboard van ${a.naam}`} loading="lazy" /></a>
              )}
            </div>
            <div className="rij">
              {a.contact && <a href={contactLink(a.contact)} className="knop vol">{isTel(a.contact) ? "Bellen" : "Mailen"}<span className="weg-uit-beeld">: {a.contact}</span></a>}
              <Doe actie={aanvraagNaarKlant.bind(null, a.id)}>Maak klant</Doe>
              {a.moodboardOnline && <a href={a.moodboardOnline} target="_blank" rel="noreferrer" className="knop">Open het moodboard</a>}
              <Doe actie={aanvraagKlaar.bind(null, a.id, true)} klaar="Afgehandeld" className="link">Afgehandeld</Doe>
              {a.contact && <span className="dim klein" style={{ overflowWrap: "anywhere" }}>{a.contact}</span>}
            </div>
          </li>
        ))}
        {!open.length && <li className="leeg">Zodra iemand het formulier op je website invult, staat het hier.</li>}
      </ul>

      <div className="stapel">
        {kennismaken.length > 0 && <Deel titel="Al klant, nog in kennismaking"><KlantTabel rijen={kennismaken.map((k) => klantrij(k, nu))} nu={nu} leeg="" /></Deel>}
        {bestellingen.length > 0 && (
          <Deel titel="Borderpakketten">
            <Tabel
              kop={["Pakket", "Klant", "Bezorgen", "Bedrag", ""]}
              rechts={[3, 4]}
              leeg=""
              rijen={bestellingen.map((b) => ({
                id: b.id,
                cellen: [
                  <span key="p">{b.pakket}, {b.maat} m²<small>{b.soort}, {kort(b.datum, nu)}</small></span>,
                  <span key="k">{b.naam}<small><a href={contactLink(b.telefoon)}>{b.telefoon}</a><a href={contactLink(b.email)}>{b.email}</a></small></span>,
                  b.adres,
                  euro(b.bedrag),
                  <span key="a" className="rij acties"><Doe actie={bestellingKlaar.bind(null, b.id, !b.klaar)} klaar="Bijgewerkt" className={b.klaar ? "link" : "knop"}>{b.klaar ? "Toch niet geleverd" : "Geleverd"}</Doe></span>,
                ],
              }))}
            />
          </Deel>
        )}
        {bonnen.length > 0 && (
          <Deel titel="Cadeaubonnen">
            <Tabel
              kop={["Bon", "Gekocht door", "Doosje", "Bedrag", ""]}
              rechts={[3, 4]}
              leeg=""
              rijen={bonnen.map((b) => ({
                id: b.id,
                cellen: [
                  <a key="b" href={`/tuinen/cadeaubon/bon?b=${b.id}`}>{b.nummer}<small>Voor {b.voor}, van {b.van}. Geldig tot en met {datumLang(b.geldigTot)}</small></a>,
                  <span key="k">{b.naam}<small><a href={contactLink(b.email)}>{b.email}</a></small></span>,
                  b.adres ? <span key="d">{b.verstuurd ? "Verstuurd" : b.adres}</span> : null,
                  euro(b.bedrag),
                  <span key="a" className="rij acties">
                    {b.adres && <Doe actie={bonVerstuurd.bind(null, b.id, !b.verstuurd)} klaar="Bijgewerkt" className={b.verstuurd ? "link" : "knop"}>{b.verstuurd ? "Toch niet verstuurd" : "Doosje verstuurd"}</Doe>}
                    <Doe actie={bonIngewisseld.bind(null, b.id, !b.ingewisseld)} klaar="Bijgewerkt" className={b.ingewisseld ? "link" : "knop"}>{b.ingewisseld ? "Toch niet ingewisseld" : "Ingewisseld"}</Doe>
                  </span>,
                ],
              }))}
            />
          </Deel>
        )}
        {gidsen.length > 0 && (
          <Deel titel="Digitale gidsen">
            <Tabel
              kop={["Gids", "Gekocht door", "Bedrag", ""]}
              rechts={[2, 3]}
              leeg=""
              rijen={gidsen.map((g) => {
                const op = g.gidsen.some((s) => (g.downloads?.[s] ?? 0) >= GIDS_DOWNLOADS)
                return {
                  id: g.id,
                  cellen: [
                    <a key="g" href={`/tuinen/gidsen/klaar?b=${g.id}`}>{g.bundel ? "Alle acht gidsen" : gids(g.gidsen[0])?.titel}<small>{datumLang(g.datum.slice(0, 10))}, {Object.values(g.downloads ?? {}).reduce((t, n) => t + n, 0)} keer gedownload</small></a>,
                    <span key="k">{g.naam}<small><a href={contactLink(g.email)}>{g.email}</a></small></span>,
                    euro(g.bedrag),
                    op ? <span key="a" className="rij acties"><Doe actie={gidsLinksOpnieuw.bind(null, g.id)} klaar="Bijgewerkt" className="knop">Links weer open</Doe></span> : null,
                  ],
                }
              })}
            />
          </Deel>
        )}
        {leden.length > 0 && (
          <Deel titel="Maandmail">
            <Tabel
              kop={["Abonnee", "Stand", ""]}
              rechts={[2]}
              leeg=""
              rijen={leden.map((l) => ({
                id: l.id,
                cellen: [
                  <span key="k">{l.naam}<small><a href={contactLink(l.email)}>{l.email}</a></small></span>,
                  l.status === "actief" ? `Betaald tot en met ${datumLang(l.tot!)}` : l.status === "gestopt" ? "Opgezegd" : "Incasso mislukt",
                  l.terug && !l.terugbetaald ? <span key="a" className="rij acties"><Doe actie={lidTerugbetaald.bind(null, l.id)} klaar="Bijgewerkt" className="knop">{euro(l.terug)} terugbetaald</Doe></span> : null,
                ],
              }))}
            />
          </Deel>
        )}
        {borden === null ? (
          <Deel titel="Moodboards"><p className="leeg">De moodboards laden nu niet. Ververs de pagina.</p></Deel>
        ) : borden.length > 0 && (
          <Deel titel="Moodboards die online bewaard zijn">
            <ul className="lijst">
              {borden.map((b) => (
                <li key={b.sleutel} className="regel">
                  <span>
                    <b>{stand.aanvragen.find((a) => a.moodboardOnline?.endsWith(`#${b.sleutel}`))?.naam ?? (b.herken || "Nog niet verstuurd, naam onbekend")}</b>
                    <span className="dim">{[tel(b.fotos, "foto", "foto's"), tel(b.videos, "video", "video's"), tel(b.notities, "notitie", "notities"), tel(b.antwoorden, "antwoord", "antwoorden")].filter(Boolean).join(", ")}</span>
                  </span>
                  <span className="dim klein wanneer">{hoofd(kort(b.bewaard, nu))}</span>
                  <a href={`/moodboard#${b.sleutel}`} target="_blank" rel="noreferrer" className="knop">Openen</a>
                </li>
              ))}
            </ul>
          </Deel>
        )}
        {gedaan.length > 0 && (
          <details className="uitklap">
            <summary>{gedaan.length} afgehandeld</summary>
            <ul className="lijst">
              {gedaan.map((a) => (
                <li key={a.id} className="regel">
                  <span><b>{a.naam}</b></span>
                  <span className="dim klein wanneer">{hoofd(kort(a.datum, nu))} via {a.bron}</span>
                  <Doe actie={aanvraagKlaar.bind(null, a.id, false)} klaar="Staat weer open" className="link">Weer openen</Doe>
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>
      <DossierLade id={dossier} klanten={klanten} nu={nu} />
    </main>
  )
}
