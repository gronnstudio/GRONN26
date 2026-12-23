import type { Metadata } from "next"
import { Chips, Feiten, Kop, Tabel } from "@/components/crm/schil/delen"
import { GROEPEN, STAND, VAST } from "@/lib/beheer/leveranciers"

// Waar je materiaal haalt. De lijst zelf staat in src/lib/beheer/leveranciers.ts.
export const metadata: Metadata = { title: "Leveranciers" }

const extern = { target: "_blank", rel: "noreferrer" } as const

export default async function Leveranciers({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab } = await searchParams
  const groep = GROEPEN.find((g) => g.id === tab)
  const namen = ["Vaste leveranciers", ...GROEPEN.map((g) => g.naam)]
  return (
    <main className="nc">
      <Kop titel="Leveranciers" sub={groep ? "Dichtstbij eerst, gerekend vanaf Stein" : "Wie je belt, waar je bestelt en wat er is afgesproken"} />
      <div style={{ marginTop: 18 }}>
        <Chips label="Soort materiaal" keuzes={namen} nu={groep?.naam ?? namen[0]} href={(n) => `/dashboard/leveranciers?tab=${GROEPEN.find((g) => g.naam === n)?.id ?? "vast"}`} />
      </div>
      {groep ? (
        <Tabel
          kop={["Leverancier", "Waar", "Zakelijk", "Stalen of catalogus"]}
          leeg="Nog geen leveranciers in deze groep."
          rijen={[...groep.leveranciers].sort((a, b) => (a.km ?? Infinity) - (b.km ?? Infinity) || Number(!a.account) - Number(!b.account)).map((l) => ({
            id: l.naam,
            cellen: [
              l.href ? <a key="n" href={l.href} {...extern}>{l.naam}<small>{l.wat}</small></a> : <span key="n">{l.naam}<small>{l.wat}</small></span>,
              l.km ? `${l.km} km, ${l.plaats}` : (l.plaats ?? "Online of via een dealer"),
              l.account ? `Account: ${STAND[l.account].naam.toLowerCase()}` : l.zakelijk,
              l.stalen ? l.stalen.href ? <a key="s" href={l.stalen.href} {...extern}>{l.stalen.tekst}</a> : l.stalen.tekst : null,
            ],
          }))}
        />
      ) : (
        <div className="kolommen">
          {VAST.map((l) => (
            <section key={l.naam}>
              <h2>{l.naam}</h2>
              <p className="dim">{[l.plaats, l.wat].filter(Boolean).join(", ")}</p>
              <Feiten
                lijst={[
                  ["Contact", l.contact?.naam],
                  ["Telefoon", l.contact?.telefoon && <a href={`tel:${l.contact.telefoon.replace(/[^0-9+]/g, "")}`}>{l.contact.telefoon}</a>],
                  ["E-mail", l.contact?.email && <a href={`mailto:${l.contact.email}`}>{l.contact.email}</a>],
                ]}
              />
              <div className="rij" style={{ marginTop: 12 }}>
                {[...(l.href ? [{ tekst: "Website", href: l.href }] : []), ...(l.links ?? [])].map((k) => <a key={k.href} href={k.href} {...extern} className="knop">{k.tekst}</a>)}
              </div>
              {l.notities?.map((n) => <p key={n} className="klein" style={{ marginTop: 10 }}>{n}</p>)}
            </section>
          ))}
        </div>
      )}
    </main>
  )
}
