import type { CSSProperties, ReactNode } from "react"
import { Beide, T, type Tekst } from "@/components/taal"
import { Kruimelpad } from "@/components/kruimelpad"
import { Beeld } from "@/components/landschap/beeld"
import type { Beeld as BeeldData } from "@/components/landschap/beelden"
import type { Service } from "@/lib/data/services"
import type { L } from "@/lib/i18n"
import { kortePrijs, prijsblok } from "@/components/diensten/prijs"
import "./architect.css"

// De bouwstenen in de lijn van Uncode "Creative Architect" (Nick, 13 dec 2026:
// "De layouts zijn suf! Kijk naar uncode design", daarna "creative architect").
// Eén opening voor Prijzen, Studio en Journaal, zodat de pagina's bij elkaar
// horen: een beeld over de hele breedte met de kop linksonder. Alleen
// sfeerbeelden dragen tekst; Nicks eigen foto's staan nooit onder tekst.

/** Opening: beeld over de volle breedte, kruimelpad, kop linksonder, één zin rechtsonder. */
export function ArchOpening({ titel, zin, beeld }: { titel: Tekst; zin?: ReactNode; beeld: BeeldData }) {
  const vlak = (t: string) => t.replace(/-\n/g, "").replace(/\n/g, " ")
  return (
    <section className="ca-opening" aria-labelledby="pagina-titel" data-opening>
      <Beeld beeld={beeld} priority sizes="100vw" className="ca-opening-beeld" />
      <div className="ls-raster ca-opening-over">
        <div className="ls-label ca-opening-pad"><Kruimelpad /></div>
        <h1 id="pagina-titel" className="ls-display ca-opening-kop" tabIndex={-1}>
          {typeof titel === "string" ? vlak(titel) : <Beide nl={vlak(titel.nl)} en={vlak(titel.en)} />}
        </h1>
        {zin ? <p className="ca-opening-zin"><span aria-hidden="true" className="ca-punt" /> {zin}</p> : null}
      </div>
    </section>
  )
}

/** Klein portret links, grote lopende tekst rechts. `meer` klapt open onder "Lees verder". */
export function ArchIntro({ beeld, alineas, meer, children }: { beeld: BeeldData; alineas: L[]; meer?: L[]; children?: ReactNode }) {
  return (
    <section className="ls-raster ca-intro" aria-label="Introductie">
      <div className="ca-intro-beeld ls-op">
        <Beeld beeld={beeld} sizes="(min-width: 1024px) 240px, 40vw" className="ca-intro-foto" />
      </div>
      <div className="ca-intro-tekst ls-op">
        {alineas.map((a) => (
          <p key={a.nl}><T t={a} /></p>
        ))}
        {meer?.length ? (
          <details className="ca-meer">
            <summary className="ca-link">
              <span className="ca-meer-dicht"><T t={{ nl: "Lees verder", en: "Read more" }} /></span>
              <span className="ca-meer-open"><T t={{ nl: "Minder", en: "Less" }} /></span>
            </summary>
            {meer.map((a) => (
              <p key={a.nl}><T t={a} /></p>
            ))}
          </details>
        ) : null}
        {children ? <div className="ca-intro-extra">{children}</div> : null}
      </div>
    </section>
  )
}

/** Een blok met links een label en een korte uitspraak, rechts de inhoud. `donker` = antraciet. */
export function ArchBlok({
  id,
  label,
  kop,
  zin,
  donker = false,
  kopNiveau = "h2",
  breed = false,
  children,
}: {
  id: string
  label: Tekst
  kop: Tekst
  zin?: Tekst
  donker?: boolean
  kopNiveau?: "h2" | "p"
  /** inhoud over de volle breedte onder de kop, in plaats van rechts ernaast */
  breed?: boolean
  children: ReactNode
}) {
  const Kop = kopNiveau
  return (
    <section id={id} className={`ca-blok scroll-mt-[96px] ${donker ? "ar-inv ca-donker" : ""} ${breed ? "ca-blok-breed" : ""}`} aria-labelledby={`${id}-kop`}>
      <div className="ls-raster ca-blok-raster">
        <div className="ca-blok-kop ls-op">
          <p className="ca-label"><span aria-hidden="true" className="ca-punt" /> <T t={label} /></p>
          <Kop id={`${id}-kop`} className="ca-uitspraak"><T t={kop} /></Kop>
          {zin ? <p className="ca-blok-zin"><T t={zin} /></p> : null}
        </div>
        <div className="ca-blok-inhoud">{children}</div>
      </div>
    </section>
  )
}

