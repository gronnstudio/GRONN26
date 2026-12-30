import type { Metadata } from "next"
import Link from "next/link"
import { Agenda, Deel, Kop, kort } from "@/components/crm/schil/delen"
import { Vorm } from "@/components/crm/schil/venster"
import { POSTTIJDEN } from "@/lib/beheer/social"
import { FASEN, VORMEN, breinVan, gevuld, leesStudio, volgendeStap } from "@/lib/beheer/studio"
import { vandaagNL } from "@/lib/crm/overzicht"
import { nieuwIdee } from "./acties"

export const metadata: Metadata = { title: "Studio" }
export const dynamic = "force-dynamic"

export default async function Studio() {
  const s = await leesStudio()
  const nu = vandaagNL()
  const stap = volgendeStap(s.posts, nu)
  const gepland = s.posts.filter((p) => p.datum >= nu && p.fase !== "Geplaatst").sort((a, b) => a.datum.localeCompare(b.datum))
  return (
    <main className="nc">
      <Kop titel="Studio" sub="Van idee tot geplaatste post">
        <Link href="/dashboard/studio/brein" className="knop">Brein, {gevuld(breinVan(s))}% gevuld</Link>
      </Kop>
      <div className="twee">
        <div>
          <Deel titel="Wat is je idee vandaag?">
            <Vorm actie={nieuwIdee} bewaar="Zet erin" bezig="Even geduld" klaar="Idee bewaard">
              <label><span className="weg-uit-beeld">Je idee</span><textarea name="idee" rows={3} maxLength={1000} required placeholder="Bijvoorbeeld: vandaag vond ik worteldoek van twintig jaar oud onder een border" /></label>
              <fieldset className="vormkeuze">
                <legend className="weg-uit-beeld">Wat wordt het?</legend>
                {VORMEN.map((v, i) => <label key={v} className="aan"><input type="radio" name="vorm" value={v} defaultChecked={i === 0} />{v}</label>)}
              </fieldset>
            </Vorm>
          </Deel>
          <Deel titel="Je volgende stap">
            <p className="stapwat"><b>{stap.wat}</b>{stap.post && <><br />{stap.post.hook || stap.post.idee}</>}</p>
            <p className="dim">{stap.waarom}</p>
            <p>{stap.post ? <Link href={`/dashboard/studio/${stap.post.id}`} className="link">Open deze post</Link> : <Link href="/dashboard/instagram" className="link">Bekijk wat werkt</Link>}</p>
          </Deel>
        </div>
        <aside>
          <Deel titel="Ingepland">
            <Agenda nu={nu} leeg="Nog geen dag gekozen." regels={gepland.map((p) => ({ id: p.id, datum: p.datum, wat: p.hook || p.idee, href: `/dashboard/studio/${p.id}` }))} />
          </Deel>
          <Deel titel="Wanneer je post">
            <dl>{POSTTIJDEN.map((t) => <div key={t.dag}><dt>{t.dag}<br /><span className="klein">{t.waarom}</span></dt><dd>{t.tijd}</dd></div>)}</dl>
          </Deel>
        </aside>
      </div>
      {s.posts.length > 0 && (
        <div className="bord zes" role="group" aria-label="Alle posts per stap" tabIndex={0}>
          {FASEN.map((f) => {
            const rij = s.posts.filter((p) => p.fase === f).sort((a, b) => (f === "Geplaatst" ? b.datum.localeCompare(a.datum) : (a.datum || "9").localeCompare(b.datum || "9")))
            return (
              <section key={f}>
                <h2>{f} <span className="dim">{rij.length}</span></h2>
                {rij.slice(0, 12).map((p) => (
                  <Link key={p.id} href={`/dashboard/studio/${p.id}`} className="kaart">
                    <b>{p.hook || p.idee}</b>
                    <span className="dim">{p.vorm}{p.datum && `, ${kort(p.datum, nu)}`}</span>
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
