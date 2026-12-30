import Link from "next/link"
import { calculatieWeg } from "@/app/dashboard/calculatie/acties"
import { AdresVeld } from "@/components/adres-veld"
import { Deel, Feiten, Tabel, hoofd, kort } from "@/components/crm/schil/delen"
import { FactuurVelden } from "@/components/crm/schil/factuur-velden"
import { InkoopErbij } from "@/components/crm/schil/inkoop"
import { Inkooplijst } from "@/components/crm/schil/inkooplijst"
import { KlantKop } from "@/components/crm/schil/klantdelen"
import { OntwerpErbij, Ontwerpkiezer } from "@/components/crm/schil/ontwerpen"
import { Mail } from "@/components/crm/schil/mail"
import { Stand, StukActies, padVan } from "@/components/crm/schil/stukken"
import { Doe, Kopieer, Meer, Venster, Verwijder, Vorm } from "@/components/crm/schil/venster"
import { leesInkoop } from "@/lib/beheer/inkoop"
import { BRONNEN, leesKlanten, KLANT_FASEN, KLANT_SOORTEN, PRIORITEITEN, VERLOREN_REDENEN, VOORKEUREN, geld, geplandeUren, hoortBij, sleutel, type Klant } from "@/lib/beheer/klanten"
import { leesUren } from "@/lib/beheer/uren"
import { leesVragenlijst } from "@/lib/beheer/vragenlijst"
import { leesWerkbonnen } from "@/lib/beheer/werkbon"
import { volgendFactuurNummer } from "@/lib/crm/factuur-reken"
import { toonDecimaal } from "@/lib/crm/geld"
import { naInkoop } from "@/lib/crm/inkoop"
import { ontwerpenVan } from "@/lib/crm/ontwerpen"
import { mailVoor, mailtoLink } from "@/lib/crm/mail"
import { toonNummer } from "@/lib/crm/nummer"
import { vandaagNL } from "@/lib/crm/overzicht"
import { labelVan } from "@/lib/crm/versies"
import { telling } from "@/lib/crm/vragenlijst"
import { euro } from "@/lib/format"
import { nieuweRegel } from "../../uren/acties"
import { bewaarKlant, klantWeg, nieuwStuk, nieuweTuin } from "../acties"
import { maakFactuur } from "../factuur-acties"
import { haalWerkbonWeg, maakWerkbon } from "../werkbon-acties"

type Eigenschappen = { k: Klant; klanten: Klant[] }
const nl = (n: number) => n.toLocaleString("nl-NL", { maximumFractionDigits: 2 })

