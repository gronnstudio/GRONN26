import type { Metadata } from "next"
import Link from "next/link"
import { Omslag } from "@/components/beheer/omslag"
import { Studiobord } from "@/components/beheer/studiobord"
import { Deel, Kop, kort } from "@/components/crm/schil/delen"
import { Vorm } from "@/components/crm/schil/venster"
import { POSTTIJDEN } from "@/lib/beheer/social"
import { ARCHIEF_NA, dagenGeel, inArchief } from "@/lib/beheer/fasen"
import { FASE_KLEUR, VORMEN, actief, breinVan, faseNaam, gevuld, leesStudio, volgendeStap, vrijeDagen, type StudioPost } from "@/lib/beheer/studio"
import { plusDagen, vandaagNL } from "@/lib/crm/overzicht"
import { meerIdeeen, nieuwIdee, vulWeek } from "./acties"

export const metadata: Metadata = { title: "Studio" }
export const dynamic = "force-dynamic"
// Een hele week bedenken doet Claude in een server-actie van deze pagina.
export const maxDuration = 180

export default async function Studio() {
  const s = await leesStudio()
  const nu = vandaagNL()
  const posts = actief(s.posts, nu)
  const stap = volgendeStap(posts, nu)
  const vrij = vrijeDagen(posts, nu).length
  const week = Array.from({ length: 7 }, (_, i) => plusDagen(nu, i)).map((datum) => {
    const dag = new Date(`${datum}T12:00Z`).toLocaleDateString("nl-NL", { weekday: "short", timeZone: "UTC" })
    return { datum, dag: datum === nu ? "Vandaag" : dag, tijd: POSTTIJDEN.find((t) => t.dag.toLowerCase() === dag) }
  })
  // De laatste drie dagen zie je aankomen dat een idee naar het archief gaat.
  const telling = (p: StudioPost) => {
    const dagen = ARCHIEF_NA - dagenGeel(p, nu)
    if (inArchief(p, nu)) return p.archief ? "" : `${dagenGeel(p, nu)} dagen stil`
    return p.fase === "Idee" && !p.datum && dagen <= 3 ? `nog ${dagen} ${dagen === 1 ? "dag" : "dagen"}` : ""
  }
  const kaarten = s.posts.map((p) => ({
    id: p.id,
    titel: p.hook || p.idee,
    fase: p.fase,
    stap: faseNaam(p.vorm, p.fase),
    datum: p.datum,
    bij: [p.vorm, p.datum && kort(p.datum, nu).replace(/ \d{4}$/, ""), telling(p)].filter(Boolean).join(", "),
    archief: inArchief(p, nu),
    beeld: <Omslag p={p} />,
  }))
  const bezig = posts.filter((p) => p.fase !== "Geplaatst" && p.fase !== "Ingepland").length
  const ingepland = posts.filter((p) => p.fase === "Ingepland").length
  return (
    <main className="nc studio">
      <Kop titel="Studio" sub={s.posts.length ? `${bezig} in de maak, ${ingepland} ingepland` : "Van idee tot geplaatste post"}>
        <Link href="/dashboard/studio/brein" className="knop">Brein, {gevuld(breinVan(s))}% gevuld</Link>
      </Kop>
      <div className="twee">
        <section className="beurt" aria-label="Je volgende stap">
          {stap.post && <Omslag p={stap.post} />}
          <div>
            {stap.post ? <span className="stip" style={{ "--kleur": FASE_KLEUR[stap.post.fase] } as React.CSSProperties}>{faseNaam(stap.post.vorm, stap.post.fase)}</span> : <span className="dim">Je volgende stap</span>}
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
          <div className="meerideeen">
            <p className="dim">Claude houdt zelf ideeën voor je klaar. Wat {ARCHIEF_NA} dagen blijft liggen, gaat naar het archief.</p>
            <Vorm actie={meerIdeeen} bewaar="Geef me vijf nieuwe ideeën" bezig="Claude denkt na…" klaar="Vijf nieuwe ideeën staan klaar">{null}</Vorm>
          </div>
        </Deel>
      </div>
      <Studiobord week={week} kaarten={kaarten}>
        {vrij > 0 && (
          <div className="vulweek">
            <Vorm actie={vulWeek} bewaar={`Bedenk ${vrij === 1 ? "één post" : `${vrij} posts`} voor me`} bezig="Claude bedenkt je week, dat duurt ongeveer een minuut…" klaar="Je week staat klaar">
              <label>Speelt er iets deze week? Mag leeg<input name="speelt" maxLength={1000} placeholder="Donderdag leg ik een terras in Geulle" /></label>
            </Vorm>
          </div>
        )}
      </Studiobord>
    </main>
  )
}
