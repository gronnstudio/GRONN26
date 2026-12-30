"use client"

import { upload } from "@vercel/blob/client"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { ontwerpWeg, wijzigOntwerp } from "@/app/dashboard/ontwerpen/acties"
import { ONTWERP_TYPES } from "@/lib/crm/klant"
import { kadersVan, nieuwsteVan, type Ontwerprij } from "@/lib/crm/ontwerpen"
import { Venster } from "./venster"

const datumNL = (d: string) => new Date(`${d}T12:00Z`).toLocaleDateString("nl-NL", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })
type Keuze = { id: string; naam: string }
/** Vercel neemt hooguit 4,5 MB per verzoek aan; wat groter is gaat rechtstreeks naar de opslag. */
const GROOT = 4_000_000

const KlantVeld = ({ klanten, nu }: { klanten: Keuze[]; nu?: string }) => (
  <label className="heel">Van welke klant?<select name="klantId" required defaultValue={nu ?? ""}><option value="" disabled>Kies een klant</option>{klanten.map((k) => <option key={k.id} value={k.id}>{k.naam}</option>)}</select></label>
)

/** Een of meer ontwerpen erbij: bestanden, of een link naar bijvoorbeeld een 3D-tekening. */
export function OntwerpErbij({ klanten, klantId, begin }: { klanten: Keuze[]; klantId?: string; begin?: boolean }) {
  const router = useRouter()
  return (
    <Venster
      knop="Ontwerp erbij"
      className="knop vol"
      begin={begin}
      titel="Ontwerp erbij"
      uitleg="Alleen jij kunt het zien."
      actie={async (d) => {
        const bestanden = (d.getAll("bestand") as File[]).filter((f) => f.size)
        const link = String(d.get("link") ?? "").trim()
        if (!bestanden.length && !link) return "Kies een bestand of plak een link."
        const stuur = async (extra: Record<string, string | File>) => {
          const f = new FormData()
          for (const v of ["klantId", "naam"]) f.set(v, String(d.get(v) ?? ""))
          for (const [k, v] of Object.entries(extra)) f.set(k, v)
          const r = await fetch("/api/crm/ontwerp", { method: "POST", body: f }).catch(() => null)
          return r?.ok ? "" : (((await r?.json().catch(() => null)) as { fout?: string } | null)?.fout ?? "Bewaren lukte niet. Probeer het opnieuw.")
        }
        try {
          for (const f of bestanden) {
            const ext = ONTWERP_TYPES[f.type as keyof typeof ONTWERP_TYPES]
            if (!ext) return `${f.name} kan niet. Kies een PDF, JPG, PNG of WebP.`
            let mis: string
            if (f.size > GROOT) {
              const pad = `crm/ontwerpen/${crypto.randomUUID()}.${ext}`
              await upload(pad, f, { access: "private", handleUploadUrl: "/api/crm/ontwerp", contentType: f.type, multipart: true })
              mis = await stuur({ pad, bestandsnaam: f.name })
            } else mis = await stuur({ bestand: f })
            if (mis) return mis
          }
          if (link) {
            const mis = await stuur({ link })
            if (mis) return mis
          }
        } catch {
          return "Uploaden lukte niet. Probeer het opnieuw."
        } finally {
          router.refresh()
        }
      }}
    >
      {klanten.length === 1 && klantId ? <input type="hidden" name="klantId" value={klantId} /> : <KlantVeld klanten={klanten} nu={klantId} />}
      <label className="heel">Tekening, beeld of PDF<input name="bestand" type="file" multiple accept={Object.keys(ONTWERP_TYPES).join(",")} /></label>
      <label className="heel">Of een link<input name="link" type="url" maxLength={500} placeholder="https://" /></label>
      <label className="heel">Naam, mag leeg blijven<input name="naam" maxLength={80} placeholder="Bijvoorbeeld voortuin, versie 2" /></label>
    </Venster>
  )
}

export function OntwerpBeeld({ o }: { o: Ontwerprij }) {
  return (
    <a href={o.href} target="_blank" rel="noreferrer" aria-label={`${o.naam} van ${o.klant.naam} openen`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- privé beeld achter de inlog */}
      {o.beeld ? <img src={o.href} alt="" loading="lazy" /> : <span className="blad">{o.vlak}</span>}
    </a>
  )
}

const SOORTEN = [["Beelden", "beeld", "beelden"], ["PDF's", "PDF", "PDF's"], ["Links", "link", "links"]] as const
const soortVan = (o: Ontwerprij) => SOORTEN[o.beeld ? 0 : o.vlak === "PDF" ? 1 : 2]
/** Een stapel in beelden, PDF's en links; wat er niet in zit, blijft weg. */
const perSoort = (s: Ontwerprij[]) => SOORTEN.map((soort) => ({ soort, stuks: s.filter((o) => soortVan(o) === soort) })).filter((d) => d.stuks.length)
const inhoud = (s: Ontwerprij[]) => perSoort(s).map(({ soort, stuks }) => `${stuks.length} ${stuks.length === 1 ? soort[1] : soort[2]}`).join(", ")