export async function Stukken({ k, klanten }: Eigenschappen) {
  const [bonnen, uren] = await Promise.all([leesWerkbonnen(), leesUren()])
  const nu = vandaagNL()
  const vanKlant = bonnen.filter((w) => w.klantId === k.id)
  const urenNu = uren.filter((r) => r.datum === nu && hoortBij(k, r.klant)).reduce((t, r) => t + r.uren, 0)
  const vast = (link?: string) => !!link && k.stukken.some((y) => y.termijn?.offerte === link)
  // Wat er van elke akkoorde offerte nog te factureren is, in procenten.
  const offertes = k.stukken
    .filter((s) => s.soort === "Offerte" && s.link && s.rond)
    .map((s) => ({ link: s.link!, rest: (10000 - k.stukken.reduce((t, y) => t + (y.termijn?.offerte === s.link ? (y.termijn?.deel ?? 0) : 0), 0)) / 100, naam: `Offerte ${toonNummer(s.nummer)}, ${euro(s.bedrag)}` }))
    .filter((o) => o.rest > 0)
    .map((o) => ({ ...o, naam: o.rest < 100 ? `${o.naam}, nog ${nl(o.rest)}% te factureren` : o.naam }))
  const g = geld(k)

  return (
    <>
      <KlantKop k={k} deel="stukken">
        <Venster key={`f${k.stukken.length}`} knop="Factuur maken" className="knop vol" titel="Factuur maken" uitleg="De klant krijgt een link met een betaalknop en een QR-code. Boeken doe je in DigiBoox." bewaar="Maak de factuur" klaar="De factuur staat klaar" actie={maakFactuur.bind(null, k.id)}>
          <FactuurVelden offertes={offertes} nummer={volgendFactuurNummer(klanten, nu)} nu={nu} />
        </Venster>
        <Venster key={`w${vanKlant.length}`} knop="Werkbon maken" titel="Werkbon maken" uitleg="De klant tekent op je telefoon." bewaar="Maak de werkbon" klaar="De werkbon staat klaar" actie={maakWerkbon.bind(null, k.id)}>
          <label className="heel">Wat is er gedaan?<textarea name="werk" required maxLength={2000} /></label>
          <label>Uren<input name="uren" inputMode="decimal" required defaultValue={urenNu ? String(urenNu).replace(".", ",") : ""} /></label>
          <label>Datum<input name="datum" type="date" required defaultValue={nu} /></label>
          <label className="heel">Materiaal<input name="materiaal" /></label>
          <label className="heel">Opmerking, bijvoorbeeld meerwerk<input name="opmerking" /></label>
        </Venster>
      </KlantKop>

      <div className="twee dicht">
        <div>
          <Deel titel="Offertes en facturen" rechts={<Link href={`/dashboard/klanten/${k.id}?tab=calculaties`} className="link">Offerte maken uit een calculatie</Link>}>
            <Tabel
              kop={["Nummer", "Datum", "Stand", "Met btw", ""]}
              rechts={[3, 4]}
              leeg="Nog geen offerte of factuur. Een offerte maak je vanuit een calculatie."
              rijen={[...k.stukken].reverse().map((s) => ({
                id: s.id,
                cellen: [
                  padVan(s) ? <a key="n" href={padVan(s)}>{s.soort} <span style={{ overflowWrap: "anywhere" }}>{toonNummer(s.nummer)}</span></a> : `${s.soort} ${toonNummer(s.nummer)}`,
                  <span key="d" className="dag">{hoofd(kort(s.datum, nu))}</span>,
                  <span key="s"><Stand s={s} nu={nu} /></span>,
                  euro(s.bedrag),
                  <StukActies key="a" klant={k} s={s} nu={nu} vast={vast(s.link)} />,
                ],
              }))}
            />
            <Venster key={`d${k.stukken.length}`} knop="Al gemaakt in DigiBoox? Zet hem erbij" className="link" titel="Factuur of offerte uit DigiBoox" actie={nieuwStuk.bind(null, k.id)}>
              <label>Soort<select name="soort"><option>Factuur</option><option>Offerte</option></select></label>
              <label>Nummer<input name="nummer" required /></label>
              <label>Bedrag met btw, in euro<input name="bedrag" required inputMode="decimal" /></label>
              <label>Datum<input name="datum" type="date" required defaultValue={nu} /></label>
            </Venster>
          </Deel>

          <Deel titel="Werkbonnen">
            <Tabel
              kop={["Werkbon", "Datum", "Stand", ""]}
              rechts={[3]}
              leeg="Nog geen werkbon. Maak er een op de dag zelf en laat de klant tekenen op je telefoon."
              rijen={vanKlant.map((w) => {
                const pad = `/werkbon/${w.token}`
                const m = mailVoor("werkbon", { naam: k.naam, nummer: w.nummer, pad })
                return {
                  id: w.token,
                  cellen: [
                    <a key="n" href={pad}>{w.nummer}<small>{w.werk.length > 80 ? `${w.werk.slice(0, 80)}…` : w.werk}</small></a>,
                    <span key="d" className="dag">{hoofd(kort(w.datum, nu))}</span>,
                    w.getekend ? `Getekend door ${w.getekend.naam}` : "Nog niet getekend",
                    <span key="a" className="rij acties">
                      {!w.getekend && <a href={pad} className="knop">Laten tekenen</a>}
                      <Meer bij={`werkbon ${w.nummer}`}>
                        {w.getekend && <a href={pad} className="link">Bekijken</a>}
                        {!w.getekend && <Mail href={mailtoLink(k.email, m.onderwerp, m.tekst)} klantId={k.id} wat={`Werkbon ${w.nummer}`} className="link" />}
                        <Kopieer pad={pad} />
                        <Doe actie={haalWerkbonWeg.bind(null, w.token)} klaar="Weggehaald" className="link">Weghalen</Doe>
                      </Meer>
                    </span>,
                  ],
                }
              })}
            />
          </Deel>
        </div>
        <aside>
          <Deel titel="Stand">
            <Feiten lijst={[["Akkoord", g.akkoord > 0 && euro(g.akkoord)], ["Gefactureerd", euro(g.gefactureerd)], ["Betaald", euro(g.betaald)], ["Nog open", g.open > 0 ? <span className="rood">{euro(g.open)}</span> : "Niets"]]} />
            <p className="dim klein" style={{ marginTop: 10 }}>Alle bedragen zijn met btw. De klant heeft 14 dagen om te betalen.</p>
          </Deel>
        </aside>
      </div>
    </>
  )
}

