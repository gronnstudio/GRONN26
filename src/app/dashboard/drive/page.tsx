import type { Metadata } from "next"
import Link from "next/link"
import { Deel, Kop, kort } from "@/components/crm/schil/delen"
import { kijkInDrive } from "@/lib/beheer/drive"
import { MAP, isDriveId, soortVan } from "@/lib/crm/drive"
import { vandaagNL } from "@/lib/crm/overzicht"

export const metadata: Metadata = { title: "Drive" }
export const dynamic = "force-dynamic"

export default async function Drive({ searchParams }: { searchParams: Promise<{ map?: string; q?: string }> }) {
  const p = await searchParams
  const zoek = typeof p.q === "string" ? p.q.trim() : ""
  const map = isDriveId(p.map) ? p.map : "root"
  const d = await kijkInDrive(map, zoek)
  const nu = vandaagNL()

  if (d.stand !== "goed")
    return (
      <main className="nc">
        <Kop titel="Drive" sub="Je mappen en bestanden uit Google Drive" />
        {d.stand === "los" && (
          <Deel titel="Nog één keer toestaan">
            <p style={{ maxWidth: "60ch" }}>Google vraagt of het dashboard de namen van je mappen en bestanden mag zien. Openen doe je gewoon in Drive. Het dashboard kan niets lezen, wijzigen of weggooien.</p>
            <p style={{ marginTop: 16 }}><a href="/api/drive/koppel" className="knop vol">Drive koppelen</a></p>
          </Deel>
        )}
        {d.stand === "uit" && (
          <Deel titel="Drive staat bij Google nog uit">
            <p style={{ maxWidth: "60ch" }}>Klik op de knop, kies bij Google Inschakelen en laad deze pagina na een minuut opnieuw.</p>
            {d.aanzetten && <p style={{ marginTop: 16 }}><a href={d.aanzetten} target="_blank" rel="noreferrer" className="knop vol">Inschakelen bij Google</a></p>}
          </Deel>
        )}
        {d.stand === "fout" && <p className="leeg">Google antwoordt nu niet, of deze map bestaat niet meer. <Link href="/dashboard/drive">Terug naar het begin</Link></p>}
      </main>
    )

  const hier = d.pad.at(-1)
  return (
    <main className="nc">
      <Kop titel={zoek ? "Zoeken in Drive" : (hier?.naam ?? "Drive")} sub={zoek ? `${d.bestanden.length}${d.meer ? "+" : ""} gevonden met "${zoek}"` : "Klik op een map om hem te openen. Een bestand opent in Drive."} />
      <form action="/dashboard/drive" role="search" className="rij los zoekrij">
        <input type="search" name="q" defaultValue={zoek} aria-label="Zoek op naam" placeholder="Zoek op naam" />
        <button className="knop">Zoeken</button>
      </form>
      {(zoek || hier) && (
        <nav aria-label="Waar je bent" className="kruimels">
          <Link href="/dashboard/drive">Mijn Drive</Link>
          {d.pad.map((k, i) => (i === d.pad.length - 1 ? <span key={k.id} aria-current="page">{k.naam}</span> : <Link key={k.id} href={`/dashboard/drive?map=${k.id}`}>{k.naam}</Link>))}
        </nav>
      )}
      {d.bestanden.length === 0 ? (
        <p className="leeg">{zoek ? "Niets gevonden." : "Deze map is leeg."}</p>
      ) : (
        <ul className="lijst drive">
          {d.bestanden.map((b) => {
            const inhoud = <><b>{b.name}</b><span className="dim klein">{soortVan(b.mimeType)}{b.mimeType !== MAP && b.modifiedTime && `, ${kort(b.modifiedTime.slice(0, 10), nu)}`}</span></>
            return (
              <li key={b.id} data-map={b.mimeType === MAP || undefined}>
                {b.mimeType === MAP ? <Link href={`/dashboard/drive?map=${b.id}`}>{inhoud}</Link> : <a href={b.webViewLink ?? `https://drive.google.com/open?id=${b.id}`} target="_blank" rel="noreferrer">{inhoud}</a>}
              </li>
            )
          })}
        </ul>
      )}
      {d.meer && <p className="dim">Dit zijn de eerste 200. Zoek op naam voor de rest.</p>}
    </main>
  )
}
