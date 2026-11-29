import { T } from "@/components/taal"

// De merken waar Nick zelf mee werkt (Nick, 29 nov 2026: "neem een merken
// marquee op"). Alleen eigen aankopen, geen sponsoring: daarom typografie in
// plaats van logo's. Een nieuw merk komt van Nick.
export const MERKEN = ["WOVAR", "BUTSER", "GRNFIX", "MAKITA", "BUCKBOOTZ", "SNICKERS", "HBM", "CARAT"] as const

export function Merken() {
  const rij = (verborgen: boolean) => (
    <ul className="ls-merken-rij" aria-hidden={verborgen || undefined}>
      {MERKEN.map((m) => (
        <li key={m}>{m}</li>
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
