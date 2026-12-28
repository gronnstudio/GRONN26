"use client"

import Link from "next/link"
import { useActionState } from "react"
import { bestel } from "./acties"

const veld = "block w-full min-w-0 rounded-[12px] border border-gedempt bg-veld px-4 py-3 text-[18px] text-inkt outline-none focus:border-inkt focus:shadow-[0_0_0_1px_var(--inkt)]"

export function MaandmailFormulier({ prijs }: { prijs: string }) {
  const [uitkomst, actie, bezig] = useActionState(bestel, {})
  return (
    <form action={actie} className="grid gap-6">
      <label className="flex flex-col gap-2">
        <span className="lbl">Je naam</span>
        <input name="naam" required maxLength={80} autoComplete="name" className={veld} />
      </label>
      <label className="flex flex-col gap-2">
        <span className="lbl">Je e-mail</span>
        <input name="email" type="email" inputMode="email" required maxLength={160} autoComplete="email" className={veld} />
      </label>
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
      <label className="flex items-start gap-3 text-[15px] leading-[1.5]">
        <input type="checkbox" name="akkoord" required className="mt-1 size-[18px] shrink-0 accent-[var(--oranje)]" />
        <span>
          Ik geef GRØNN Studio toestemming om elk jaar {prijs} af te schrijven tot ik opzeg, en ga akkoord met de <Link href="/voorwaarden" className="lnk" target="_blank">voorwaarden</Link>.
        </span>
      </label>
      <button disabled={bezig} className="knop justify-self-start bg-oranje text-antraciet disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-inkt">
        {bezig ? "Even geduld…" : `Bestellen en ${prijs} betalen →`}
      </button>
      {uitkomst.fout && <p role="alert" className="m-0 font-semibold text-oranje-tekst">{uitkomst.fout}</p>}
    </form>
  )
}
