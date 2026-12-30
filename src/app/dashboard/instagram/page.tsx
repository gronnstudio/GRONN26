import type { Metadata } from "next"
import Link from "next/link"
import { Deel, Kop, kort } from "@/components/crm/schil/delen"
import { Knop } from "@/components/crm/schil/venster"
import { FILMEN, LESSEN, POSTS, STAND, VOLGERS, keerTekst, linkVan, uitschieters, type IgPost, type Soort } from "@/lib/beheer/instagram-cijfers"
import { vandaagNL } from "@/lib/crm/overzicht"
import { nieuwIdee } from "../studio/acties"

// Wat werkt en wat je deze week filmt. De cijfers zijn een stand uit Metricool, zie
// src/lib/beheer/instagram-cijfers.ts.
export const metadata: Metadata = { title: "Wat werkt" }

const getal = (n: number) => n.toLocaleString("nl-NL")
const gemiddeld = (a: IgPost[]) => (a.length ? Math.round(a.reduce((s, x) => s + x.weergaven, 0) / a.length) : 0)

/** Zet dit als idee in de Studio. */
const Maak = ({ idee, vorm, children }: { idee: string; vorm: Soort; children: React.ReactNode }) => (
  <form action={async (d) => { "use server"; await nieuwIdee(d) }}>
    <input type="hidden" name="idee" value={idee} />
    <input type="hidden" name="vorm" value={vorm} />
    <Knop className="link">{children}</Knop>
  </form>
)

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
      <Kop titel="Wat werkt" sub={`Stand van ${kort(STAND, nu)}, uit Metricool`}>
        <a href="https://app.metricool.com" target="_blank" rel="noopener" className="knop">Metricool</a>
        <Link href="/dashboard/social" className="knop">Je feed</Link>
      </Kop>
      <dl className="cijfers">
        {cijfers.map(([wat, n, bij]) => <div key={wat}><dt>{wat}</dt><dd>{getal(n)}<small>{bij}</small></dd></div>)}
      </dl>
      <div className="twee">
        <div>
        <Deel titel="Je uitschieters">
          <ul className="lijst">
            {uitschieters().slice(0, 5).map(({ post, keer }) => (
              <li key={post.code} className="uitschieter">
                <span className="cijfer">{keerTekst(keer)}</span>
                <div>
                  <a href={linkVan(post)} target="_blank" rel="noopener"><b>{post.hook}</b></a>
                  <p className="dim klein">je gemiddelde {post.soort === "Reel" ? "reel" : "feedpost"}, {getal(post.weergaven)} weergaven{post.weg !== undefined && `, ${post.weg}% veegt meteen weg`}</p>
                  <Maak vorm={post.soort} idee={`Een nieuwe post met dezelfde aanpak als “${post.hook}”, met een ander onderwerp of een ander moment.`}>Maak een vervolg<span className="weg-uit-beeld"> op {post.hook}</span></Maak>
                </div>
              </li>
            ))}
          </ul>
        </Deel>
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
        </div>
        <aside>
          <Deel titel="Deze week filmen">
            <p className="dim klein">{FILMEN.week}</p>
            <ul className="lijst">{FILMEN.items.map((f) => <li key={f.wat} style={{ padding: "11px 0" }}><b>{f.wat}</b><p>{f.hoe}</p><Maak vorm={f.vorm} idee={`${f.wat}. ${f.hoe}`}>Zet in de Studio<span className="weg-uit-beeld">: {f.wat}</span></Maak></li>)}</ul>
            <p className="dim klein" style={{ marginTop: 10 }}>{FILMEN.tijd}</p>
          </Deel>
          <Deel titel="Wat we hiervan leren"><ul className="lijst">{LESSEN.map((l) => <li key={l} style={{ padding: "11px 0" }}>{l}</li>)}</ul></Deel>
        </aside>
      </div>
    </main>
  )
}
