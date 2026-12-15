import type { ReactNode } from "react"
import { T, type Tekst } from "@/components/taal"
import { Kruimelpad } from "@/components/kruimelpad"
import { Beeld } from "@/components/landschap/beeld"
import type { Beeld as BeeldData } from "@/components/landschap/beelden"
import type { L } from "@/lib/i18n"
import { Pijl } from "@/components/pijl"
import "./architect.css"
import "./lab.css"

// Studio in de lijn van Uncode "About Lab" (Nick, 15 dec 2026: "Deze gebruiken
// voor about"): een grote gecentreerde kop op licht, twee foto's naast elkaar,
// grote tekst die inkleurt bij scrollen, een brede sfeerband, een rij foto's
// om door te vegen, een lijst in rijen en een groot slot. Geen cijferstrook:
// die is in okt 2026 van de site gehaald. Tekst staat nooit op Nicks foto's.

/** Grote kop in het midden, kruimelpad erboven. */
export function LabKop({ titel }: { titel: Tekst }) {
  return (
    <header className="ls-raster lab-kop">
      <div className="ls-label lab-pad"><Kruimelpad /></div>
      <h1 id="pagina-titel" className="lab-titel" tabIndex={-1}><T t={titel} /></h1>
    </header>
  )
}

/** Een smalle en een brede foto naast elkaar (op de telefoon onder elkaar). */
export function LabFotos({ smal, breed }: { smal: BeeldData; breed: BeeldData }) {
  return (
    <div className="ls-raster lab-fotos">
      <Beeld beeld={smal} priority sizes="(min-width: 1024px) 30vw, 40vw" className="lab-foto lab-foto-smal" />
      <Beeld beeld={breed} priority sizes="(min-width: 1024px) 62vw, 100vw" className="lab-foto lab-foto-breed" />
    </div>
  )
}

/** Grote lopende tekst die bij scrollen inkleurt; de rest onder "Lees verder". */
export function LabTekst({ alineas, meer }: { alineas: L[]; meer?: L[] }) {
  return (
    <section className="ls-raster lab-tekst" aria-label="Over mij">
      {alineas.map((a) => <p key={a.nl} className="ls-inkleur"><T t={a} /></p>)}
      {meer?.length ? (
        <details className="lab-meer">
          <summary className="ca-link">
            <span className="ca-meer-dicht"><T t={{ nl: "Lees verder", en: "Read more" }} /></span>
            <span className="ca-meer-open"><T t={{ nl: "Minder", en: "Less" }} /></span>
          </summary>
          {meer.map((a) => <p key={a.nl}><T t={a} /></p>)}
        </details>
      ) : null}
    </section>
  )
}

/** Sfeerbeeld over bijna de hele breedte, met ronde hoeken. */
export function LabBand({ beeld }: { beeld: BeeldData }) {
  return (
    <div className="lab-band">
      <Beeld beeld={beeld} sizes="100vw" className="lab-band-beeld" />
    </div>
  )
}

/** Nicks verhaal in korte stukken, elk met een kleine foto die om en om links
 *  en rechts staat, met veel lege ruimte (Nick, 15 dec 2026: "maak foto's
 *  kleiner en spreid ze uit", geen "Lees verder"). */
export function LabVerhaal({ stukken }: { stukken: { tekst?: L; beeld?: BeeldData; naam?: Tekst }[] }) {
  return (
    <section className="ls-raster lab-verhaal" aria-label="Mijn verhaal">
      {stukken.map((s, i) => (
        <div key={i} className={`lab-stuk ${i % 2 ? "lab-stuk-r" : "lab-stuk-l"}${s.beeld ? "" : " lab-stuk-tekst"}`}>
          {s.beeld ? (
            <figure className="lab-stuk-fig">
              <Beeld beeld={s.beeld} sizes="(min-width: 1024px) 26vw, 56vw" className="lab-stuk-foto" />
              {s.naam ? <figcaption className="lab-rij-naam"><T t={s.naam} /></figcaption> : null}
            </figure>
          ) : null}
          {s.tekst ? <p className="lab-stuk-zin"><T t={s.tekst} /></p> : null}
        </div>
      ))}
    </section>
  )
}

/** Een rij foto's om door te vegen, met het bijschrift eronder. */
export function LabRij({ label, items }: { label: Tekst; items: { beeld: BeeldData; naam?: Tekst }[] }) {
  return (
    <section className="lab-rij" aria-label={typeof label === "string" ? label : label.nl}>
      <ul className="lab-rij-lijst">
        {items.map((it, i) => (
          <li key={i} className={`lab-rij-item lab-rij-${i % 3}`}>
            <Beeld beeld={it.beeld} sizes="(min-width: 1024px) 28vw, 70vw" className="lab-rij-foto" />
            {it.naam ? <p className="lab-rij-naam"><T t={it.naam} /></p> : null}
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Een lijst in rijen: naam links, uitleg rechts (zoals Awards bij Uncode). */
export function LabLijst({ id, kop, rijen }: { id?: string; kop: Tekst; rijen: [L, L][] }) {
  return (
    <section id={id} className="ls-raster lab-lijst" aria-labelledby={id ? `${id}-kop` : undefined}>
      <h2 id={id ? `${id}-kop` : undefined} className="ls-h3 lab-lijst-kop"><T t={kop} /></h2>
      <ol className="lab-rijen">
        {rijen.map(([naam, zin]) => (
          <li key={naam.nl} className="lab-rij-regel">
            <span className="lab-rij-titel"><T t={naam} /></span>
            <span className="lab-rij-zin"><T t={zin} /></span>
          </li>
        ))}
      </ol>
    </section>
  )
}

/** Donker slot met één groot woord als link. */
export function LabSlot({ href, woord, children }: { href: string; woord: Tekst; children?: ReactNode }) {
  return (
    <section className="ar-inv lab-slot" aria-label="Contact">
      <a href={href} className="lab-slot-link">
        <span className="lab-slot-woord"><T t={woord} /></span>
        <span aria-hidden="true" className="lab-slot-pijl"><Pijl /></span>
      </a>
      {children ? <div className="lab-slot-extra">{children}</div> : null}
    </section>
  )
}

/** Eén sticky beeld-tekstsectie (Nicks prompt, 15 dec 2026): op desktop blijft het
 *  beeld staan terwijl de tekst een ontwerpkeuze uitlegt; op de telefoon gewoon
 *  beeld, dan tekst. Niets verborgen achter beweging. */
export function LabSticky({ beeld, label, kop, alineas, children }: { beeld: BeeldData; label: Tekst; kop: Tekst; alineas: L[]; children?: ReactNode }) {
  return (
    <section className="ls-raster lab-sticky" aria-label={typeof label === "string" ? label : label.nl}>
      <div className="lab-sticky-beeld">
        <Beeld beeld={beeld} sizes="(min-width: 1024px) 45vw, 100vw" className="lab-sticky-foto" />
      </div>
      <div className="lab-sticky-tekst">
        <p className="ls-label"><span aria-hidden="true" className="ca-punt" /> <T t={label} /></p>
        <h2 className="ls-h2"><T t={kop} /></h2>
        {alineas.map((a) => <p key={a.nl} className="lab-stuk-zin"><T t={a} /></p>)}
        {children}
      </div>
    </section>
  )
}
