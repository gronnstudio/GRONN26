import type { Metadata } from "next"
import { Opening } from "@/components/wereld/opening"
import { T } from "@/components/taal"
import type { L } from "@/lib/i18n"
import live from "./live-22-dec-2026.json"
import "./wireframes.css"

// /wireframes (Nick, 22 dec 2026: "sla de layout op op een nieuwe pagina: /wireframes met
// layout uit de oude site"). De indeling van gronn.studio zoals hij live stond, voordat de
// nieuwe voorpagina live gaat. Gemeten met Playwright op 1440 en 390 px breed: elke kop,
// tekstregel, knop, beeld en elk donker vlak met zijn echte plek. Niet in menu of sitemap.
export const metadata: Metadata = {
  title: "Wireframes van de vorige site",
  robots: { index: false, follow: false },
}

type Blok = [string, number, number, number, number, ...number[]]
type Meting = { breed: number; hoog: number; titel: string; blokken: Blok[] }

const PAGINAS: { pad: string; naam: L }[] = [
  { pad: "/", naam: { nl: "Voorpagina", en: "Home" } },
  { pad: "/werk", naam: { nl: "Werk", en: "Work" } },
  { pad: "/werk/vijverrenovatie", naam: { nl: "Project: vijverrenovatie", en: "Project: pond renovation" } },
  { pad: "/over", naam: { nl: "Studio", en: "Studio" } },
  { pad: "/prijzen", naam: { nl: "Prijzen", en: "Prices" } },
  { pad: "/journaal", naam: { nl: "Journaal", en: "Journal" } },
  { pad: "/shop", naam: { nl: "Shop", en: "Shop" } },
  { pad: "/kennismaken", naam: { nl: "Kennismaken", en: "Get in touch" } },
]

// tekenvolgorde: grote vlakken onder, tekst boven
const LAAG: Record<string, number> = { vlak: 0, beeld: 1, knop: 2, accent: 3, tekst: 4, kop: 5 }

function Draad({ m }: { m: Meting }) {
  const blokken = [...m.blokken].sort((a, b) => LAAG[a[0]] - LAAG[b[0]] || (a[0] === "vlak" ? b[3] * b[4] - a[3] * a[4] : 0))
  return (
    <svg className="wf-draad" viewBox={`0 0 ${m.breed} ${m.hoog}`} role="img" aria-label={`${m.breed} px`}>
      <rect className="wf-grond" width={m.breed} height={m.hoog} />
      {blokken.map(([soort, x, y, w, h, donker, rond], i) => (
        <rect key={i} className={`wf-${soort}`} data-donker={soort === "vlak" && donker ? "" : undefined}
          x={x} y={y} width={w} height={h} rx={soort === "vlak" ? rond || 0 : soort === "accent" || soort === "knop" ? h / 2 : soort === "beeld" ? 6 : 1} />
      ))}
    </svg>
  )
}

export default function Wireframes() {
  const data = live as unknown as Record<string, Record<string, Meting>>
  return (
    <>
      <Opening
        label={{ nl: "Archief", en: "Archive" }}
        titel={{ nl: "Zo stond de site er tot december 2026", en: "How the site looked until December 2026" }}
        zin={<T t={{ nl: "De indeling van gronn.studio op 22 december 2026, per pagina op een groot scherm en op een telefoon. Gemeten van de echte site.", en: "The layout of gronn.studio on 22 December 2026, per page on a large screen and on a phone. Measured from the real site." }} />}
      />
      <div className="wf">
        <ul className="wf-sleutel" aria-label="Legenda">
          <li><span className="wf-s wf-s-kop" /><T t={{ nl: "Kop", en: "Heading" }} /></li>
          <li><span className="wf-s wf-s-tekst" /><T t={{ nl: "Tekst", en: "Text" }} /></li>
          <li><span className="wf-s wf-s-accent" /><T t={{ nl: "Oranje knop", en: "Orange button" }} /></li>
          <li><span className="wf-s wf-s-knop" /><T t={{ nl: "Andere knop", en: "Other button" }} /></li>
          <li><span className="wf-s wf-s-beeld" /><T t={{ nl: "Beeld", en: "Image" }} /></li>
          <li><span className="wf-s wf-s-vlak" /><T t={{ nl: "Donker vlak", en: "Dark area" }} /></li>
        </ul>
        <nav className="wf-inhoud" aria-label="Pagina's">
          {PAGINAS.map((p) => <a key={p.pad} href={`#wf${p.pad.replaceAll("/", "-")}`}><T t={p.naam} /></a>)}
        </nav>
        {PAGINAS.map((p) => {
          const d = data[p.pad]
          if (!d) return null
          return (
            <section key={p.pad} id={`wf${p.pad.replaceAll("/", "-")}`} className="wf-pagina">
              <h2 className="wf-titel"><T t={p.naam} /> <span className="wf-pad">{p.pad}</span></h2>
              <div className="wf-paar">
                <figure className="wf-groot"><Draad m={d["1440"]} /><figcaption><T t={{ nl: "Groot scherm, 1440 px", en: "Large screen, 1440 px" }} /></figcaption></figure>
                <figure className="wf-klein"><Draad m={d["390"]} /><figcaption><T t={{ nl: "Telefoon, 390 px", en: "Phone, 390 px" }} /></figcaption></figure>
              </div>
            </section>
          )
        })}
      </div>
    </>
  )
}
