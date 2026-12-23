"use client"

import Link from "next/link"
import { useOptimistic, useState, useTransition } from "react"
import { STAPPEN } from "@/components/crm/kop"
import { KLANT_FASEN, type KlantFase } from "@/lib/crm/klant"
import { euro } from "@/lib/format"
import { zetFase } from "@/app/dashboard/klanten/acties"

// Het bord: één kolom per fase tot en met Uitvoering. Een klus sleep je naar de
// volgende kolom, of je kiest de fase onderaan de kaart (telefoon, toetsenbord).
// Opgeleverd en Verloren staan eronder: daar hoef je niets meer mee, maar je kunt
// er wel een klus op loslaten. Op de telefoon zie je één fase tegelijk.
export type Kaart = { id: string; naam: string; wat: string; plaats: string; fase: KlantFase; volgende: string; bedrag?: number; open: number; opvolgen?: string; teLaat?: boolean; vandaag?: boolean }

const KOLOMMEN = STAPPEN.filter((f) => f !== "Opgeleverd")
const KLAAR: KlantFase[] = ["Opgeleverd", "Verloren"]
const rond = (n: number) => euro(Math.round(n)).replace(/,00$/, "")
const kort = (d: string) => new Date(`${d}T12:00`).toLocaleDateString("nl-NL", { day: "numeric", month: "short" })

export function Pijplijn({ kaarten, begin, aanvragen }: { kaarten: Kaart[]; begin?: KlantFase; aanvragen: number }) {
  const [, start] = useTransition()
  const [lijst, verplaats] = useOptimistic(kaarten, (k, { id, fase }: { id: string; fase: KlantFase }) => k.map((x) => (x.id === id ? { ...x, fase } : x)))
  const [gekozen, kies] = useState<KlantFase>(begin ?? KOLOMMEN.find((f) => kaarten.some((k) => k.fase === f)) ?? "Aanvraag")
  const [boven, zetBoven] = useState<KlantFase>()

  const zet = (id: string, fase: KlantFase) =>
    start(async () => {
      verplaats({ id, fase })
      await zetFase(id, fase)
    })
  const vang = (f: KlantFase) => ({
    onDragOver: (e: React.DragEvent) => {
      e.preventDefault()
      if (boven !== f) zetBoven(f)
    },
    onDragLeave: (e: React.DragEvent) => !e.currentTarget.contains(e.relatedTarget as Node) && zetBoven(undefined),
    onDrop: (e: React.DragEvent) => {
      e.preventDefault()
      zetBoven(undefined)
      const id = e.dataTransfer.getData("text/plain")
      if (lijst.some((k) => k.id === id && k.fase !== f)) zet(id, f)
    },
  })
  const van = (f: KlantFase) => lijst.filter((k) => k.fase === f)

  return (
    <>
      <div role="group" aria-label="Fase kiezen" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:-mx-8 sm:px-8 lg:hidden">
        {KLANT_FASEN.map((f) => (
          <button key={f} type="button" aria-pressed={gekozen === f} onClick={() => kies(f)} className={`min-h-[44px] shrink-0 cursor-pointer rounded-full border px-4 text-[14px] font-medium ${gekozen === f ? "border-inkt bg-inkt text-grond" : "border-lijn-sterk bg-vlak"}`}>
            {f} <span className="crm-cijfer">{van(f).length}</span>
          </button>
        ))}
      </div>

      <div className="mt-5 lg:mt-0 lg:grid lg:grid-cols-3 lg:gap-x-3 lg:gap-y-6 xl:grid-cols-6">
        {KOLOMMEN.map((f) => {
          const hier = van(f)
          const som = hier.reduce((t, k) => t + (k.bedrag ?? 0), 0)
          return (
            <section key={f} aria-label={f} {...vang(f)} className={`min-w-0 rounded-b-[8px] xl:min-h-[46vh] ${gekozen === f ? "" : "max-lg:hidden"} ${boven === f ? "bg-accent-zacht" : ""}`}>
              <header className={`border-t-[5px] pt-2 pb-3 ${boven === f ? "border-accent" : hier.length ? "border-inkt" : "border-lijn-sterk"}`}>
                <h2 className="m-0 text-[14px] font-semibold">{f}</h2>
                <p className="crm-cijfer m-0 text-[13px] text-gedempt">{hier.length ? `${hier.length} ${hier.length === 1 ? "klant" : "klanten"}${som ? `, ${rond(som)}` : ""}` : "Leeg"}</p>
              </header>
              {f === "Aanvraag" && aanvragen > 0 && (
                <Link href="/dashboard/aanvragen" className="mb-2 block border-t border-lijn py-2 text-[13px] font-semibold underline underline-offset-3 max-lg:py-3">
                  {aanvragen} {aanvragen === 1 ? "nieuwe aanvraag" : "nieuwe aanvragen"} bekijken
                </Link>
              )}
              <div className="grid gap-2 sm:max-lg:grid-cols-2">{hier.map((k) => <KlantKaart key={k.id} k={k} zet={zet} />)}</div>
            </section>
          )
        })}
      </div>

      <div className="grid gap-x-3 lg:mt-8 lg:grid-cols-2">
        {KLAAR.map((f) => {
          const hier = van(f)
          return (
            <section key={f} aria-label={f} {...vang(f)} className={`rounded-b-[8px] ${gekozen === f ? "" : "max-lg:hidden"} ${boven === f ? "bg-accent-zacht" : ""}`}>
              <header className={`flex items-baseline justify-between border-t-[5px] pt-2 pb-2 ${boven === f ? "border-accent" : "border-lijn-sterk"}`}>
                <h2 className="m-0 text-[14px] font-semibold">{f}</h2>
                <p className="crm-cijfer m-0 text-[13px] text-gedempt">{hier.length || "Sleep hier een klus heen"}</p>
              </header>
              <ul className="m-0 max-h-[320px] list-none overflow-y-auto p-0">
                {hier.map((k) => (
                  <li key={k.id} draggable onDragStart={(e) => e.dataTransfer.setData("text/plain", k.id)} className="flex items-center gap-3 border-t border-lijn py-2">
                    <Link href={`/dashboard/klanten/${k.id}`} draggable={false} className="min-w-0 flex-1 truncate hover:underline">
                      <span className="font-semibold">{k.naam}</span>
                      {k.wat && <span className="text-gedempt">, {k.wat}</span>}
                    </Link>
                    {k.open > 0 && <span className="crm-cijfer text-[13px] whitespace-nowrap text-let">{euro(k.open)} open</span>}
                    <FaseKeuze k={k} zet={zet} />
                  </li>
                ))}
              </ul>
            </section>
          )
        })}
      </div>
    </>
  )
}

