import type { Metadata } from "next"
import Link from "next/link"
import { redirect } from "next/navigation"
import { after } from "next/server"
import { Blok, FaseLijn, Kop, Leeg } from "@/components/crm/kop"
import { NieuwKnop } from "@/components/crm/nieuw"
import { leesKlanten } from "@/lib/beheer/klanten"
import { leesStand } from "@/lib/beheer/stand"
import { bewaarAlleWhatsapp } from "@/lib/beheer/whatsapp"
import { klusdagen, onderhoudsbeurten } from "@/lib/crm/agenda"
import { LOPEND, geldOverzicht, nuDoen, pijplijn, plusDagen, vandaagNL, type Actie } from "@/lib/crm/overzicht"
import { euro } from "@/lib/format"

// Vandaag, de startpagina van het CRM (Nick koos richting A, 23 dec 2026: openen
// op wat er vandaag moet). Van boven naar beneden: hoeveel klanten in elke fase
// zitten, wie je nu moet bellen, mailen of herinneren, en ernaast de komende twee
// weken en het geld dat nog moet komen. Rekenen gebeurt in src/lib/crm/overzicht.ts.
export const metadata: Metadata = { title: "Vandaag" }
export const dynamic = "force-dynamic"

// De oude tabbladen van het dashboard (?tab=) zijn eigen onderdelen geworden.
const OUD: Record<string, string> = { klanten: "/dashboard/aanvragen", geld: "/dashboard/geld", social: "/dashboard/social", links: "/dashboard/links" }

const kort = (d: string) => new Date(`${d.slice(0, 10)}T12:00`).toLocaleDateString("nl-NL", { weekday: "short", day: "numeric", month: "short" })
const TELWOORD = ["Niets", "Eén ding", "Twee dingen", "Drie dingen", "Vier dingen", "Vijf dingen", "Zes dingen", "Zeven dingen", "Acht dingen", "Negen dingen", "Tien dingen"]

