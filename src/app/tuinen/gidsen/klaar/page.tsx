import type { Metadata } from "next"
import Link from "next/link"
import { Opening } from "@/components/wereld/opening"
import { leesStand } from "@/lib/beheer/stand"
import { GIDS_DOWNLOADS, gids } from "@/lib/data/gidsen"
import { haalBetaling } from "@/lib/mollie"

export const metadata: Metadata = {
  title: "Je gidsen",
  robots: { index: false, follow: false },
}

// Hierheen stuurt Mollie de koper. Het adres bevat een willekeurige id: alleen wie
// de link heeft, ziet de downloads. De status vragen we zelf aan Mollie, want de
// webhook kan net later zijn dan de koper.
export default async function Klaar({ searchParams }: { searchParams: Promise<{ b?: string }> }) {
  const id = (await searchParams).b
  const b = id ? (await leesStand()).gidsen.find((x) => x.id === id) : undefined
  const betaling = b?.mollie && b.status !== "betaald" ? await haalBetaling(b.mollie) : null
  const betaald = b?.status === "betaald" || betaling?.status === "paid"
  const bezig = !betaald && betaling && ["open", "pending", "authorized"].includes(betaling.status)

  if (!b || !betaald) {
    return (
      <>
        <Opening
          label={{ nl: "Digitale gidsen", en: "Digital guides" }}
          titel={bezig ? { nl: "Even wachten", en: "Hold on" } : { nl: "Niet betaald", en: "Not paid" }}
          zin={bezig ? "Je betaling wordt nog verwerkt. Ververs deze pagina over een minuut; dan staan je gidsen hier." : "De betaling is niet gelukt of afgebroken. Er is niets afgeschreven."}
        />
        <div className="wrap mt-[clamp(48px,6vw,96px)]">
          <Link href="/tuinen/gidsen" className="knop bg-oranje text-antraciet">{bezig ? "Naar de gidsen" : "Opnieuw proberen →"}</Link>
        </div>
      </>
    )
  }

  return (
    <>
      <Opening
        label={{ nl: "Digitale gidsen", en: "Digital guides" }}
        titel={{ nl: "Je gidsen staan klaar", en: "Your guides are ready" }}
        zin={`Dank je wel, ${b.naam.split(" ")[0]}. Download ze hieronder. De link staat ook in je mail.`}
      />
      <div className="wrap mt-[clamp(48px,6vw,96px)] grid max-w-[760px] gap-3">
        {b.gidsen.map((slug) => {
          const g = gids(slug)
          if (!g) return null
          return (
            <a key={slug} href={`/api/gids?b=${b.id}&g=${slug}`} className="flex items-center justify-between gap-4 rounded-[12px] border border-gedempt px-4 py-3 hover:border-inkt focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-inkt">
              <span>
                <b className="block text-[17px]">{g.titel}</b>
                <span className="block text-[14px] text-gedempt">PDF · {g.paginas} pagina&apos;s</span>
              </span>
              <span className="shrink-0 text-[15px] font-semibold">Download</span>
            </a>
          )
        })}
        <p className="mt-5 mb-0 text-[14px] leading-[1.55] text-gedempt">
          Je exemplaar draagt je naam en e-mail onderaan elke pagina. Elke link werkt {GIDS_DOWNLOADS} keer. Lukt iets niet? App Nick op 06 18 11 80 14.
        </p>
      </div>
    </>
  )
}