export async function Ontwerpen({ k }: Eigenschappen) {
  const klanten = (await leesKlanten()).map((x) => ({ id: x.id, naam: x.naam })).sort((a, b) => a.naam.localeCompare(b.naam, "nl"))
  return (
    <>
      <KlantKop k={k} deel="ontwerpen">
        <OntwerpErbij klanten={[{ id: k.id, naam: k.naam }]} klantId={k.id} />
      </KlantKop>
      <Ontwerpkiezer rijen={ontwerpenVan([k])} klanten={klanten} leeg="Nog geen ontwerp. Zet er een tekening, een PDF of een link bij." />
    </>
  )
}

export function Calculaties({ k }: Eigenschappen) {
  const nu = vandaagNL()
  return (
    <>
      <KlantKop k={k} deel="calculaties">
        <Link href={`/dashboard/klanten/${k.id}/calculatie/nieuw`} className="knop vol">Calculatie maken</Link>
      </KlantKop>
      <Tabel
        kop={["Calculatie", "Tuin", "Stand", "Bewaard", "Je houdt over", "Met btw", ""]}
        rechts={[4, 5, 6]}
        leeg="Nog geen calculatie. Een nieuwe begint met de maten uit de opname."
        rijen={k.calculaties.map((c) => {
          const v = c.versies.at(-1)
          return {
            id: c.id,
            cellen: [
              <Link key="n" href={`/dashboard/klanten/${k.id}/calculatie/${c.id}`}>{c.titel}</Link>,
              k.tuinen.find((t) => t.id === c.tuinId)?.naam ?? null,
              v ? (labelVan(c.versies, v.nr) === "Definitief" ? "Definitief" : "Concept") : null,
              v ? <span key="d" className="dag">{hoofd(kort(v.datum, nu))}</span> : null,
              v ? <span key="w" className={v.winst < 0 ? "rood" : undefined}>{euro(v.winst / 100)}</span> : null,
              v ? euro(v.totaal / 100) : null,
              <Verwijder key="v" wat={c.titel} knop={<>Verwijderen<span className="weg-uit-beeld">: {c.titel}</span></>} actie={calculatieWeg.bind(null, k.id, c.id)} />,
            ],
          }
        })}
      />
    </>
  )
}

