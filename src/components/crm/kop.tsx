import Link from "next/link"
import { KLANT_FASEN, type KlantFase } from "@/lib/crm/klant"
import { TabInBeeld } from "./tab-in-beeld"
import { TerugVooruit } from "./terug-vooruit"

// De kop van elke pagina in het systeem: kruimelpad, titel, één zin uitleg
// en rechts de acties van die pagina. Daaronder eventueel tabbladen.
/** Van aanvraag tot opgeleverd; Verloren is geen stap. */
export const STAPPEN: KlantFase[] = KLANT_FASEN.filter((f) => f !== "Verloren")

export type Stap = { naam: string; href?: string }

export function Kop({ pad = [], titel, sub, children }: { pad?: Stap[]; titel: React.ReactNode; sub?: React.ReactNode; children?: React.ReactNode }) {
  // Een pad zonder link ("Bedrijf / Uren") herhaalt alleen het menu: dan staat er niets.
  const kruimels = pad[0]?.href ? pad : []
  return (
    <header className="px-4 pt-6 sm:px-8 print:hidden">
      {kruimels.length > 0 && (
        <div className="mb-3 flex items-center justify-between gap-4">
          <nav aria-label="Kruimelpad" className="min-w-0 text-[13px] text-gedempt">
            {/* Op één regel; een lange klantnaam wordt afgekort (met de hele naam als tooltip). */}
            <ol className="m-0 flex min-w-0 list-none gap-1.5 p-0 whitespace-nowrap">
              {kruimels.map((p, i) => (
                <li key={i} className={`flex gap-1.5 ${i === 0 ? "shrink-0" : "min-w-0"}`}>
                  {i > 0 && <span aria-hidden>/</span>}
                  {p.href ? <Link href={p.href} title={p.naam} className="truncate hover:text-inkt">{p.naam}</Link> : <span aria-current="page" title={p.naam} className="truncate">{p.naam}</span>}
                </li>
              ))}
            </ol>
          </nav>
          <TerugVooruit />
        </div>
      )}
      <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-3">
        <div className="min-w-0 flex-1 basis-[260px]">
          <h1 className="m-0 text-[24px] leading-[1.2] font-semibold tracking-[-0.02em] [overflow-wrap:anywhere] sm:text-[26px]">{titel}</h1>
          {sub && <div className="m-0 mt-1 max-w-[72ch] text-[14px] text-gedempt">{sub}</div>}
        </div>
        {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
      </div>
    </header>
  )
}

/** Tabbladen als gewone links met ?tab=, zodat je een tab kunt delen of bewaren. */
export function Tabs({ tabs, actief, href, label }: { tabs: { id: string; naam: string; aantal?: number }[]; actief: string; href: (id: string) => string; label: string }) {
  return (
    <nav aria-label={label} className="mt-4 flex gap-7 overflow-x-auto border-b border-lijn px-4 sm:px-8 print:hidden">
      <TabInBeeld actief={actief} />
      {tabs.map((t) => (
        <Link
          key={t.id}
          href={href(t.id)}
          aria-current={t.id === actief ? "page" : undefined}
          data-tab={t.id === actief || undefined}
          className={`-mb-px shrink-0 border-b-2 py-2.5 text-[14px] font-semibold whitespace-nowrap ${t.id === actief ? "border-inkt text-inkt" : "border-transparent text-gedempt hover:text-inkt"}`}
        >
          {t.naam}
          {t.aantal ? <span className="crm-cijfer ml-1.5 text-[12px] text-gedempt">{t.aantal}</span> : null}
        </Link>
      ))}
    </nav>
  )
}

/** Een getal met wat het is; met href is het een link naar de lijst erachter. */
export function Cijfer({ waarde, label, href, let: aandacht, uitleg }: { waarde: string; label: string; href?: string; let?: boolean; uitleg?: string }) {
  const binnen = (
    <>
      <span className={`crm-cijfer block text-[21px] leading-[1.25] font-semibold whitespace-nowrap ${aandacht ? "text-let" : ""}`}>{waarde}</span>
      <span className="block text-[13px] font-semibold">{label}</span>
      {uitleg && <span className="block text-[13px] text-gedempt">{uitleg}</span>}
    </>
  )
  const stijl = "block border-t-[5px] border-inkt pt-2.5 pr-3"
  return href ? <Link href={href} className={`${stijl} hover:border-accent`}>{binnen}</Link> : <div className={stijl}>{binnen}</div>
}

/** Een rij cijfers naast elkaar, elk onder een eigen streep. */
export function Cijfers({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-2 gap-x-1 gap-y-5 sm:grid-cols-[repeat(auto-fit,minmax(150px,1fr))]">{children}</div>
}

export function Leeg({ children }: { children: React.ReactNode }) {
  return <p className="m-0 rounded-[12px] border border-dashed border-lijn-sterk px-6 py-8 text-center text-[14px] text-gedempt">{children}</p>
}

/** Een blok op een pagina met een kop en rechts een link of actie. */
export function Blok({ titel, rechts, children, className = "" }: { titel: string; rechts?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section aria-label={titel} className={`min-w-0 ${className}`}>
      <div className="mb-3 flex items-baseline justify-between gap-4">
        <h2 className="m-0 text-[16px] font-semibold">{titel}</h2>
        {rechts && <div className="text-[13px]">{rechts}</div>}
      </div>
      {children}
    </section>
  )
}

/** Waar een klant staat, als zeven streepjes met de naam eronder. Een verloren klus heeft geen lijn. */
export function FaseLijn({ fase }: { fase: KlantFase }) {
  const i = STAPPEN.indexOf(fase)
  return (
    <span className="block">
      {i >= 0 && (
        <span aria-hidden className="crm-faselijn">
          {STAPPEN.map((f, j) => <i key={f} className={j < i ? "geweest" : j === i ? "nu" : ""} />)}
        </span>
      )}
      <span className="block text-[13px] text-gedempt">{fase}</span>
    </span>
  )
}
