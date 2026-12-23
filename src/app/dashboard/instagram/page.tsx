import type { Metadata } from "next"
import Link from "next/link"
import { Deel, Kop, kort } from "@/components/crm/schil/delen"
import { FILMEN, LESSEN, POSTS, STAND, VOLGERS, linkVan, type IgPost } from "@/lib/beheer/instagram-cijfers"
import { vandaagNL } from "@/lib/crm/overzicht"

// Wat werkt en wat je deze week filmt. De cijfers zijn een stand uit Metricool, zie
// src/lib/beheer/instagram-cijfers.ts.
export const metadata: Metadata = { title: "Instagram" }

const getal = (n: number) => n.toLocaleString("nl-NL")
const gemiddeld = (a: IgPost[]) => (a.length ? Math.round(a.reduce((s, x) => s + x.weergaven, 0) / a.length) : 0)

export default function Instagram() {
  const nu = vandaagNL()
  const reels = POSTS.filter((x) => x.soort === "Reel")
  const feed = POSTS.filter((x) => x.soort !== "Reel")
  const volgers = VOLGERS.at(-1)!
  const max = Math.max(...POSTS.map((x) => x.weergaven))
  const cijfers = [
    ["Volgers", volgers.aantal, `Eerst ${getal(VOLGERS[0].aantal)}`],
    ["Weergaven per reel", gemiddeld(reels), `Gemiddeld over ${reels.length} reels`],
    ["Weergaven per feedpost", gemiddeld(feed), `Gemiddeld over ${feed.length} posts`],
    ["Bewaard of gedeeld", POSTS.reduce((s, x) => s + x.bewaard + x.gedeeld, 0), "Alles samen"],
  ] as const
  return (
    <main className="nc">
      <Kop titel="Instagram" sub={`Stand van ${kort(STAND, nu)}, uit Metricool`}>
        <a href="https://app.metricool.com" target="_blank" rel="noopener" className="knop">Metricool</a>
        <Link href="/dashboard/social" className="knop">Posts klaarzetten</Link>
      </Kop>
      <dl className="cijfers">
        {cijfers.map(([wat, n, bij]) => <div key={wat}><dt>{wat}</dt><dd>{getal(n)}<small>{bij}</small></dd></div>)}
      </dl>
      <div className="twee">
        <Deel titel="Weergaven per post" rechts={<span className="dim klein">Zwart is een reel, grijs een foto of carrousel</span>}>
          <ul className="lijst">
            {[...POSTS].sort((a, b) => b.datum.localeCompare(a.datum)).map((x) => (
              <li key={x.code}>
                <a href={linkVan(x)} target="_blank" rel="noopener" className="linkregel">
                  <span className="kort" style={{ minHeight: 0, padding: 0 }}><b>{x.hook}</b><span>{getal(x.weergaven)}</span></span>
                  <span className="staaf" data-reel={x.soort === "Reel" || undefined} style={{ width: `${Math.max(1, (100 * x.weergaven) / max)}%` }} />
                  <span className="dim klein">{x.soort}, {kort(x.datum, nu)}, {x.likes} likes</span>
                </a>
              </li>
            ))}
          </ul>
        </Deel>
        <aside>
          <Deel titel="Deze week filmen">
            <p className="dim klein">{FILMEN.week}</p>
            <ul className="lijst">{FILMEN.items.map((f) => <li key={f.wat} style={{ padding: "11px 0" }}><b>{f.wat}</b><p>{f.hoe}</p></li>)}</ul>
            <p className="dim klein" style={{ marginTop: 10 }}>{FILMEN.tijd}</p>
          </Deel>
          <Deel titel="Wat werkt"><ul className="lijst">{LESSEN.map((l) => <li key={l} style={{ padding: "11px 0" }}>{l}</li>)}</ul></Deel>
        </aside>
      </div>
    </main>
  )
}
