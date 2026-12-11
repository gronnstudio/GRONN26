import Link from "next/link"
import type { Service } from "@/lib/data/services"
import { T, type Tekst } from "@/components/taal"
import type { L } from "@/lib/i18n"
import { kortePrijs, prijsblok } from "./prijs"

// Rij-raster uit WF-019/WF-031: dienst · wat · prijs · +/− (zonder nummer, eigenaar 14 nov 2026).
// Prijzen staan sinds 11 dec 2026 alleen op /prijzen (eigenaar: "Bouw 1
// prijspagina en haal prijzen van andere pagina's af"); elders zonder kolom.
const RIJ_BASIS = "grid grid-cols-[minmax(0,1fr)_14px] gap-x-[12px] gap-y-[6px] md:gap-x-[32px] md:gap-y-0"
const RIJ = `${RIJ_BASIS} md:grid-cols-[minmax(0,4fr)_minmax(0,5fr)_minmax(0,2fr)_20px]`
const RIJ_ZONDER = `${RIJ_BASIS} md:grid-cols-[minmax(0,4fr)_minmax(0,7fr)_20px]`

// Lange samenstellingen breken anders niet af (Chrome kent geen Nederlandse
// afbreekregels): een zacht afbreekstreepje op de naad.
const NAAD: Record<string, string> = { Onderhoudsabonnement: "Onderhouds\u00ADabonnement" }
const afbreekbaar = (t: string) => t.split(" ").map((w) => NAAD[w] ?? w).join(" ")

/** De kolomkoppen boven de rijen; alleen vanaf md, zoals in het wireframe. */
export function DienstKolommen({ metPrijs = false }: { metPrijs?: boolean }) {
  return (
    <div aria-hidden="true" className={`${metPrijs ? RIJ : RIJ_ZONDER} lbl hidden py-[10px] text-gedempt md:grid`}>
      <span>
        <T t={{ nl: "Dienst", en: "Service" }} />
      </span>
      <span>
        <T t={{ nl: "Wat", en: "What" }} />
      </span>
      {metPrijs ? (
        <span className="text-right">
          <T t={{ nl: "Prijs incl. btw", en: "Price incl. VAT" }} />
        </span>
      ) : null}
      <span />
    </div>
  )
}

function Lijst({ kop, items, gedempt = false }: { kop: Tekst; items: L[]; gedempt?: boolean }) {
  return (
    <div className="min-w-0">
      <h3 className="lbl m-0 mb-[12px] font-normal text-gedempt"><T t={kop} /></h3>
      <ul className="m-0 list-none p-0">
        {items.map((i) => (
          <li key={i.nl} className={`border-t border-lijn py-[8px] text-[15px] leading-normal ${gedempt ? "text-gedempt" : ""}`}>
            <T t={i} />
          </li>
        ))}
      </ul>
    </div>
  )
}

/**
 * Eén dienst als openklapbare rij (WF-031): dicht de naam, één zin en de
 * prijs; open wat erbij hoort, wat niet, en alle prijzen. Native
 * <details>, dus geen JavaScript en vanzelf bedienbaar met het toetsenbord.
 */
export function DienstRij({ dienst, metPrijs = false }: { dienst: Service; metPrijs?: boolean }) {
  const prijs = prijsblok(dienst)
  return (
    <details id={dienst.slug} className="group scroll-mt-[96px] border-t border-lijn last:border-b">
      <summary
        className={`${metPrijs ? RIJ : RIJ_ZONDER} cursor-pointer list-none items-baseline py-[20px] md:py-[26px] [&::-webkit-details-marker]:hidden`}
      >
        <span className="syne col-start-1 row-start-1 min-w-0 text-[clamp(22px,2.3vw,32px)] leading-[1.1] tracking-[-.02em] [overflow-wrap:anywhere]">
          <T t={{ nl: afbreekbaar(dienst.title.nl), en: dienst.title.en }} />
        </span>
        <span className="col-start-1 row-start-2 leading-[1.6] text-gedempt max-md:hidden md:col-start-2 md:row-start-1"><T t={dienst.summary} /></span>
        {metPrijs ? <span className="lbl col-start-1 row-start-3 tabular-nums md:col-start-3 md:row-start-1 md:text-right"><T t={kortePrijs(dienst)} /></span> : null}
        <span aria-hidden="true" className={`col-start-2 row-start-1 text-right text-gedempt ${metPrijs ? "md:col-start-4" : "md:col-start-3"}`}>
          <span className="group-open:hidden">+</span>
          <span className="hidden group-open:inline">−</span>
        </span>
      </summary>
      <div className="pb-[28px] md:pb-[36px]">
        <div className="grid gap-[32px] md:grid-cols-2 lg:grid-cols-3">
          <Lijst kop={{ nl: "Wat erbij hoort", en: "What it includes" }} items={dienst.includes} />
          {dienst.excludes?.length ? <Lijst kop={{ nl: "Wat niet", en: "What it doesn’t" }} items={dienst.excludes} gedempt /> : null}
          {metPrijs ? (
          <div className="min-w-0">
            <h3 className="lbl m-0 mb-[12px] font-normal text-gedempt"><T t={prijs.kop} /></h3>
            <ul className="m-0 list-none p-0">
              {prijs.regels.map((r) => (
                <li key={r.label.nl} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-[16px] border-t border-lijn py-[8px] text-[15px] leading-normal">
                  <span>
                    <T t={r.label} />
                  </span>
                  <span className="lbl tabular-nums"><T t={r.prijs} /></span>
                  {r.noot ? <span className="col-span-2 mt-[4px] text-[13px] text-gedempt"><T t={r.noot} /></span> : null}
                </li>
              ))}
            </ul>
            {prijs.verreken ? <p className="m-0 mt-[12px] text-[13px] leading-[1.6] text-gedempt"><T t={prijs.verreken} /></p> : null}
          </div>
          ) : (
            <div className="min-w-0">
              <h3 className="lbl m-0 mb-[12px] font-normal text-gedempt"><T t={{ nl: "Prijs", en: "Price" }} /></h3>
              <Link href={`/prijzen#${dienst.slug}`} className="border-t border-lijn block py-[8px] text-[15px] leading-normal underline underline-offset-4">
                <T t={{ nl: "Zie de prijspagina", en: "See the prices page" }} />
              </Link>
            </div>
          )}
        </div>
      </div>
    </details>
  )
}