const Hoop = ({ s }: { s: Ontwerprij[] }) => (
  <span className="hoop" aria-hidden="true">
    {/* eslint-disable-next-line @next/next/no-img-element -- privé beeld achter de inlog */}
    {[...s].sort((a, b) => +b.beeld - +a.beeld).slice(0, 3).map((o) => (o.beeld ? <img key={o.id} src={o.href} alt="" loading="lazy" /> : <span key={o.id} className="blad">{o.vlak}</span>))}
  </span>
)

/** Alle klanten met een ontwerp: van elk alleen het nieuwste. De rest staat bij de klant zelf. */
export function Klantontwerpen({ rijen }: { rijen: Ontwerprij[] }) {
  if (!rijen.length) return <p className="leeg" style={{ marginTop: 28 }}>Nog geen ontwerpen. Zet er een tekening, een PDF of een link bij en kies de klant.</p>
  const perKlant = [...new Set(rijen.map((o) => o.klant.id))].map((id) => nieuwsteVan(rijen.filter((o) => o.klant.id === id)))
  return (
    <ul className="kaders">
      {perKlant.map((s) => (
        <li key={s[0].klant.id}>
          <Link href={`/dashboard/klanten/${s[0].klant.id}?tab=ontwerpen`} className="stapels">
            <h2>{s[0].klant.naam}</h2>
            <Hoop s={s} />
            <p className="naam">{s[0].naam}</p>
            <p className="dim klein">{datumNL(s[0].datum)}, {inhoud(s)}</p>
          </Link>
        </li>
      ))}
    </ul>
  )
}

/** Bij de klant. Begint altijd met de nieuwste versie, ook na verversen: de keuze wordt met opzet niet bewaard. */
export function Ontwerpkiezer({ rijen, klanten, leeg }: { rijen: Ontwerprij[]; klanten: Keuze[]; leeg: string }) {
  const [keuze, setKeuze] = useState("Nieuwste versie")
  const nieuwste = nieuwsteVan(rijen)
  const borden = rijen.filter((o) => o.soort === "Moodboard")
  const keuzes = [["Nieuwste versie", nieuwste], ["Alles", rijen], ...(borden.length ? [["Moodboards", borden]] : [])] as [string, Ontwerprij[]][]
  const nu = keuzes.find(([naam]) => naam === keuze) ?? keuzes[0]
  return (
    <>
      {rijen.length > nieuwste.length && (
        <div role="group" aria-label="Wat wil je zien?" className="chips" style={{ marginTop: 22 }}>
          {keuzes.map(([naam, r]) => <button key={naam} type="button" aria-pressed={naam === nu[0]} onClick={() => setKeuze(naam)}>{naam}{naam === "Alles" && ` (${r.length})`}</button>)}
        </div>
      )}
      <Ontwerplijst key={nu[0]} rijen={nu[1]} klanten={klanten} leeg={leeg} open={nu[0] === "Nieuwste versie"} />
    </>
  )
}

/** Eén kader per dag, met daarin een stapel per ontwerp. Openklikken legt de stapel uit. */
function Ontwerplijst({ rijen, klanten, leeg, open }: { rijen: Ontwerprij[]; klanten: Keuze[]; leeg: string; open: boolean }) {
  if (!rijen.length) return <p className="leeg" style={{ marginTop: 28 }}>{leeg}</p>
  const stuk = (o: Ontwerprij) => (
    <>
      <OntwerpBeeld o={o} />
      <p className="naam">{o.naam}</p>
      {o.soort === "Ontwerp" && (
        <div className="rij">
          <Venster knop={<>Wijzig<span className="weg-uit-beeld">: {o.naam}</span></>} className="link" titel="Ontwerp wijzigen" actie={wijzigOntwerp.bind(null, o.klant.id, o.id)}>
            <label className="heel">Naam<input name="naam" required maxLength={80} defaultValue={o.naam} /></label>
            {klanten.length > 1 && <KlantVeld klanten={klanten} nu={o.klant.id} />}
          </Venster>
          <Venster knop={<>Weg<span className="weg-uit-beeld">: {o.naam}</span></>} className="link" titel="Ontwerp weggooien?" uitleg={`${o.naam} kun je daarna niet meer terughalen.`} bewaar="Weggooien" klaar="Weggegooid" actie={ontwerpWeg.bind(null, o.klant.id, o.id)}>{null}</Venster>
        </div>
      )}
    </>
  )
  return (
    <ul className="kaders">
      {kadersVan(rijen).map((dag) => (
        <li key={`${dag[0][0].klant.id}-${dag[0][0].datum}`} data-breed={dag.length > 1 || undefined}>
          <h2>{datumNL(dag[0][0].datum)}</h2>
          <ul className="stapels media">
            {dag.map((s) => (
              <li key={s[0].id}>
                {s.length === 1 ? <div className="los1">{stuk(s[0])}</div> : (
                  <details open={open}>
                    <summary>
                      <Hoop s={s} />
                      <span className="naam">{s[0].naam}</span>
                      <span className="dim klein">{inhoud(s)}</span>
                      <span className="open">Stapel</span>
                    </summary>
                    {perSoort(s).map(({ soort, stuks }, _, delen) => (
                      <section key={soort[0]}>
                        {delen.length > 1 && <h3>{soort[0]}</h3>}
                        <ul className="media">{stuks.map((o) => <li key={o.id}>{stuk(o)}</li>)}</ul>
                      </section>
                    ))}
                  </details>
                )}
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  )
}