export default async function Vandaag({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab } = await searchParams
  if (tab && OUD[tab]) redirect(OUD[tab])

  const [klanten, stand] = await Promise.all([leesKlanten(), leesStand()])
  const nu = vandaagNL()
  after(() => bewaarAlleWhatsapp(klanten, nu))
  const tot = plusDagen(nu, 14)
  const doen = nuDoen(klanten, stand, nu)
  const geld = geldOverzicht(klanten, nu)
  const nieuw = stand.aanvragen.filter((a) => !a.klaar).length
  const fasen = pijplijn(klanten)
    .filter((f) => f.fase !== "Verloren")
    .map((f) => (f.fase === "Aanvraag" ? { ...f, aantal: f.aantal + nieuw } : f))

  // De komende twee weken: klusdagen, onderhoudsbeurten, eigen planning en wanneer je wie opvolgt.
  const agenda = [
    ...[...klusdagen(klanten), ...onderhoudsbeurten(klanten, nu, tot)].map((p) => ({ datum: p.datum, wat: p.wat, href: p.href })),
    ...stand.planning.map((p) => ({ datum: p.datum, wat: p.wat, href: "/dashboard/planning" })),
    ...klanten.filter((k) => [...LOPEND, "Aanvraag", "Opname", "Offerte"].includes(k.fase)).map((k) => ({ datum: k.opvolgen, wat: `${k.naam}${k.volgende ? `: ${k.volgende}` : ""}`, href: `/dashboard/klanten/${k.id}` })),
  ]
    .filter((p) => p.datum > nu && p.datum <= tot)
    .sort((a, b) => a.datum.localeCompare(b.datum))
  const datum = new Date().toLocaleDateString("nl-NL", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Amsterdam" })

  return (
    <>
      <Kop titel={`${TELWOORD[doen.length] ?? `${doen.length} dingen`} vandaag`} sub={datum[0].toUpperCase() + datum.slice(1)}>
        <NieuwKnop />
      </Kop>
      <main className="max-w-[1440px] px-8 pt-6 pb-12">
        <ol aria-label="Klanten per fase" className="m-0 grid list-none grid-cols-4 gap-x-1 gap-y-4 p-0 sm:grid-cols-7">
          {fasen.map((f) => (
            <li key={f.fase}>
              <Link href={`/dashboard/klanten?fase=${f.fase}`} className={`block border-t-[5px] pt-2 hover:border-accent ${f.aantal ? "border-inkt" : "border-lijn-sterk"}`}>
                <span className="crm-cijfer block text-[21px] leading-[1.25] font-semibold">{f.aantal}</span>
                <span className="block text-[12px] sm:text-[13px]">{f.fase}</span>
                {f.waarde > 0 && f.fase !== "Opgeleverd" && <span className="crm-cijfer hidden text-[13px] text-gedempt sm:block">{euro(Math.round(f.waarde)).replace(/,00$/, "")}</span>}
              </Link>
            </li>
          ))}
        </ol>

        <div className="mt-9 grid gap-x-11 gap-y-10 @min-[960px]:grid-cols-[minmax(0,1fr)_300px]">
          <Blok titel="Nu doen">
            {doen.length ? (
              <ul className="m-0 list-none border-b border-lijn p-0">{doen.map((a) => <Rij key={a.id} a={a} />)}</ul>
            ) : (
              <Leeg>Niemand om te bellen en niets te laat. Rechts zie je wat eraan komt.</Leeg>
            )}
          </Blok>

          <div className="grid content-start gap-9">
            <Blok titel="Komende twee weken" rechts={<Link href="/dashboard/planning" className="text-accent-tekst">Planning</Link>}>
              {agenda.length ? (
                <ul className="m-0 list-none border-b border-lijn p-0">
                  {agenda.slice(0, 8).map((a, i) => (
                    <li key={i} className="border-t border-lijn">
                      <Link href={a.href} className="grid grid-cols-[76px_minmax(0,1fr)] gap-3 py-2.5 hover:underline">
                        <span className="crm-cijfer text-[13px] text-gedempt">{kort(a.datum)}</span>
                        <span className="truncate">{a.wat}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="m-0 border-t border-lijn pt-2.5 text-gedempt">Nog niets gepland.</p>
              )}
              {agenda.length > 8 && <p className="m-0 mt-2 text-[13px] text-gedempt">En nog {agenda.length - 8} in de planning.</p>}
            </Blok>

            <Blok titel="Nog te ontvangen" rechts={<span className="crm-cijfer text-[14px] font-semibold">{euro(geld.teOntvangenSom)}</span>}>
              {geld.teOntvangen.length ? (
                <ul className="m-0 list-none border-b border-lijn p-0">
                  {geld.teOntvangen.slice(0, 6).map((s) => (
                    <li key={`${s.klant.id}-${s.nummer}`} className="border-t border-lijn">
                      <Link href={`/dashboard/klanten/${s.klant.id}?tab=stukken`} className="flex justify-between gap-3 py-2.5 hover:underline">
                        <span className="truncate">{s.klant.naam}</span>
                        <span className="crm-cijfer">{euro(s.bedrag)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="m-0 border-t border-lijn pt-2.5 text-gedempt">Alle facturen zijn betaald.</p>
              )}
              {geld.teOntvangen.length > 6 && <Link href="/dashboard/facturen" className="mt-2 inline-block text-[13px] text-accent-tekst">Alle {geld.teOntvangen.length} facturen</Link>}
            </Blok>
          </div>
        </div>
      </main>
    </>
  )
}

function Rij({ a }: { a: Actie }) {
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 border-t border-lijn py-3.5 @min-[760px]:grid-cols-[minmax(0,1fr)_112px_120px_116px]">
      <Link href={a.href} className="group min-w-0">
        <span className="block truncate text-[15px] font-semibold group-hover:underline">{a.naam}</span>
        {a.wat && <span className="block truncate text-[13px] text-gedempt">{a.wat}</span>}
      </Link>
      <span className="hidden @min-[760px]:block">{a.fase && <FaseLijn fase={a.fase} />}</span>
      <span className={`text-[13px] max-[1023px]:col-start-1 max-[1023px]:row-start-2 @min-[760px]:!col-auto @min-[760px]:!row-auto ${a.laat ? "text-let" : "text-gedempt"}`}>{a.wanneer}</span>
      {a.knop && (
        <a href={a.knop.href} aria-label={`${a.knop.label}: ${a.naam}`} className="crm-knop-rand max-lg:min-h-[44px] max-[1023px]:col-start-2 max-[1023px]:row-span-2 max-[1023px]:row-start-1 @min-[760px]:!col-auto @min-[760px]:!row-auto" {...(a.knop.href.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})}>
          {a.knop.label}
        </a>
      )}
    </li>
  )
}
