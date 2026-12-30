import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Omslag } from "@/components/beheer/omslag"
import { Deel, Kop, hoofd, kort } from "@/components/crm/schil/delen"
import { TekstKopieren } from "@/components/crm/schil/slide"
import { Doe, Verwijder, Vorm } from "@/components/crm/schil/venster"
import { gemist, nuNL, volgendeRonde, voorstel, zonderVragen } from "@/lib/beheer/inplannen"
import { POSTTIJDEN } from "@/lib/beheer/social"
import { FASEN, FASE_KLEUR, controle, faseNaam, kanInplannen, leesStudio, vragenVan } from "@/lib/beheer/studio"
import { ARCHIEF_KLEUR, dagenGeel, inArchief } from "@/lib/beheer/fasen"
import { legeMontage } from "@/lib/beheer/montage"
import { beantwoord, bewaarPost, haalTerug, haalUitPlanning, laatElders, laatSchrijven, planIn, verwijderPost, zetFase, zetVorigeTerug } from "../acties"
import { Monteren } from "./monteren"
import { VormKeuze } from "./vormkeuze"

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
  const foto = p.vorm === "Foto"
  const reel = p.vorm === "Reel"
  const nu = nuNL()
  const dag = nu.slice(0, 10)
  const wanneer = (t: string) => `${kort(t.slice(0, 10), dag)} om ${t.slice(11)}`
  const mis = gemist(p.plan, nu) || p.plan?.stand === "fout"
  const voor = voorstel(p.datum, nu, POSTTIJDEN)
  const inplannen = (
    <Deel id="inplannen" titel={p.plan && !mis ? "Ingepland" : "Inplannen"}>
      {p.plan && !mis ? (
        <>
          <p className="stapwat"><b>{hoofd(wanneer(p.plan.om))}</b><br />{p.plan.linkedin ? "Instagram en LinkedIn" : "Instagram"}</p>
          {p.plan.stand === "klaar" ? (
            <>
              <p className="dim">Hij staat in Metricool en {p.plan.om > nu ? "gaat dan vanzelf online. Wil je hem nog wijzigen of weghalen, doe dat dan daar" : "is geplaatst. Kijk even of hij online staat"}.</p>
              {p.plan.link && <p><a href={p.plan.link} target="_blank" rel="noreferrer" className="link">Bekijk in Metricool</a></p>}
            </>
          ) : (
            <>
              <p className="dim">Hij gaat {wanneer(volgendeRonde(nu))} naar Metricool. Tot die tijd kun je alles nog aanpassen.</p>
              <Doe actie={haalUitPlanning.bind(null, p.id)} klaar="Uit de planning" className="link">Haal uit de planning</Doe>
            </>
          )}
        </>
      ) : (
        <>
          {mis && <p role="alert" className="rood fout">Hij is niet in Metricool gekomen{p.plan?.melding ? `: ${p.plan.melding}` : ""}. Kies een nieuwe tijd.</p>}
          <ul className="nakijken">{controle(p).map((c) => <li key={c.wat} data-goed={c.goed || undefined}><span className="weg-uit-beeld">{c.goed ? "Klaar: " : "Nog te doen: "}</span>{c.wat}</li>)}</ul>
          {kanInplannen(p) && zonderVragen(p.caption) !== p.caption && (
            <p className="dim zoonline"><b>Zo gaat hij online</b>{zonderVragen(p.caption)}</p>
          )}
          {kanInplannen(p) && (
            <Vorm key={voor} actie={planIn.bind(null, p.id)} bewaar="Inplannen" klaar="Ingepland">
              <label>Dag<input type="date" name="datum" required min={dag} defaultValue={voor.slice(0, 10)} /></label>
              <label>Tijd<input type="time" name="tijd" required defaultValue={voor.slice(11)} /></label>
              {p.elders?.linkedin && <label className="aan"><input type="checkbox" name="linkedin" defaultChecked />Ook op LinkedIn, met de tekst hieronder</label>}
            </Vorm>
          )}
        </>
      )}
    </Deel>
  )
  // Bij een nieuwe post het eerste wat je ziet, daarna ernaast (op de telefoon eronder).
  const schrijf = (
    <Deel titel={geschreven ? "Laat Claude het anders doen" : "Laat Claude schrijven"}>
      <p className="dim">{geschreven ? "Bewaar eerst wat je zelf hebt aangepast. De oude tekst kun je terugzetten." : `${foto ? "Drie zinnen voor op je foto, welke foto je maakt" : reel ? "Drie openingen, een script, wat je moet filmen" : "Drie openingen, de tekst per beeld, welke foto's je maakt"} en de tekst eronder. In jouw stem, uit je Brein.`}</p>
      <Vorm actie={laatSchrijven.bind(null, p.id)} bewaar={geschreven ? "Schrijf nieuw" : "Schrijf mijn post"} bezig="Claude schrijft…" klaar="De tekst staat klaar">
        {geschreven && (
          <fieldset className="openingen">
            <legend>Wat mag er nieuw?</legend>
            <label className="aan"><input type="radio" name="wat" value="opening" defaultChecked />{foto ? "Alleen drie nieuwe zinnen voor op de foto" : "Alleen drie nieuwe openingen"}</label>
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
    <main className="nc studio">
      <p><Link href="/dashboard/studio" className="link">Terug naar Studio</Link></p>
      <Kop titel={p.hook || (p.idee.length > 70 ? "Nieuw idee" : p.idee)} sub={p.vorm}>
        {p.caption && <TekstKopieren tekst={p.caption}>Kopieer de tekst</TekstKopieren>}
        <Verwijder wat="Post" actie={verwijderPost.bind(null, p.id)} />
      </Kop>
      {inArchief(p, dag) && (
        <div className="inarchief" style={{ "--kleur": ARCHIEF_KLEUR } as React.CSSProperties}>
          <span className="stip">Archief</span>
          <span>{p.archief ? "Je hebt deze weggelegd." : `Dit idee lag ${dagenGeel(p, dag)} dagen stil.`} Er is niets weg.</span>
          <Doe actie={haalTerug.bind(null, p.id)} klaar="Hij doet weer mee">Zet terug</Doe>
        </div>
      )}
      <ol className="faselijn zes" aria-label="Waar deze post staat">
        {FASEN.map((f, i) => (
          <li key={f} style={{ "--kleur": FASE_KLEUR[f] } as React.CSSProperties}>
            <Doe actie={zetFase.bind(null, p.id, f)} className={i < plek ? "was" : ""} aria-current={i === plek ? "step" : undefined}>{faseNaam(p.vorm, f)}</Doe>
          </li>
        ))}
      </ol>
      <div className="twee">
        <div>
          {!geschreven && schrijf}
          {vragen.length > 0 && (
            <Deel titel="Dit weet alleen jij">
              <p className="dim">Je antwoord komt vanzelf op de goede plek in je tekst. Weet je het niet, laat het leeg: die zin gaat dan niet mee.</p>
              <Vorm key={vragen.join("|")} actie={beantwoord.bind(null, p.id)} bewaar="Zet in mijn tekst" klaar="Je tekst is bijgewerkt">
                {vragen.map((v) => <label key={v}>{hoofd(v)}<input name={v} maxLength={200} /></label>)}
              </Vorm>
            </Deel>
          )}
          <Deel titel="De post">
            {/* Nieuwe tekst van Claude: de velden beginnen opnieuw. */}
            <Vorm key={p.hooks.join("|") + (p.vorige?.caption ?? "") + vragen.join("|")} actie={bewaarPost.bind(null, p.id)}>
              <VormKeuze vorm={p.vorm} geschreven={geschreven} />
              {p.oudeVorm && <p role="alert" className="rood fout">De tekst is nog die van een {p.oudeVorm.toLowerCase()}: Claude kon hem nu niet omschrijven. Kies zo bij Laat Claude het anders doen voor De hele tekst.</p>}
              <label>Idee<textarea name="idee" rows={2} maxLength={1000} required defaultValue={p.idee} /></label>
              {p.hooks.length > 0 && (
                <fieldset className="openingen">
                  <legend>{foto ? "Kies de tekst op je foto" : "Kies je opening"}</legend>
                  {p.hooks.map((h) => <label key={h} className="aan"><input type="radio" name="hook" value={h} defaultChecked={h === p.hook} />{h}</label>)}
                </fieldset>
              )}
              <label>{foto ? (p.hooks.length > 0 ? "Of je eigen tekst op de foto" : "Tekst op de foto") : p.hooks.length > 0 ? "Of je eigen opening" : "Opening, de eerste zin"}<input name="eigen" maxLength={200} defaultValue={eigen} /></label>
              {!foto && <label>{reel ? "Wat je zegt" : "Tekst per beeld, elk beeld op een eigen regel"}<textarea name="script" rows={8} maxLength={5000} defaultValue={p.script} /></label>}
              <label>{foto ? "Welke foto je maakt" : reel ? "Wat je filmt" : "Welke foto's je maakt"}<textarea name="opnames" rows={foto ? 2 : 5} maxLength={3000} defaultValue={p.opnames} /></label>
              <label>Tekst onder de post<textarea name="caption" rows={12} maxLength={2200} defaultValue={p.caption} /></label>
              {!p.plan && <label>Online op<input type="date" name="datum" defaultValue={p.datum} /></label>}
            </Vorm>
          </Deel>
          <Deel titel={foto ? "Je foto" : reel ? "Montage" : "Je beelden"}><Monteren key={p.vorm} id={p.id} vorm={p.vorm} begin={p.montage ?? legeMontage()} hook={p.hook} script={p.script} /></Deel>
        </div>
        {(geschreven || p.montage?.klaar.length) && (
          <aside>
            <Deel titel="Zo ziet hij eruit">
              <div className="insta" role="group" aria-label="Voorbeeld op Instagram">
                <p><i aria-hidden>Ø</i><b>gronn.studio</b></p>
                <Omslag p={p} groot />
                {p.caption && <p className="onderschrift"><b>gronn.studio</b> {zonderVragen(p.caption)}</p>}
              </div>
            </Deel>
            {inplannen}
            {geschreven && schrijf}
            <Deel titel="Ook voor LinkedIn en je story">
              {p.elders ? (
                <>
                  <h3>LinkedIn</h3>
                  <p className="tekstblok">{p.elders.linkedin}</p>
                  <TekstKopieren tekst={p.elders.linkedin}>Kopieer voor LinkedIn</TekstKopieren>
                  <h3>{foto ? "Story" : "Story, drie beelden"}</h3>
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
