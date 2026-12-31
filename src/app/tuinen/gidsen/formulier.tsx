"use client"

import Link from "next/link"
import { useActionState, useState } from "react"
import { BUNDEL_PRIJS, GIDSEN, GIDS_PRIJS } from "@/lib/data/gidsen"
import { priceLabel } from "@/lib/format"
import { koopGids } from "./acties"

const veld = "block w-full min-w-0 rounded-[12px] border border-gedempt bg-veld px-4 py-3 text-[18px] text-inkt outline-none placeholder:text-voorbeeld focus:border-inkt focus:shadow-[0_0_0_1px_var(--inkt)]"
const keuze = "flex cursor-pointer items-start justify-between gap-4 rounded-[12px] border border-gedempt px-4 py-3 peer-checked:border-inkt peer-checked:shadow-[0_0_0_1px_var(--inkt)] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-inkt"

export function GidsFormulier({ online, start }: { online: boolean; start: string }) {
  const [gekozen, setGekozen] = useState(start)
  const [uitkomst, actie, bezig] = useActionState(koopGids, {})
  const totaal = gekozen === "bundel" ? BUNDEL_PRIJS : GIDS_PRIJS
  const opties = [
    { slug: "bundel", titel: "Alle acht gidsen", zin: `Bundel, samen ${GIDSEN.reduce((n, g) => n + g.paginas, 0)} pagina's`, prijs: BUNDEL_PRIJS },
    ...GIDSEN.map((g) => ({ slug: g.slug, titel: g.titel, zin: `${g.zin} ${g.paginas} pagina's.`, prijs: GIDS_PRIJS })),
  ]
  return (
    <form action={actie} className="grid max-w-[760px] gap-7">
      <fieldset className="m-0 grid gap-2 border-0 p-0">
        <legend className="lbl mb-3 p-0">Welke gids</legend>
        {opties.map((o) => (
          <label key={o.slug} className="block">
            <input type="radio" name="gids" value={o.slug} checked={gekozen === o.slug} onChange={() => setGekozen(o.slug)} className="peer sr-only" />
            <span className={keuze}>
              <span>
                <b className="block text-[17px]">{o.titel}</b>
                <span className="block text-[14px] leading-[1.5] text-gedempt">{o.zin}</span>
              </span>
              <span className="shrink-0 text-[17px] font-semibold tabular-nums">{priceLabel(o.prijs)}</span>
            </span>
          </label>
        ))}
      </fieldset>

      <div className="grid gap-5 border-t border-lijn pt-7 sm:grid-cols-2">
        <label className="flex flex-col gap-2">
          <span className="lbl">Jouw naam</span>
          <input name="naam" required autoComplete="name" className={veld} />
        </label>
        <label className="flex flex-col gap-2">
          <span className="lbl">Jouw e-mail</span>
          <input name="email" type="email" inputMode="email" required autoComplete="email" className={veld} />
        </label>
      </div>
      <p className="-mt-3 mb-0 text-[14px] leading-[1.5] text-gedempt">Je naam en e-mail komen onderaan elke pagina van je eigen exemplaar.</p>
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />

      <label className="flex items-start gap-3 text-[15px] leading-[1.5]">
        <input type="checkbox" name="akkoord" required className="mt-1 size-[18px] shrink-0 accent-[var(--oranje)]" />
        <span>Ik ga akkoord met de <Link href="/voorwaarden" className="lnk" target="_blank">voorwaarden</Link>.</span>
      </label>
      <label className="-mt-3 flex items-start gap-3 text-[15px] leading-[1.5]">
        <input type="checkbox" name="direct" required className="mt-1 size-[18px] shrink-0 accent-[var(--oranje)]" />
        <span>Ik wil de gids meteen downloaden en weet dat ik daarna geen herroepingsrecht meer heb.</span>
      </label>

      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <p className="m-0">
          <span className="lbl block text-gedempt">Totaal, incl. btw</span>
          <span className="syne text-[clamp(32px,4vw,44px)] leading-none tabular-nums">{priceLabel(totaal)}</span>
        </p>
        <button disabled={bezig || !online} className="knop bg-oranje text-antraciet disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-inkt">
          {bezig ? "Even geduld…" : "Kopen en betalen →"}
        </button>
      </div>
      <p className="-mt-3 mb-0 text-[14px] leading-[1.5] text-gedempt">
        {online ? "Je betaalt veilig via Mollie. Direct daarna download je de PDF, en je krijgt de link ook per mail." : "Online kopen staat nog niet aan. App Nick op 06 18 11 80 14."}
      </p>
      {uitkomst.fout && <p role="alert" className="m-0 font-semibold text-oranje-tekst">{uitkomst.fout}</p>}
    </form>
  )
}
