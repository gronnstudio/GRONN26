import type { Metadata } from "next"
import Link from "next/link"
import { Deel, Kop, kort } from "@/components/crm/schil/delen"
import { BeeldBewaren, TekstKopieren } from "@/components/crm/schil/slide"
import { Doe } from "@/components/crm/schil/venster"
import { POSTS, POSTTIJDEN, TEGELS, VASTGEZET, tegelVan, type Post } from "@/lib/beheer/social"
import { leesStand, opslagAan } from "@/lib/beheer/stand"
import { vandaagNL } from "@/lib/crm/overzicht"
import { zetGepost } from "../acties"

// Je Instagram-feed zoals hij wordt, met per post de beelden en de tekst. Geen koppeling met
// Instagram zelf: Nick plaatst elke post zelf.
export const metadata: Metadata = { title: "Social" }
export const dynamic = "force-dynamic"

const beeld = (p: Post, i = 1) => `/social/${p.map}/${i}.jpg`
// De nummers en de middenpunt in de gegevens zijn van de oude lijst; hier staat alleen de naam.
const naam = (p: Post) => p.titel.replace(/^\d+ · /, "")

export default async function Social({ searchParams }: { searchParams: Promise<{ post?: string }> }) {
  const [{ post }, stand] = await Promise.all([searchParams, leesStand()])
  const nu = vandaagNL()
  const vast = VASTGEZET.map((p, i) => ({ p, id: `vast-${i + 1}`, soort: "Vastgezet bovenaan je profiel" }))
  const posts = POSTS.map((p, i) => ({ p, id: `post-${i + 1}`, soort: `${TEGELS[tegelVan(i + 1)].naam}, ${TEGELS[tegelVan(i + 1)].vorm.replace(" · ", ", ").toLowerCase()}` }))
  const gepostOp = (p: Post) => (p.map && stand.gepost[p.map]) || p.gepost
  const volgende = posts.find((x) => !gepostOp(x.p)) ?? posts[0]
  const open = [...vast, ...posts].find((x) => x.id === post) ?? volgende
  const { p } = open
  const datum = gepostOp(p)

  return (
    <main className="nc">
      <Kop titel="Social" sub={volgende && !gepostOp(volgende.p) ? `Hierna aan de beurt: ${naam(volgende.p)}` : "Alles wat klaarstond is gepost"}>
        <Link href="/dashboard/instagram" className="knop">Hoe het loopt</Link>
      </Kop>
      <div className="twee dicht">
        <div id="post" style={{ scrollMarginTop: 20 }}>
          <Deel
            titel={naam(p)}
            rechts={p.map && opslagAan() && <Doe actie={zetGepost.bind(null, p.map, !datum)} klaar="Bijgewerkt" className={datum ? "link" : "knop vol"}>{datum ? "Toch niet gepost" : "Gepost"}</Doe>}
          >
            <p className="dim">{open.soort}{datum && `. Gepost: ${/^\d{4}-/.test(datum) ? kort(datum, nu) : datum}`}</p>
            {p.map ? (
              <ul className="slides">
                {Array.from({ length: p.slides ?? 1 }, (_, i) => (
                  <li key={i}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <a href={beeld(p, i + 1)} target="_blank" rel="noopener"><img src={beeld(p, i + 1)} alt={p.reel ? "Omslag van de reel" : `Beeld ${i + 1}`} /></a>
                    <BeeldBewaren src={beeld(p, i + 1)} naam={`${p.map}-${i + 1}.jpg`}>Bewaren<span className="weg-uit-beeld"> van beeld {i + 1}</span></BeeldBewaren>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="leeg">Nog niet klaar. {p.nodig}</p>
            )}
            {p.reel && <a href={`/social/${p.map}/reel.mp4`} target="_blank" rel="noopener" className="link">Open de reel</a>}
          </Deel>
          {p.caption && <Deel titel="Tekst" rechts={<TekstKopieren tekst={p.caption}>Kopieer de tekst</TekstKopieren>}><p className="caption">{p.caption}</p></Deel>}
          {p.muziek && <Deel titel="Muziek"><p className="dim">Zoek in Instagram op {p.muziek}.</p></Deel>}
        </div>
        <aside>
          <Deel titel="Je feed">
            <p className="dim klein">Nieuwste bovenaan. Kies een vak om de post te openen.</p>
            <div className="feed">
              {[...vast, ...[...posts].reverse()].map((x) => (
                <Link key={x.id} href={`/dashboard/social?post=${x.id}#post`} aria-current={x.id === open.id ? "true" : undefined} aria-label={naam(x.p)}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {x.p.map ? <img src={beeld(x.p)} alt="" loading="lazy" /> : <span>{naam(x.p)}</span>}
                </Link>
              ))}
            </div>
          </Deel>
          <Deel titel="Wanneer je post">
            <dl>{POSTTIJDEN.map((t) => <div key={t.dag}><dt>{t.dag}<br /><span className="klein">{t.waarom}</span></dt><dd>{t.tijd}</dd></div>)}</dl>
          </Deel>
        </aside>
      </div>
    </main>
  )
}
