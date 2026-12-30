"use client"

import { upload } from "@vercel/blob/client"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ontwerpWeg, wijzigOntwerp } from "@/app/dashboard/ontwerpen/acties"
import { ONTWERP_TYPES } from "@/lib/crm/klant"
import { stapelsVan, type Ontwerprij } from "@/lib/crm/ontwerpen"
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

const aantal = (n: number, een: string, meer: string) => (n ? [`${n} ${n === 1 ? een : meer}`] : [])
const inhoud = (s: Ontwerprij[]) => {
  const beelden = s.filter((o) => o.beeld).length
  const pdf = s.filter((o) => o.vlak === "PDF" && !o.beeld).length
  return [...aantal(beelden, "beeld", "beelden"), ...aantal(pdf, "PDF", "PDF's"), ...aantal(s.length - beelden - pdf, "link", "links")].join(", ")
}

/** Eén kader per dag en klant, met de ontwerpen op een stapel. Openklikken legt de stapel uit. */
export function Ontwerplijst({ rijen, klanten, metKlant, leeg }: { rijen: Ontwerprij[]; klanten: Keuze[]; metKlant?: boolean; leeg: string }) {
  if (!rijen.length) return <p className="leeg" style={{ marginTop: 28 }}>{leeg}</p>
  const naarKlant = (o: Ontwerprij) => metKlant && <Link href={`/dashboard/klanten/${o.klant.id}?tab=ontwerpen`} className="link">{o.klant.naam}</Link>
  const stuk = (o: Ontwerprij, los?: boolean) => (
    <>
      <OntwerpBeeld o={o} />
      <p className="naam">{o.naam}</p>
      {los && <p className="dim klein">{naarKlant(o)}{metKlant && ", "}<span className="heeldatum">{datumNL(o.datum)}</span></p>}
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
    <ul className="stapels">
      {stapelsVan(rijen).map((s) => (
        <li key={`${s[0].klant.id}-${s[0].datum}`} className={s.length === 1 ? "media" : undefined}>
          {s.length === 1 ? stuk(s[0], true) : (
            <details>
              <summary>
                <span className="hoop" aria-hidden="true">
                  {/* eslint-disable-next-line @next/next/no-img-element -- privé beeld achter de inlog */}
                  {[...s].sort((a, b) => +b.beeld - +a.beeld).slice(0, 3).map((o) => (o.beeld ? <img key={o.id} src={o.href} alt="" loading="lazy" /> : <span key={o.id} className="blad">{o.vlak}</span>))}
                </span>
                <span className="naam">{metKlant && <>{s[0].klant.naam}, </>}<span className="heeldatum">{datumNL(s[0].datum)}</span></span>
                <span className="dim klein">{inhoud(s)}</span>
                <span className="open">Stapel</span>
              </summary>
              {metKlant && <p>{naarKlant(s[0])}</p>}
              <ul className="media">{s.map((o) => <li key={o.id}>{stuk(o)}</li>)}</ul>
            </details>
          )}
        </li>
      ))}
    </ul>
  )
}
