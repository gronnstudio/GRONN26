import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Deel, Kop, hoofd } from "@/components/crm/schil/delen"
import { TekstKopieren } from "@/components/crm/schil/slide"
import { Doe, Knop, Verwijder, Vorm } from "@/components/crm/schil/venster"
import { FASEN, VORMEN, controle, leesStudio, vragenVan } from "@/lib/beheer/studio"
import { legeMontage } from "@/lib/beheer/montage"
import { beantwoord, bewaarPost, laatElders, laatSchrijven, verwijderPost, zetFase, zetVorigeTerug } from "../acties"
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
  const vragen = vragenVan(p)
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
      <div className="twee">
        <div>
          {!geschreven && schrijf}
          {vragen.length > 0 && (
            <Deel titel="Dit weet alleen jij">
              <p className="dim">Je antwoord komt vanzelf op de goede plek in je tekst.</p>
              <Vorm key={vragen.join("|")} actie={beantwoord.bind(null, p.id)} bewaar="Zet in mijn tekst" klaar="Je tekst is bijgewerkt">
                {vragen.map((v) => <label key={v}>{hoofd(v)}<input name={v} maxLength={200} /></label>)}
              </Vorm>
            </Deel>
          )}
          <Deel titel="De post">
            {/* Nieuwe tekst van Claude: de velden beginnen opnieuw. */}
            <Vorm key={p.hooks.join("|") + (p.vorige?.caption ?? "") + vragen.join("|")} actie={bewaarPost.bind(null, p.id)}>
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
        {geschreven && (
          <aside>
            <Deel titel="Klaar om te plaatsen?">
              <ul className="nakijken">{controle(p).map((c) => <li key={c.wat} data-goed={c.goed || undefined}><span className="weg-uit-beeld">{c.goed ? "Klaar: " : "Nog te doen: "}</span>{c.wat}</li>)}</ul>
            </Deel>
            {schrijf}
            <Deel titel="Ook voor LinkedIn en je story">
              {p.elders ? (
                <>
                  <h3>LinkedIn</h3>
                  <p className="tekstblok">{p.elders.linkedin}</p>
                  <TekstKopieren tekst={p.elders.linkedin}>Kopieer voor LinkedIn</TekstKopieren>
                  <h3>Story, drie beelden</h3>
                  <p className="tekstblok">{p.elders.story}</p>
                  <TekstKopieren tekst={p.elders.story}>Kopieer voor je story</TekstKopieren>
                </>
              ) : <p className="dim">Eén post, drie plekken. Claude herschrijft hem met dezelfde feiten.</p>}
              <Vorm actie={laatElders.bind(null, p.id)} bewaar={p.elders ? "Schrijf opnieuw" : "Maak ze voor me"} bezig="Claude schrijft…" klaar="De teksten staan klaar">{null}</Vorm>
            </Deel>
          </aside>
        )}
      </div>
    </main>
  )
}
