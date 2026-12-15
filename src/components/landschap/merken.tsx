import type { CSSProperties } from "react"
import { T } from "@/components/taal"

// De merken waar Nick zelf mee werkt (Nick, 29 nov 2026: "neem een merken
// marquee op"). Alleen eigen aankopen, geen sponsoring. Sinds 13 dec 2026 de
// echte logo's, in één grijs (eigenaar: "merken markee grijs maken maar wel
// logos van de merken zelf als herkenbaarheid?"): elk bestand in
// public/merken/ is het logo van de eigen site van het merk, alleen omgezet
// naar één kleur (de vorm blijft), en CSS kleurt het met var(--gedempt) via
// mask-image. Een nieuw merk komt van Nick.
// `b` is breedte ÷ hoogte van het bestand; `h` maakt een hoog, gestapeld logo
// iets groter zodat alle merken even zwaar ogen.
type Merk = { naam: string; src: string; b: number; h?: number }

export const MERKEN: readonly Merk[] = [
  { naam: "Wovar", src: "/merken/wovar.svg", b: 203 / 41 },
  { naam: "Butser", src: "/merken/butser.png", b: 682 / 120 },
  { naam: "GRNFIX", src: "/merken/grnfix.png", b: 509 / 120 },
  { naam: "Makita", src: "/merken/makita.png", b: 372 / 120, h: 1.15 },
  { naam: "Buckbootz", src: "/merken/buckbootz.png", b: 596 / 120 },
  { naam: "Snickers Workwear", src: "/merken/snickers.png", b: 315 / 120, h: 1.3 },
  { naam: "Proforto", src: "/merken/proforto.png", b: 1086 / 120, h: 0.85 },
  { naam: "HBM Machines", src: "/merken/hbm.png", b: 224 / 160, h: 1.6 },
  { naam: "Carat", src: "/merken/carat.png", b: 594 / 120 },
]

export function Merken() {
  const rij = (verborgen: boolean) => (
    <ul className="ls-merken-rij" aria-hidden={verborgen || undefined}>
      {MERKEN.map((m) => (
        <li key={m.naam}>
          <span
            className="ls-merk"
            role="img"
            aria-label={m.naam}
            style={{ "--merk": `url(${m.src})`, "--merk-b": m.b, "--merk-h": m.h ?? 1 } as CSSProperties}
          />
        </li>
      ))}
    </ul>
  )
  return (
    <section className="ls-sectie ls-merken" aria-labelledby="ls-merken">
      <div className="ls-raster">
        <h2 id="ls-merken" className="ls-label">
          <T t={{ nl: "Waar ik mee werk", en: "What I work with" }} />
        </h2>
      </div>
      <div className="ls-merken-band">
        <div className="ls-merken-loop">
          {rij(false)}
          {rij(true)}
        </div>
      </div>
      <p className="ls-raster ls-annotatie ls-merken-noot">
        <T t={{ nl: "Zelf gekocht en dagelijks in gebruik. Geen sponsoring.", en: "Bought myself and used every day. Not sponsored." }} />
      </p>
    </section>
  )
}
