import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { Opening } from "@/components/wereld/opening"
import { Pijl } from "@/components/pijl"
import { BUSINESS } from "@/lib/business"
import { googleAgenda, leesCode, plaatsOf, wanneer } from "@/lib/afspraak"
import "@/components/landschap/landschap.css"

// De kaart die Nick via WhatsApp deelt: wanneer, waar, en één knop om de kennismaking in je
// agenda te zetten. Alleen Nederlands (de klant krijgt hem persoonlijk), niet in zoekmachines.
type Props = { params: Promise<{ code: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const a = leesCode((await params).code)
  if (!a) return { robots: { index: false, follow: false } }
  const dag = wanneer(a)
  const title = `Kennismaking · ${dag}`
  const description = `${plaatsOf(a)}, ${a.duur} minuten, met ${BUSINESS.owner.given}. Tik om het in je agenda te zetten.`
  return {
    title,
    description,
    // Het voorbeeld in WhatsApp: titel, zin en Nick aan het werk.
    openGraph: { type: "website", locale: "nl_NL", siteName: BUSINESS.name, title, description, images: [{ url: "/projecten/vijverrenovatie/F08-2.jpg", alt: "Nick Peters aan het werk bij de vijverrenovatie." }] },
    robots: { index: false, follow: false },
    alternates: { canonical: null },
  }
}

export default async function Afspraak({ params }: Props) {
  const { code } = await params
  const a = leesCode(code)
  if (!a) notFound()
  const dag = wanneer(a)
  return (
    <div className="ls">
      <Opening
        label="Kennismaking"
        titel={dag.charAt(0).toUpperCase() + dag.slice(1)}
        zin={`${plaatsOf(a)}, ${a.duur} minuten, met ${BUSINESS.owner.given} van ${BUSINESS.name}. Zet het in je agenda, dan krijg je een uur van tevoren een herinnering.`}
      />
      <div className="ls-raster pb-[clamp(48px,6vw,96px)]">
        <div className="flex flex-wrap items-center gap-x-7 gap-y-4">
          <a href={`/afspraak/${code}/agenda.ics`} className="ls-knop ls-knop-actie">
            Zet in je agenda <Pijl richting="s" />
          </a>
          <a href={googleAgenda(a)} target="_blank" rel="noreferrer" className="lnk">
            Of in Google Agenda <Pijl richting="ne" />
          </a>
        </div>
        <p className="mt-8 max-w-[46ch] text-gedempt">
          Lukt het toch niet? <a href={BUSINESS.whatsapp} className="text-inkt underline decoration-1 underline-offset-4">App me</a> of{" "}
          <a href={BUSINESS.emailHref} className="text-inkt underline decoration-1 underline-offset-4">mail me</a>, dan zoeken we een ander moment.
        </p>
      </div>
    </div>
  )
}