function KlantKaart({ k, zet }: { k: Kaart; zet: (id: string, fase: KlantFase) => void }) {
  return (
    <div draggable onDragStart={(e) => e.dataTransfer.setData("text/plain", k.id)} className="relative min-w-0 rounded-[8px] border border-lijn bg-vlak p-3 hover:border-lijn-sterk lg:cursor-grab lg:active:cursor-grabbing">
      {/* De hele kaart is de link; de fasekeuze ligt erbovenop. */}
      <Link href={`/dashboard/klanten/${k.id}`} draggable={false} className="text-[14px] leading-[1.3] font-semibold [overflow-wrap:anywhere] after:absolute after:inset-0 after:content-[''] hover:underline">
        {k.naam}
      </Link>
      {(k.wat || k.plaats) && <p className="m-0 mt-0.5 line-clamp-2 text-[13px] leading-[1.4] text-gedempt">{[k.wat, k.plaats].filter(Boolean).join(", ")}</p>}
      {(!!k.bedrag || k.open > 0) && (
        <p className="crm-cijfer m-0 mt-2 flex flex-wrap justify-between gap-x-2 text-[13px] font-semibold">
          {!!k.bedrag && <span>{rond(k.bedrag)}</span>}
          {k.open > 0 && <span className="font-normal text-let">{rond(k.open)} open</span>}
        </p>
      )}
      <p className="m-0 mt-2 border-t border-lijn pt-2 text-[13px] leading-[1.4]">
        {k.volgende || (k.opvolgen ? "Opvolgen" : <span className="text-gedempt">Geen volgende stap</span>)}
        {k.opvolgen && <span className={`block ${k.teLaat ? "text-let" : "text-gedempt"}`}>{k.vandaag ? "Vandaag" : kort(k.opvolgen)}</span>}
      </p>
      <FaseKeuze k={k} zet={zet} />
    </div>
  )
}

function FaseKeuze({ k, zet }: { k: Kaart; zet: (id: string, fase: KlantFase) => void }) {
  return (
    <select
      aria-label={`Fase van ${k.naam}`}
      value={k.fase}
      onChange={(e) => zet(k.id, e.target.value as KlantFase)}
      className="relative z-[1] -ml-1 min-h-[28px] max-w-full cursor-pointer rounded-[6px] border-0 bg-transparent text-[13px] text-gedempt hover:text-inkt max-lg:min-h-[44px]"
    >
      {KLANT_FASEN.map((f) => (
        <option key={f}>{f}</option>
      ))}
    </select>
  )
}
