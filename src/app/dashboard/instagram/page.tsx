import type { Metadata } from "next"
import Link from "next/link"
import { Kop } from "@/components/crm/kop"
import { FILMEN, LESSEN, POSTS, STAND, VOLGERS, linkVan, type IgPost } from "@/lib/beheer/instagram-cijfers"
import { Icoon } from "@/components/crm/iconen"

// De Instagram-weekbrief: wat werkt en wat je deze week filmt (eigenaar,
// 13 dec 2026). De cijfers zijn een stand uit Metricool, zie
// src/lib/beheer/instagram-cijfers.ts. Plannen en posten blijft in Metricool
// en op /dashboard/social.
export const metadata: Metadata = { title: "Instagram" }

const lbl = "crm-label"
const nl = (n: number) => n.toLocaleString("nl-NL")
const dag = (s: string) => new Date(`${s}T12:00:00`).toLocaleDateString("nl-NL", { day: "numeric", month: "short", timeZone: "Europe/Amsterdam" })
const gem = (a: IgPost[]) => (a.length ? Math.round(a.reduce((s, x) => s + x.weergaven, 0) / a.length) : 0)

export default function Instagram() {
  const reels = POSTS.filter((x) => x.soort === "Reel")
  const feed = POSTS.filter((x) => x.soort !== "Reel")
  const volgers = VOLGERS.at(-1)!
  const begin = VOLGERS[0]
  const bewaard = POSTS.reduce((s, x) => s + x.bewaard + x.gedeeld, 0)
  const max = Math.max(...POSTS.map((x) => x.weergaven))
  const lijst = [...POSTS].sort((a, b) => b.datum.localeCompare(a.datum))
  const top = [...POSTS].sort((a, b) => b.weergaven - a.weergaven).slice(0, 5)

  const kaarten = [
    { label: "Volgers", waarde: nl(volgers.aantal), sub: `was ${begin.aantal} op ${dag(begin.datum)}` },
    { label: "Gemiddeld per reel", waarde: nl(gem(reels)), sub: `${reels.length} reels` },
    { label: "Gemiddeld per feedpost", waarde: nl(gem(feed)), sub: `${feed.length} foto’s en carrousels` },
    { label: "Gedeeld of bewaard", waarde: nl(bewaard), sub: "alles samen" },
  ]

  return (
    <>
      <Kop
        pad={[{ naam: "Bedrijf" }, { naam: "Instagram" }]}
        titel="Instagram"
        sub={<>Wat werkt en wat je deze week filmt. Weergaven sinds 1 oktober, stand {dag(STAND)} uit Metricool.</>}
      >
        <a href="https://app.metricool.com" target="_blank" rel="noopener" className="crm-knop-stil crm-knop-klein">Metricool <Icoon naam="extern" className="inline size-[13px]" /></a>
        <Link href="/dashboard/social" className="crm-knop-stil crm-knop-klein">Social</Link>
      </Kop>
      <main className="mx-auto grid max-w-[1200px] gap-8 px-4 py-6 sm:px-8">
        <p className="m-0 max-w-[62ch] text-[18px] leading-[1.45]">
          Een reel haalt gemiddeld <b className="tabular-nums">{nl(gem(reels))}</b> weergaven, een feedpost{" "}
          <b className="tabular-nums">{nl(gem(feed))}</b>. Nieuwe mensen vinden je via reels.
        </p>

        <ul className="m-0 grid list-none grid-cols-2 gap-3 p-0 @min-[900px]:grid-cols-4">
          {kaarten.map((k) => (
            <li key={k.label} className="crm-paneel p-4">
              <span className={`${lbl} text-gedempt`}>{k.label}</span>
              <b className="font-semibold mt-1 block text-[32px] leading-[1.1] tabular-nums">{k.waarde}</b>
              <span className="mt-1 block text-[12px] text-gedempt">{k.sub}</span>
            </li>
          ))}
        </ul>

        <div className="grid gap-6 @min-[1000px]:grid-cols-2">
          <section className="crm-paneel p-5">
            <h2 className="m-0 text-[15px] font-semibold">Wat werkt</h2>
            <ol className="m-0 mt-3 grid gap-2.5 pl-5 text-[14px] leading-[1.55]">
              {LESSEN.map((l) => <li key={l}>{l}</li>)}
            </ol>
          </section>
          <section className="crm-paneel p-5">
            <h2 className="m-0 text-[15px] font-semibold">Deze week filmen</h2>
            <p className="m-0 mt-1 text-[12px] text-gedempt">{FILMEN.week}</p>
            <ul className="m-0 mt-3 grid list-none gap-2.5 p-0 text-[14px] leading-[1.55]">
              {FILMEN.items.map((f) => (
                <li key={f.wat}><b>{f.wat}:</b> {f.hoe}</li>
              ))}
            </ul>
            <p className="m-0 mt-3 text-[12px] text-gedempt">{FILMEN.tijd}</p>
          </section>
        </div>

        <section className="crm-paneel p-5">
          <h2 className="m-0 text-[15px] font-semibold">Top 5 op weergaven</h2>
          <ol className="m-0 mt-3 grid list-none gap-2 p-0">
            {top.map((x) => (
              <li key={x.code} className="grid grid-cols-[minmax(0,1fr)_4.5em] items-baseline gap-x-4 border-b border-lijn pb-2 text-[14px] last:border-0 @min-[700px]:grid-cols-[minmax(0,1fr)_13em_4.5em]">
                <a href={linkVan(x)} target="_blank" rel="noopener" className="min-w-0 truncate hover:underline">
                  {x.hook}
                </a>
                <span className="order-3 col-span-2 text-[12px] text-gedempt @min-[700px]:order-none @min-[700px]:col-span-1">{x.soort}, {dag(x.datum)}, {x.likes} likes</span>
                <b className="w-[4.5em] shrink-0 text-right tabular-nums">{nl(x.weergaven)}</b>
              </li>
            ))}
          </ol>
        </section>

        <section className="crm-paneel p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="m-0 text-[15px] font-semibold">Weergaven per post, nieuwste bovenaan</h2>
            <p className="m-0 flex gap-4 text-[12px] text-gedempt">
              <span><i className="mr-1.5 inline-block size-[10px] rounded-[2px] bg-accent align-[-1px]" />Reel</span>
              <span><i className="mr-1.5 inline-block size-[10px] rounded-[2px] bg-inkt/30 align-[-1px]" />Foto of carrousel</span>
            </p>
          </div>
          <ul className="m-0 mt-4 grid list-none gap-2 p-0">
            {lijst.map((x) => (
              <li key={x.code} className="grid grid-cols-[4.5em_minmax(0,1fr)_4em] items-center gap-3 text-[13px]">
                <span className="leading-[1.25] text-gedempt">{dag(x.datum)}<span className="block text-[11px]">{x.soort}</span></span>
                <span className="min-w-0">
                  <a href={linkVan(x)} target="_blank" rel="noopener" className="block truncate hover:underline">{x.hook}</a>
                  <span
                    className={`mt-1 block h-[8px] rounded-[4px] ${x.soort === "Reel" ? "bg-accent" : "bg-inkt/30"}`}
                    style={{ width: `${Math.max(1, (100 * x.weergaven) / max)}%` }}
                  />
                </span>
                <span className="text-right tabular-nums">{nl(x.weergaven)}</span>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </>
  )
}
