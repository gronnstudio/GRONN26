import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { headers } from "next/headers"
import { Kop } from "@/components/crm/kop"
import { rol } from "@/lib/crm/toegang"
import { DUREN, geldig, maakCode, plaatsOf, wanneer } from "@/lib/afspraak"
import { vandaagNL } from "@/lib/crm/overzicht"

// Kennismaking als agenda-uitnodiging (Nick, 11 dec 2026). Datum, tijd en plaats invullen, en je
// krijgt een link die je via WhatsApp deelt. De klant tikt erop en zet het in zijn agenda. Een
// gewoon GET-formulier: er wordt niets opgeslagen, de link ís de afspraak.
export const metadata: Metadata = { title: "Kennismaking delen" }
export const dynamic = "force-dynamic"

export default async function Uitnodiging({ searchParams }: { searchParams: Promise<{ datum?: string; tijd?: string; duur?: string; plaats?: string }> }) {
  // src/proxy.ts houdt /dashboard al dicht; hier nog eens, want alleen de eigenaar mag links ondertekenen.
  if ((await rol()) !== "eigenaar") notFound()
  const invoer = await searchParams
  const a = invoer.datum ? geldig(invoer) : null
  const code = a ? maakCode(a) : ""
  const pad = code ? `/afspraak/${code}` : ""
  const link = pad ? `https://${(await headers()).get("host") ?? "gronn.studio"}${pad}` : ""
  const bericht = a && link ? `Hoi! Hierbij de kennismaking: ${wanneer(a)}, ${plaatsOf(a).toLowerCase()}. Met deze link zet je hem in je agenda:\n${link}` : ""

  return (
    <>
      <Kop pad={[{ naam: "Werk" }, { naam: "Kennismaking delen" }]} titel="Kennismaking delen" sub="Vul in wanneer en waar. Je krijgt een link die de klant in één tik in zijn agenda zet (iPhone, Android, Google Agenda)." />
      <main className="mx-auto grid max-w-[1440px] items-start gap-6 px-4 py-6 sm:px-8 lg:grid-cols-[360px_1fr]">
        <form method="get" className="crm-paneel grid gap-3 p-5">
          <label className="grid gap-1 text-[13px]">
            Datum
            <input type="date" name="datum" required defaultValue={a?.datum ?? vandaagNL()} className="crm-veld" />
          </label>
          <label className="grid gap-1 text-[13px]">
            Tijd
            <input type="time" name="tijd" required step={300} defaultValue={a?.tijd ?? "10:00"} className="crm-veld" />
          </label>
          <label className="grid gap-1 text-[13px]">
            Hoe lang
            <select name="duur" defaultValue={String(a?.duur ?? 60)} className="crm-veld">
              {DUREN.map((d) => <option key={d} value={d}>{d} minuten</option>)}
            </select>
          </label>
          <label className="grid gap-1 text-[13px]">
            Waar (leeg = Bij jou thuis)
            <input name="plaats" maxLength={80} defaultValue={a?.plaats ?? ""} placeholder="bijv. Bij jou thuis, Stein" className="crm-veld" />
          </label>
          <p className="m-0 text-[12px] text-gedempt">Wie de link heeft, ziet wat hier staat. Een straatnaam is dus niet nodig.</p>
          <button className="crm-knop">Maak link</button>
          {invoer.datum && !a && <p role="alert" className="m-0 text-[13px] text-let">Datum of tijd klopt niet.</p>}
          {a && !code && <p role="alert" className="m-0 text-[13px] text-let">AUTH_SECRET ontbreekt, dus er kan geen link gemaakt worden.</p>}
        </form>

        {a && link && (
          <section aria-labelledby="link-kop" className="crm-paneel grid gap-4 p-5">
            <h2 id="link-kop" className="m-0 text-[15px] font-semibold">Kennismaking {wanneer(a)}</h2>
            <label className="grid gap-1 text-[13px]">
              Bericht voor de klant
              <textarea readOnly rows={4} value={bericht} className="crm-veld font-[inherit]" />
            </label>
            <div className="flex flex-wrap gap-2">
              <a href={`https://wa.me/?text=${encodeURIComponent(bericht)}`} target="_blank" rel="noreferrer" className="crm-knop">Deel via WhatsApp</a>
              <a href={link} target="_blank" rel="noreferrer" className="crm-knop-rand">Bekijk wat de klant ziet</a>
              <a href={`${pad}/agenda.ics`} className="crm-knop-rand">Agendabestand (.ics)</a>
            </div>
          </section>
        )}
      </main>
    </>
  )
}
