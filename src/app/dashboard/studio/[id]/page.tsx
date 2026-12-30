import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Deel, Kop } from "@/components/crm/schil/delen"
import { TekstKopieren } from "@/components/crm/schil/slide"
import { Doe, Knop, Verwijder, Vorm } from "@/components/crm/schil/venster"
import { FASEN, VORMEN, leesStudio } from "@/lib/beheer/studio"
import { legeMontage } from "@/lib/beheer/montage"
import { bewaarPost, laatSchrijven, verwijderPost, zetFase, zetVorigeTerug } from "../acties"
import { Monteren } from "./monteren"

export const metadata: Metadata = { title: "Post maken" }
export const dynamic = "force-dynamic"
// Claude schrijft in een server-actie van deze pagina; dat duurt soms langer dan de standaardtijd.
export const maxDuration = 120

export default async function Post({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const p = (await leesStudio()).posts.find((x) => x.id === id)
  if (!p) notFound()
  const plek = FASEN.indexOf(p.fase)
  const eigen = p.hook && !p.hooks.includes(p.hook) ? p.hook : ""
  const geschreven = Boolean(p.caption || p.script)
  const inTeVullen = [p.hook, p.script, p.caption].some((t) => t.includes("[vul in"))
  // Bij een nieuwe post het eerste wat je ziet, daarna ernaast (op de telefoon eronder).
  const schrijf = (
    <Deel titel={geschreven ? "Laat Claude het anders doen" : "Laat Claude schrijven"}>
      <p className="dim">{geschreven ? "Bewaar eerst wat je zelf hebt aangepast. De oude tekst kun je terugzetten." : "Drie openingen, een script, wat je moet filmen en de tekst eronder. In jouw stem, uit je Brein."}</p>
      <Vorm actie={laatSchrijven.bind(null, p.id)} bewaar={geschreven ? "Schrijf nieuw" : "Schrijf mijn post"} bezig="Claude schrijft…" klaar="De tekst staat klaar">
        {geschreven && (
          <fieldset className="openingen">
            <legend>Wat mag er nieuw?</legend>
            <label className="aan"><input type="radio" name="wat" value="opening" defaultChecked />Alleen drie nieuwe openingen</label>
            <label className="aan"><input type="radio" name="wat" value="alles" />De hele tekst</label>
          </fieldset>
        )}
        <label>{geschreven ? "Wat moet er anders?" : "Iets wat erin moet?"}<textarea name="opmerking" rows={3} maxLength={500} /></label>
        {geschreven && <label className="aan"><input type="checkbox" name="onthoud" />Onthoud dit voor elke volgende post</label>}
      </Vorm>
      {p.vorige && <Doe actie={zetVorigeTerug.bind(null, p.id)} klaar="Vorige tekst staat terug" className="link">Zet de vorige tekst terug</Doe>}
    </Deel>
  )
  return (
    <main className="nc">
      <p><Link href="/dashboard/studio" className="link">Terug naar Studio</Link></p>
      <Kop titel={p.hook || (p.idee.length > 70 ? "Nieuw idee" : p.idee)} sub={p.vorm}>
        {p.caption && <TekstKopieren tekst={p.caption}>Kopieer de tekst</TekstKopieren>}
        <Verwijder wat="Post" actie={verwijderPost.bind(null, p.id)} />
      </Kop>
      <ol className="faselijn zes" aria-label="Waar deze post staat">
        {FASEN.map((f, i) => (
          <li key={f}>
            <form action={zetFase.bind(null, p.id, f)}>
              <Knop className={i < plek ? "was" : ""} aria-current={i === plek ? "step" : undefined}>{f}</Knop>
            </form>
          </li>
        ))}
      </ol>
      {inTeVullen && <p role="status" className="fout">Er staat nog [vul in] in je tekst. Daar weet alleen jij het antwoord op.</p>}
      <div className="twee">
        <div>
          {!geschreven && schrijf}
          <Deel titel="De post">
            {/* Nieuwe tekst van Claude: de velden beginnen opnieuw. */}
            <Vorm key={p.hooks.join("|") + (p.vorige?.caption ?? "")} actie={bewaarPost.bind(null, p.id)}>
              <label>Idee<textarea name="idee" rows={2} maxLength={1000} required defaultValue={p.idee} /></label>
              {p.hooks.length > 0 && (
                <fieldset className="openingen">
                  <legend>Kies je opening</legend>
                  {p.hooks.map((h) => <label key={h} className="aan"><input type="radio" name="hook" value={h} defaultChecked={h === p.hook} />{h}</label>)}
                </fieldset>
              )}
              <label>{p.hooks.length > 0 ? "Of je eigen opening" : "Opening, de eerste zin"}<input name="eigen" maxLength={200} defaultValue={eigen} /></label>
              <label>{p.vorm === "Reel" ? "Wat je zegt" : "Tekst op het beeld"}<textarea name="script" rows={8} maxLength={5000} defaultValue={p.script} /></label>
              <label>Wat je in beeld nodig hebt<textarea name="opnames" rows={5} maxLength={3000} defaultValue={p.opnames} /></label>
              <label>Tekst onder de post<textarea name="caption" rows={12} maxLength={2200} defaultValue={p.caption} /></label>
              <div className="velden">
                <label>Online op<input type="date" name="datum" defaultValue={p.datum} /></label>
                <label>Vorm<select key={p.vorm} name="vorm" defaultValue={p.vorm}>{VORMEN.map((v) => <option key={v}>{v}</option>)}</select></label>
              </div>
            </Vorm>
          </Deel>
          <Deel titel="Montage"><Monteren id={p.id} vorm={p.vorm} begin={p.montage ?? legeMontage()} hook={p.hook} script={p.script} /></Deel>
        </div>
        {geschreven && <aside>{schrijf}</aside>}
      </div>
    </main>
  )
}
