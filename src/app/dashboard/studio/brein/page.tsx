import type { Metadata } from "next"
import { Deel, Kop } from "@/components/crm/schil/delen"
import { Vorm } from "@/components/crm/schil/venster"
import { BREIN, breinVan, gevuld, leesStudio } from "@/lib/beheer/studio"
import { bewaarBrein } from "../acties"

export const metadata: Metadata = { title: "Brein" }
export const dynamic = "force-dynamic"

export default async function Brein() {
  const brein = breinVan(await leesStudio())
  const vol = gevuld(brein)
  return (
    <main className="nc">
      <Kop titel="Brein" sub="Dit leest Claude voordat hij iets voor je schrijft" />
      <div className="stapel smal">
        <Deel titel={`${vol}% gevuld`}>
          <div className="meter" aria-hidden><span style={{ width: `${vol}%` }} /></div>
          <Vorm actie={bewaarBrein}>
            {BREIN.map((b) => (
              <label key={b.sleutel}>{b.naam}<span className="dim">{b.uitleg}</span><textarea name={b.sleutel} rows={5} maxLength={4000} defaultValue={brein[b.sleutel]} /></label>
            ))}
          </Vorm>
        </Deel>
      </div>
    </main>
  )
}
