"use client"

import { useRef, useState } from "react"
import { useSearchParams } from "next/navigation"
import Link from "next/link"
import { Foto } from "@/components/foto"
import { T } from "@/components/taal"
import type { L } from "@/lib/i18n"
import "@/components/sneltoetsen.css"

// Het productoverzicht van de shop (eigenaar, 21 okt 2026: "maak 2 kolommen voor de
// border pakketten ... daaronder een stille laad meer, zonder dat pagina verspringt",
// en "een moderne filter optie ... en ook een lijst en gridview"). Bewust klein:
// drie soorten om op te filteren en twee weergaven, geen zoekveld of prijsfilter
// zolang er zo weinig producten zijn. Meer laden zet de rest ONDER de knop, dus
// alles wat al in beeld staat blijft staan.

export type Product = {
  id: string
  soort: "border" | "bodem"
  naam: L
  sub: L
  foto?: { src: string; alt: L }
  prijs: L
  href: string
  knop: { href: string; label: L }
}

const SOORTEN = [
  { id: "alles", naam: { nl: "Alles", en: "All" } },
  { id: "border", naam: { nl: "Borderpakketten", en: "Border packages" } },
  { id: "bodem", naam: { nl: "Bodem en maatwerk", en: "Soil and custom" } },
] as const

const EERST = 6

