import type { Metadata } from "next"
import Link from "next/link"
import { Omslag } from "@/components/beheer/omslag"
import { Deel, Kop, kort } from "@/components/crm/schil/delen"
import { Vorm } from "@/components/crm/schil/venster"
import { POSTTIJDEN } from "@/lib/beheer/social"
import { FASEN, FASE_KLEUR, VORMEN, breinVan, faseNaam, gevuld, leesStudio, volgendeStap, vrijeDagen, type StudioPost } from "@/lib/beheer/studio"
import { plusDagen, vandaagNL } from "@/lib/crm/overzicht"
import { nieuwIdee, vulWeek } from "./acties"

export const metadata: Metadata = { title: "Studio" }
export const dynamic = "force-dynamic"
// Een hele week bedenken doet Claude in een server-actie van deze pagina.
export const maxDuration = 180

const kleur = (p: Pick<StudioPost, "fase">) => ({ "--kleur": FASE_KLEUR[p.fase] }) as React.CSSProperties
const Stap = ({ p }: { p: StudioPost }) => <span className="stip" style={kleur(p)}>{faseNaam(p.vorm, p.fase)}</span>

export default async function Studio() {
  const s = await leesStudio()
  const nu = vandaagNL()
  const stap = volgendeStap(s.posts, nu)
  const vrij = vrijeDagen(s.posts, nu).length
  const week = Array.from({ length: 7 }, (_, i) => plusDagen(nu, i)).map((datum) => {
    const dag = new Date(`${datum}T12:00Z`).toLocaleDateString("nl-NL", { weekday: "short", timeZone: "UTC" })
    return { datum, dag, posts: s.posts.filter((p) => p.datum === datum), tijd: POSTTIJDEN.find((t) => t.dag.toLowerCase() === dag) }
  })
  const bezig = s.posts.filter((p) => p.fase !== "Geplaatst" && p.fase !== "Ingepland").length
  const ingepland = s.posts.filter((p) => p.fase === "Ingepland").length
  return (
    <main className="nc studio">
      <Kop titel="Studio" sub={s.posts.length ? `${bezig} in de maak, ${ingepland} ingepland` : "Van idee tot geplaatste post"}>
        <Link href="/dashboard/studio/brein" className="knop">Brein, {gevuld(breinVan(s))}% gevuld</Link>
      </Kop>
      <div className="twee">
        <section className="beurt" aria-label="Je volgende stap">
          {stap.post && <Omslag p={stap.post} />}
          <div>
            {stap.post ? <Stap p={stap.post} /> : <span className="dim">Je volgende stap</span>}
            <h2>{stap.wat}</h2>
            {stap.post && <p><b>{stap.post.hook || stap.post.idee}</b></p>}
            <p className="dim">{stap.waarom}</p>
            <Link href={stap.post ? `/dashboard/studio/${stap.post.id}` : "/dashboard/instagram"} className="knop vol">{stap.post ? "Open deze post" : "Bekijk wat werkt"}</Link>
          </div>
        </section>
        <Deel titel="Nieuw idee">
          <Vorm actie={nieuwIdee} bewaar="Zet erin" bezig="Even geduld" klaar="Idee bewaard">
            <label><span className="weg-uit-beeld">Je idee</span><textarea name="idee" rows={3} maxLength={1000} required placeholder="Vandaag vond ik worteldoek van twintig jaar oud onder een border" /></label>
            <fieldset className="segment">
              <legend className="weg-uit-beeld">Wat wordt het?</legend>
              {VORMEN.map((v, i) => <label key={v}><input type="radio" name="vorm" value={v} defaultChecked={i === 0} />{v}</label>)}
            </fieldset>
          </Vorm>
        </Deel>
      </div>
      <div className="stapel">
        <Deel titel="Je week">
          <ol className="week">
            {week.map(({ datum, dag, posts, tijd }) => (
              <li key={datum} data-nu={datum === nu || undefined}>
                <h3>{datum === nu ? "Vandaag" : dag} <span className="dim">{Number(datum.slice(8))}</span></h3>
                {posts.map((p) => (
                  <Link key={p.id} href={`/dashboard/studio/${p.id}`} aria-label={`${p.hook || p.idee}, ${faseNaam(p.vorm, p.fase).toLowerCase()}`} className="weekpost">
                    <Omslag p={p} />
                    <span><b>{p.hook || p.idee}</b><Stap p={p} /></span>
                  </Link>
                ))}
                {!posts.length && <p className="vrij">{tijd ? <>{tijd.tijd}<span>{tijd.waarom}</span></> : <span>Vrij</span>}</p>}
              </li>
            ))}
          </ol>
          {vrij > 0 && (
            <div className="vulweek">
              <Vorm actie={vulWeek} bewaar={`Bedenk ${vrij === 1 ? "één post" : `${vrij} posts`} voor me`} bezig="Claude bedenkt je week, dat duurt ongeveer een minuut…" klaar="Je week staat klaar">
                <label>Speelt er iets deze week? Mag leeg<input name="speelt" maxLength={1000} placeholder="Donderdag leg ik een terras in Geulle" /></label>
              </Vorm>
            </div>
          )}
        </Deel>
      </div>
      {s.posts.length > 0 && (
        <div className="bord zes kleurig" role="group" aria-label="Alle posts per stap" tabIndex={0}>
          {FASEN.map((f) => {
            const rij = s.posts.filter((p) => p.fase === f).sort((a, b) => (f === "Geplaatst" ? b.datum.localeCompare(a.datum) : (a.datum || "9").localeCompare(b.datum || "9")))
            return (
              <section key={f} style={kleur({ fase: f })}>
                <h2>{f} <span className="dim">{rij.length}</span></h2>
                {rij.slice(0, 12).map((p) => (
                  <Link key={p.id} href={`/dashboard/studio/${p.id}`} className="kaart metbeeld">
                    <Omslag p={p} />
                    <span>
                      <b>{p.hook || p.idee}</b>
                      <span className="dim">{p.vorm}{p.datum && `, ${kort(p.datum, nu).replace(/ \d{4}$/, "")}`}</span>
                    </span>
                  </Link>
                ))}
              </section>
            )
          })}
        </div>
      )}
    </main>
  )
}