export async function Tuinen({ k }: Eigenschappen) {
  const lijst = await leesVragenlijst()
  const nu = vandaagNL()
  return (
    <>
      <KlantKop k={k} deel="tuinen">
        <Venster knop="Tuin erbij" className="knop vol" titel="Tuin erbij" uitleg="Daarna begin je meteen met de opname." bewaar="Begin de opname" actie={nieuweTuin.bind(null, k.id)}>
          <label className="heel">Naam<input name="naam" required maxLength={80} placeholder="Bijvoorbeeld achtertuin" /></label>
          <label className="heel">Adres van de tuin<input name="adres" defaultValue={k.adres} /></label>
        </Venster>
      </KlantKop>
      <Tabel
        kop={["Tuin", "Beantwoord", "Oppervlak", "Foto's", "Bijgewerkt"]}
        rechts={[]}
        leeg="Nog geen tuin. Zet er een bij en leg vast: maten, grond, toegang en foto's."
        rijen={k.tuinen.map((t) => {
          const n = telling(lijst, t)
          return {
            id: t.id,
            cellen: [
              <Link key="n" href={`/dashboard/klanten/${k.id}/tuin/${t.id}`}>{t.naam}<small>{[t.adres, t.diensten.join(", ")].filter(Boolean).join(". ")}</small></Link>,
              `${n.gevuld} van ${n.van} vragen`,
              t.antwoorden.oppervlak ? `${t.antwoorden.oppervlak} m²` : null,
              t.fotos.length || null,
              <span key="d" className="dag">{hoofd(kort(t.bijgewerkt, nu))}</span>,
            ],
          }
        })}
      />
    </>
  )
}

export async function Uren({ k }: Eigenschappen) {
  const [alleUren, alleInkoop] = await Promise.all([leesUren(), leesInkoop()])
  const nu = vandaagNL()
  const uren = alleUren.filter((r) => hoortBij(k, r.klant)).sort((a, b) => b.datum.localeCompare(a.datum))
  const inkoop = alleInkoop.filter((i) => i.klantId === k.id)
  const gewerkt = uren.reduce((t, r) => t + r.uren, 0)
  const gepland = geplandeUren(k)
  const na = naInkoop(geld(k).gefactureerd, inkoop.reduce((t, i) => t + i.bedrag, 0), gewerkt)
  return (
    <>
      <KlantKop k={k} deel="uren">
        <Venster knop="Uren erbij" className="knop vol" titel={`Uren bij ${k.naam}`} actie={nieuweRegel}>
          <input type="hidden" name="klant" value={k.naam} />
          <input type="hidden" name="soort" value="Klus bij klant" />
          <label>Uren<input name="uren" required inputMode="decimal" /></label>
          <label>Dag<input name="datum" type="date" required defaultValue={nu} /></label>
          <label className="heel">Wat heb je gedaan?<input name="wat" required maxLength={300} /></label>
        </Venster>
        <InkoopErbij klanten={[{ id: k.id, naam: k.naam }]} leveranciers={[...new Set(alleInkoop.map((i) => i.leverancier))]} nu={nu} klantId={k.id} />
      </KlantKop>
      <div className="twee dicht">
        <div>
          <Deel titel="Uren">
            <Tabel kop={["Wat", "Dag", "Uren"]} rechts={[2]} leeg="Nog geen uren bij deze klant." rijen={uren.map((r) => ({ id: r.id, cellen: [r.wat || r.soort, <span key="d" className="dag">{hoofd(kort(r.datum, nu))}</span>, `${nl(r.uren)} uur`] }))} />
          </Deel>
          <Deel titel="Inkoop">
            <Inkooplijst lijst={inkoop} nu={nu} leeg="Nog geen inkoop voor deze klant." />
          </Deel>
        </div>
        <aside>
          <Deel titel="Wat het opleverde">
            <Feiten
              lijst={[
                ["Gefactureerd, zonder btw", euro(na.omzet / 100)],
                ["Inkoop, zonder btw", euro(na.inkoop / 100)],
                ["Over voor je werk", <b key="o" className={na.over < 0 ? "rood" : undefined}>{euro(na.over / 100)}</b>],
                ["Gewerkt", `${nl(gewerkt)} uur${gepland ? ` van ${nl(gepland)}` : ""}`],
                ["Te lang gewerkt", gepland > 0 && gewerkt > gepland && <span className="rood">{nl(gewerkt - gepland)} uur</span>],
                ["Per gewerkt uur", na.perUur !== 0 && <span className={na.perUur < 3700 ? "rood" : undefined}>{euro(na.perUur / 100)}</span>],
              ]}
            />
            <p className="dim klein" style={{ marginTop: 10 }}>Gerekend met 21% btw over de facturen. Rood per uur is onder € 37.</p>
          </Deel>
        </aside>
      </div>
    </>
  )
}

