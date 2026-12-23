import type { Metadata } from "next"
import { faseBadge } from "@/lib/crm/klant"
import Link from "next/link"
import { Kop } from "@/components/crm/kop"
import { Pijplijn } from "@/components/beheer/pijplijn"
import { BRONNEN, KLANT_FASEN, KLANT_SOORTEN, geld, gewogen, isOpen, laatsteCalculatie, leesKlanten, opslagAan } from "@/lib/beheer/klanten"
import { leesStand } from "@/lib/beheer/stand"
import { toonEuro } from "@/lib/crm/geld"
import { euro } from "@/lib/format"
import { nieuweKlant } from "./acties"

// Klanten als bord of als tabel (richting B uit het herontwerp, 23 dec 2026). Een
// klus sleep je naar de volgende fase; de kaart opent de klant. Het formulier voor
// een nieuwe klant staat er alleen als je erom vraagt (?nieuw=1).
export const metadata: Metadata = { title: "Klanten" }
export const dynamic = "force-dynamic"

const veld = "crm-veld"
const vandaag = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Amsterdam" })
const kortDatum = (d: string) => new Date(`${d}T12:00`).toLocaleDateString("nl-NL", { day: "numeric", month: "short" })

export default async function Klanten({ searchParams }: { searchParams: Promise<{ weergave?: string; soort?: string; q?: string; nieuw?: string; fase?: string }> }) {
  const { weergave, soort, q, nieuw, fase } = await searchParams
  const tabel = weergave === "tabel"
  const [alle, stand] = await Promise.all([leesKlanten(), leesStand()])
  const zoek = (q ?? "").trim().toLowerCase()
  const klanten = alle.filter(
    (k) =>
      (!soort || k.soort === soort) &&
      (!zoek || [k.naam, k.bedrijf, k.wat, k.plaats, k.email, k.telefoon, k.contact, ...k.tags].join(" ").toLowerCase().includes(zoek)),
  )
  const nu = vandaag()
  const kaarten = klanten.map((k) => {
    const g = geld(k)
    const calc = laatsteCalculatie(k)
    return {
      id: k.id,
      naam: k.naam,
      wat: k.wat,
      plaats: k.plaats,
      fase: k.fase,
      volgende: k.volgende,
      bedrag: g.offerte ?? (calc ? calc.v.totaal / 100 : undefined) ?? (g.gefactureerd || undefined),
      open: g.open,
      opvolgen: k.opvolgen,
      teLaat: !!k.opvolgen && k.opvolgen < nu && isOpen(k.fase),
      vandaag: k.opvolgen === nu,
    }
  })
  const open = alle.reduce((t, k) => t + geld(k).open, 0)
  const lopend = alle.filter((k) => isOpen(k.fase) && k.fase !== "Aanvraag")
  const leads = alle.filter((k) => ["Aanvraag", "Opname", "Offerte"].includes(k.fase))
  const pijplijnGewogen = leads.reduce((t, k) => t + gewogen(k), 0)
  const opvolgen = alle.filter((k) => k.opvolgen && k.opvolgen <= nu && isOpen(k.fase))
  const basis = (extra: Record<string, string | undefined>) => {
    const p = new URLSearchParams(Object.entries({ weergave, soort, q, ...extra }).filter(([, v]) => v) as [string, string][])
    return `/dashboard/klanten${p.size ? `?${p}` : ""}`
  }

  return (
    <>
      <Kop
        titel="Klanten"
        sub={
          <>
            {lopend.length} {lopend.length === 1 ? "lopende klus" : "lopende klussen"}. Leads samen <span className="whitespace-nowrap">{toonEuro(pijplijnGewogen)}</span>, gewogen naar je kans.
            {open > 0 && <> Nog te ontvangen <span className="whitespace-nowrap">{euro(open)}</span>.</>}
          </>
        }
      >
        <Link href={basis({ nieuw: "1" })} className="crm-knop">Nieuwe klant</Link>
      </Kop>
      <main className="px-8 pt-6 pb-12">
        {nieuw && (
          <form id="nieuw" action={nieuweKlant} aria-label="Nieuwe klant" className="crm-paneel mb-6 grid gap-4 p-5 sm:grid-cols-2 @min-[960px]:grid-cols-3">
            <label className="grid gap-1 text-[13px]">Naam<input name="naam" required autoFocus className={veld} /></label>
            <label className="grid gap-1 text-[13px]">Telefoon<input name="telefoon" type="tel" className={veld} /></label>
            <label className="grid gap-1 text-[13px]">E-mail<input name="email" type="email" className={veld} /></label>
            <label className="grid gap-1 text-[13px]">Wat wil de klant?<input name="wat" className={veld} /></label>
            <label className="grid gap-1 text-[13px]">Plaats<input name="plaats" className={veld} /></label>
            <label className="grid gap-1 text-[13px]">
              Hoe binnengekomen
              <select name="bron" defaultValue="" className={veld}>
                <option value="" disabled>Kies</option>
                {BRONNEN.map((b) => (
                  <option key={b}>{b}</option>
                ))}
              </select>
            </label>
            <div className="col-span-full flex flex-wrap items-center gap-2">
              <button className="crm-knop">Klant toevoegen</button>
              <Link href={basis({ nieuw: undefined })} className="crm-knop-stil">Annuleren</Link>
              {!opslagAan() && <span className="text-[13px] text-let">Opslag staat uit: wijzigingen worden niet bewaard.</span>}
            </div>
          </form>
        )}

        {opvolgen.length > 0 && (
          <section aria-label="Opvolgen" className="mb-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-1 rounded-[8px] bg-inkt px-4 py-3 text-grond">
            <p className="m-0 min-w-0">
              <span className="font-semibold">Nu opvolgen: </span>
              {opvolgen.slice(0, 3).map((k, i) => (
                <span key={k.id}>
                  {i > 0 && ", "}
                  <Link href={`/dashboard/klanten/${k.id}`} className="underline underline-offset-3">{k.naam}</Link>
                </span>
              ))}
              {opvolgen.length > 3 && ` en nog ${opvolgen.length - 3}`}
            </p>
            <Link href="/dashboard" className="underline underline-offset-3">Alles van vandaag</Link>
          </section>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4">
          <nav aria-label="Weergave" className="flex gap-5 text-[14px] font-semibold">
            <Link href={basis({ weergave: undefined })} aria-current={!tabel ? "page" : undefined} className={`border-b-2 py-2 ${!tabel ? "border-inkt" : "border-transparent text-gedempt hover:text-inkt"}`}>Bord</Link>
            <Link href={basis({ weergave: "tabel" })} aria-current={tabel ? "page" : undefined} className={`border-b-2 py-2 ${tabel ? "border-inkt" : "border-transparent text-gedempt hover:text-inkt"}`}>Tabel</Link>
          </nav>
          <form className="flex flex-wrap items-center gap-2" action="/dashboard/klanten">
            {tabel && <input type="hidden" name="weergave" value="tabel" />}
            <input name="q" defaultValue={q} placeholder="Naam, plaats of tag" aria-label="Zoeken" className={`${veld} w-full sm:w-[260px]`} />
            <select name="soort" defaultValue={soort ?? ""} aria-label="Soort contact" className={veld}>
              <option value="">Alle soorten</option>
              {KLANT_SOORTEN.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
            <button className="crm-knop-rand">Filter</button>
            {(q || soort) && <Link href={basis({ q: undefined, soort: undefined })} className="crm-knop-stil">Wissen</Link>}
          </form>
        </div>

        <div className="mt-6">
          {tabel ? (
            <table className="crm-tabel">
              <thead>
                <tr>
                  {["Naam", "Soort", "Fase", "Plaats", "Contact", "Bron", "Opvolgen", "Waarde", "Open"].map((h) => (
                    <th key={h} className={h === "Waarde" || h === "Open" ? "text-right" : ""}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {klanten.map((k) => {
                  const g = geld(k)
                  const calc = laatsteCalculatie(k)
                  return (
                    <tr key={k.id}>
                      <td>
                        <Link href={`/dashboard/klanten/${k.id}`} className="crm-link">{k.naam}</Link>
                        {k.wat && <span className="block max-w-[340px] truncate text-[12px] text-gedempt">{k.wat}</span>}
                      </td>
                      <td>{k.soort}</td>
                      <td><span className={faseBadge(k.fase)}>{k.fase}</span></td>
                      <td>{k.plaats}</td>
                      <td className="text-[13px] whitespace-nowrap">{[k.telefoon, k.email].filter(Boolean).join(", ") || k.contact}</td>
                      <td>{k.bron}</td>
                      <td className={`crm-cijfer text-[13px] ${k.opvolgen && k.opvolgen <= nu && isOpen(k.fase) ? "font-semibold text-let" : ""}`}>{k.opvolgen ? kortDatum(k.opvolgen) : ""}</td>
                      <td className="crm-cijfer text-right">{g.offerte ? euro(g.offerte) : calc ? toonEuro(calc.v.totaal) : k.waarde ? toonEuro(k.waarde) : ""}</td>
                      <td className={`crm-cijfer text-right ${g.open > 0 ? "text-let" : "text-gedempt"}`}>{g.open > 0 ? euro(g.open) : ""}</td>
                    </tr>
                  )
                })}
                {!klanten.length && (
                  <tr>
                    <td colSpan={9} className="py-6 text-center text-gedempt">Geen klanten gevonden{zoek ? ` voor "${q}"` : ""}.</td>
                  </tr>
                )}
              </tbody>
            </table>
          ) : (
            <Pijplijn key={fase} aanvragen={stand.aanvragen.filter((a) => !a.klaar).length} kaarten={kaarten} begin={KLANT_FASEN.find((f) => f === fase)} />
          )}
        </div>
      </main>
    </>
  )
}