/** Stappen zonder nummer: titel en een korte tekst, in twee kolommen vanaf tablet. */
export function ArchStappen({ stappen }: { stappen: [L, L][] }) {
  return (
    <ol className="ca-stappen">
      {stappen.map(([kop, zin], i) => (
        <li key={kop.nl} className="ls-op" style={{ "--i": i } as CSSProperties}>
          <h3 className="ca-stap-kop"><T t={kop} /></h3>
          <p className="ca-stap-zin"><T t={zin} /></p>
        </li>
      ))}
    </ol>
  )
}

/**
 * De prijslijst: per dienst de naam groot, één zin eronder, de prijs rechts.
 * Open (native details) staat wat erbij hoort en elke prijsregel.
 */
export function ArchPrijslijst({ diensten }: { diensten: Service[] }) {
  return (
    <div className="ca-prijzen">
      {diensten.map((d) => {
        const blok = prijsblok(d)
        return (
          <details key={d.slug} id={d.slug} className="ca-prijs scroll-mt-[96px] ls-op">
            <summary className="ca-prijs-rij">
              <span className="ca-prijs-naam"><T t={d.title} /></span>
              <span className="ca-prijs-bedrag"><T t={kortePrijs(d)} /></span>
              <span className="ca-prijs-zin"><T t={d.summary} /></span>
              <span aria-hidden="true" className="ca-prijs-plus" />
            </summary>
            <div className="ca-prijs-open">
              <div>
                <p className="ca-label"><T t={{ nl: "Wat erbij hoort", en: "What it includes" }} /></p>
                <ul>
                  {d.includes.map((i) => (
                    <li key={i.nl}><T t={i} /></li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="ca-label"><T t={blok.kop} /></p>
                <ul>
                  {blok.regels.map((r) => (
                    <li key={r.label.nl} className="ca-prijs-regel">
                      <span><T t={r.label} /></span>
                      <span className="tabular-nums"><T t={r.prijs} /></span>
                      {r.noot ? <span className="ca-prijs-noot"><T t={r.noot} /></span> : null}
                    </li>
                  ))}
                </ul>
                {/* verrekening en wat er niet bij zit (bezoeken per abonnement,
                    vijverscan, revisieronde bij tuinontwerp): Nicks prompt, 15 dec 2026 */}
                {blok.verreken ? <p className="ca-prijs-verreken"><T t={blok.verreken} /></p> : null}
              </div>
              {d.excludes?.length ? (
                <div className="ca-prijs-niet">
                  <p className="ca-label"><T t={{ nl: "Wat er niet bij zit", en: "What it doesn't include" }} /></p>
                  <ul>
                    {d.excludes.map((x) => <li key={x.nl}><T t={x} /></li>)}
                  </ul>
                </div>
              ) : null}
            </div>
          </details>
        )
      })}
    </div>
  )
}

/**
 * Losse galerij: foto's in verschillende maten, verspringend, met een woord
 * groot op de achtergrond en een bijschrift onder elke foto (nooit erop).
 */
export function ArchGalerij({ woord, items }: { woord: Tekst; items: { beeld: BeeldData; naam?: Tekst }[] }) {
  return (
    <section className="ca-galerij" aria-label={typeof woord === "string" ? woord : woord.nl}>
      <p aria-hidden="true" className="ca-galerij-woord"><T t={woord} /></p>
      <div className="ls-raster">
        <ul className="ca-galerij-lijst">
          {items.map(({ beeld, naam }, i) => (
            <li key={beeld.src} className="ls-op" data-plek={i % 6}>
              <Beeld beeld={beeld} sizes="(min-width: 1024px) 40vw, 50vw" className="ca-galerij-foto" />
              {naam ? <p className="ca-galerij-naam"><T t={naam} /></p> : null}
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