const Keuze = ({ naam, label, waarde, opties }: { naam: string; label: string; waarde: string; opties: readonly string[] }) => (
  <label>{label}<select name={naam} defaultValue={waarde}>{opties.map((o) => <option key={o} value={o}>{o || "Niet ingevuld"}</option>)}</select></label>
)

export function Gegevens({ k }: Eigenschappen) {
  const vast = k.stukken.some((s) => s.factuur)
  return (
    <>
      <KlantKop k={k} deel="gegevens" />
      <div style={{ maxWidth: 760, marginTop: 12 }} key={sleutel({ ...k, activiteit: 0, stukken: 0, tuinen: 0, calculaties: 0, projecten: 0 })}>
        <Vorm actie={bewaarKlant.bind(null, k.id)} naast={vast && <span className="dim klein">Deze klant heeft facturen en blijft daarom bewaard.</span>}>
          <h2>Wie</h2>
          <div className="velden">
            <label>Naam<input name="naam" required maxLength={80} defaultValue={k.naam} /></label>
            <label>Bedrijf<input name="bedrijf" defaultValue={k.bedrijf} /></label>
            <label>Telefoon<input name="telefoon" type="tel" defaultValue={k.telefoon} /></label>
            <label>E-mail<input name="email" type="email" defaultValue={k.email} /></label>
            <AdresVeld naam="adres" label="Factuuradres" waarde={k.adres} className="" labelClassName="" />
            <label>Plaats<input name="plaats" defaultValue={k.plaats} /></label>
            <Keuze naam="voorkeur" label="Wil liefst contact via" waarde={k.voorkeur} opties={["", ...VOORKEUREN]} />
            <Keuze naam="soort" label="Soort klant" waarde={k.soort} opties={KLANT_SOORTEN} />
            {k.contact && <label className="heel">Contact van vroeger<input name="contact" defaultValue={k.contact} /></label>}
          </div>
          <h2>De klus</h2>
          <div className="velden">
            <label className="heel">Wat wil de klant?<input name="wat" maxLength={200} defaultValue={k.wat} /></label>
            <Keuze naam="fase" label="Fase" waarde={k.fase} opties={KLANT_FASEN} />
            <Keuze naam="verlorenReden" label="Waarom verloren, als dat zo is" waarde={k.verlorenReden} opties={["", ...VERLOREN_REDENEN]} />
            <label>Geschatte waarde zonder btw, in euro<input name="waarde" inputMode="decimal" defaultValue={k.waarde ? toonDecimaal(k.waarde, 2, 2) : ""} /></label>
            <label>Kans dat het doorgaat, in procent<input name="kans" inputMode="numeric" defaultValue={k.kans ? String(k.kans) : ""} /></label>
            <label>Volgende stap<input name="volgende" maxLength={300} defaultValue={k.volgende} /></label>
            <label>Wanneer<input name="opvolgen" type="date" defaultValue={k.opvolgen} /></label>
            <Keuze naam="bron" label="Binnen via" waarde={k.bron} opties={["", ...BRONNEN]} />
            <Keuze naam="prioriteit" label="Prioriteit" waarde={k.prioriteit} opties={PRIORITEITEN} />
          </div>
          <h2>Onthouden</h2>
          <div className="velden">
            <label className="heel">Notities<textarea name="notities" rows={7} defaultValue={k.notities} /></label>
            <label className="heel">Tags, met komma&apos;s ertussen<input name="tags" defaultValue={k.tags.join(", ")} /><span className="dim">Met de tag onderhoud komt deze klant in maart en oktober vanzelf in de agenda.</span></label>
          </div>
        </Vorm>
        {!vast && <div style={{ marginTop: 40 }}><Verwijder wat={k.naam} knop="Klant verwijderen" actie={klantWeg.bind(null, k.id)} /></div>}
      </div>
    </>
  )
}