export function Producten({ producten }: { producten: Product[] }) {
  const [soort, setSoort] = useState<(typeof SOORTEN)[number]["id"]>("alles")
  // het shopmenu linkt naar /shop?soort=… (eigenaar, 15 nov 2026)
  const vraag = useSearchParams().get("soort")
  const [vorige, setVorige] = useState<string | null>(null)
  if (vraag !== vorige) {
    setVorige(vraag)
    const s = SOORTEN.find((x) => x.id === vraag)
    if (s) setSoort(s.id)
  }
  // standaard een rustige lijst (architect-lijn, 16 dec 2026); het raster staat in de flap
  const [lijst, setLijst] = useState(true)
  const flap = useRef<HTMLDialogElement>(null)
  const [alles, setAlles] = useState(false)
  const eerstNieuw = useRef<HTMLAnchorElement>(null)

  const gefilterd = producten.filter((p) => soort === "alles" || p.soort === soort)
  const zichtbaar = alles || soort !== "alles" ? gefilterd : gefilterd.slice(0, EERST)
  const over = gefilterd.length - zichtbaar.length

  function meer() {
    setAlles(true)
    // Toetsenbord: door naar het eerste nieuwe product, zonder te scrollen.
    requestAnimationFrame(() => eerstNieuw.current?.focus({ preventScroll: true }))
  }

  return (
    <div>
      {/* Filters in een zijflap, zoals Sneltoetsen (eigenaar, 15 dec 2026): op de pagina
          alleen één knop met wat je nu ziet; de keuzes staan in het paneel. */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-lijn pb-4">
        <p className="m-0 text-[15px] text-gedempt" aria-live="polite"><T t={SOORTEN.find((x) => x.id === soort)!.naam} /> · <T t={{ nl: `${gefilterd.length} producten`, en: `${gefilterd.length} products` }} /></p>
        <button type="button" aria-haspopup="dialog" onClick={() => flap.current?.showModal()} className="ls-knop border border-lijn hover:border-inkt focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-inkt">
          <svg viewBox="0 0 22 22" width="18" height="18" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M3 6h16M6 11h10M9 16h4" /></svg>
          <T t={{ nl: "Filter", en: "Filter" }} />
        </button>
      </div>

      <dialog ref={flap} className="snel-paneel" aria-labelledby="shop-filter-titel" onClick={(e) => e.target === e.currentTarget && flap.current?.close()}>
        <div className="snel-binnen">
          <div className="snel-kop">
            <h2 id="shop-filter-titel" className="snel-titel"><T t={{ nl: "Filter", en: "Filter" }} /></h2>
            <button type="button" className="snel-sluit" onClick={() => flap.current?.close()} aria-label="Sluiten">
              <svg viewBox="0 0 22 22" width="20" height="20" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M5 5l12 12M17 5 5 17" /></svg>
            </button>
          </div>
          <div role="group" aria-label="Soort" className="grid gap-2">
            {SOORTEN.map((s) => {
              const aan = soort === s.id
              const lijstje = s.id === "alles" ? producten : producten.filter((p) => p.soort === s.id)
              return (
                <button key={s.id} type="button" aria-pressed={aan} onClick={() => setSoort(s.id)} className="flex min-h-[48px] items-center justify-between rounded-full border border-[var(--p-lijn)] px-[18px] text-[15px] font-semibold aria-pressed:border-[var(--p-inkt)] aria-pressed:bg-[var(--p-inkt)] aria-pressed:text-[var(--p-grond)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current">
                  <T t={s.naam} />
                  <span className="text-[13px] font-normal tabular-nums opacity-70">{lijstje.length}</span>
                </button>
              )
            })}
          </div>
          <div role="group" aria-label="Weergave" className="flex gap-1 rounded-full border border-[var(--p-lijn)] p-1">
            {[{ v: true, n: { nl: "Lijst", en: "List" } }, { v: false, n: { nl: "Raster", en: "Grid" } }].map((w) => (
              <button key={w.n.nl} type="button" aria-pressed={lijst === w.v} onClick={() => setLijst(w.v)} className={`min-h-[40px] flex-1 rounded-full px-4 text-[14px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current ${lijst === w.v ? "bg-[var(--p-lijn)] font-semibold" : "opacity-70"}`}>
                <T t={w.n} />
              </button>
            ))}
          </div>
          <button type="button" onClick={() => flap.current?.close()} className="ls-knop ls-knop-actie justify-self-start">
            <T t={{ nl: `Toon ${gefilterd.length} producten`, en: `Show ${gefilterd.length} products` }} />
          </button>
        </div>
      </dialog>

      <ul className={`m-0 mt-0 list-none p-0 ${lijst ? "flex flex-col" : "grid grid-cols-2 gap-x-3 gap-y-10 sm:gap-x-[clamp(16px,2vw,32px)] sm:gap-y-[clamp(36px,4vw,64px)]"}`}>
        {zichtbaar.map((p, i) => (
          <li key={p.id} className={`shop-product ${lijst ? "flex items-center gap-4 border-b border-lijn py-5 sm:gap-6" : "flex flex-col"}`}>
            <Link
              ref={alles && i === EERST ? eerstNieuw : undefined}
              href={p.href}
              className={`group no-underline text-inherit focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-inkt rounded-[16px] ${lijst ? "flex min-w-0 flex-1 items-center gap-4 sm:gap-6" : "flex flex-col"}`}
            >
              <div className={lijst ? "w-[72px] shrink-0 sm:w-[112px]" : "overflow-hidden rounded-[var(--foto-hoek)]"}>
                {p.foto ? (
                  <Foto
                    foto={{ src: p.foto.src, width: 1600, height: 1200, alt: p.foto.alt.nl, en: { alt: p.foto.alt.en } }}
                    sizes={lijst ? "112px" : "(min-width: 1024px) 400px, 50vw"}
                    className={`shop-foto ${lijst ? "aspect-square" : "aspect-[4/3] transition-[scale] duration-700 group-hover:scale-[1.04]"}`}
                  />
                ) : (
                  <div className={`flex items-center justify-center rounded-[16px] border border-dashed border-gedempt text-gedempt ${lijst ? "aspect-square rounded-[12px]" : "aspect-[4/3]"}`}>
                    <span className="lbl"><T t={{ nl: "Op maat", en: "Custom" }} /></span>
                  </div>
                )}
              </div>
              <span className="flex min-w-0 flex-col">
                <span className={`syne leading-[1.15] tracking-[-.015em] ${lijst ? "text-[18px] sm:text-[20px]" : "mt-3 line-clamp-2 min-h-[2lh] text-[18px] sm:mt-4 sm:line-clamp-1 sm:min-h-0 sm:text-[clamp(20px,1.8vw,26px)] group-hover:underline group-hover:decoration-1 group-hover:underline-offset-4"}`}><T t={p.naam} /></span>
                <span className={`mt-1 text-[13px] leading-[1.4] text-gedempt sm:text-[14px] ${lijst ? "" : "line-clamp-2 min-h-[2lh]"}`}><T t={p.sub} /></span>
              </span>
            </Link>
            <div className={lijst ? "flex shrink-0 flex-col items-end gap-2 sm:flex-row sm:items-center sm:gap-5" : "mt-auto flex flex-col items-start gap-2 pt-4 sm:flex-row sm:items-center sm:justify-between sm:gap-3"}>
              <span className="text-[15px] tabular-nums"><T t={p.prijs} /></span>
              <Link href={p.knop.href} className="knop-klein bg-inkt text-grond focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-inkt">
                <T t={p.knop.label} />
              </Link>
            </div>
          </li>
        ))}
      </ul>

      {over > 0 ? (
        <div className="mt-10 flex justify-center">
          <button type="button" onClick={meer} className="min-h-[var(--knop-klein)] rounded-full px-5 text-[14px] text-gedempt underline decoration-lijn underline-offset-4 hover:text-inkt hover:decoration-inkt focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-inkt">
            <T t={{ nl: `Meer laden · ${over}`, en: `Load more · ${over}` }} />
          </button>
        </div>
      ) : null}
    </div>
  )
}
