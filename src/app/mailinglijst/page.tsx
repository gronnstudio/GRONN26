import type { Metadata } from "next"
import Link from "next/link"
import { T, type Tekst } from "@/components/taal"
import { Opening } from "@/components/wereld/opening"

export const metadata: Metadata = { title: "Mailinglijst", robots: { index: false, follow: false } }

const STAND: Record<string, { titel: Tekst; zin: Tekst }> = {
  aangemeld: {
    titel: { nl: "Je staat erop", en: "You’re on the list" },
    zin: { nl: "Een paar keer per jaar krijg je een bericht over wat er te doen is in tuin en vijver. Afmelden kan altijd, met de link onder elke mail.", en: "A few times a year you’ll get a message about what to do in your garden and pond, in Dutch. You can unsubscribe at any time with the link below each email." },
  },
  verlopen: {
    titel: { nl: "Deze link werkt niet meer", en: "This link no longer works" },
    zin: { nl: "Meld je opnieuw aan onderaan de voorpagina, dan stuur ik je een nieuwe.", en: "Sign up again at the bottom of the home page and I’ll send you a new one." },
  },
  mislukt: {
    titel: { nl: "Dat lukte niet", en: "That didn’t work" },
    zin: { nl: "Probeer de link in je mail over een paar minuten nog eens.", en: "Please try the link in your email again in a few minutes." },
  },
}

// Hier komt iemand uit na een klik op de link in de bevestigingsmail (/api/mailinglijst).
export default async function Mailinglijst({ searchParams }: { searchParams: Promise<{ stand?: string }> }) {
  const s = STAND[(await searchParams).stand ?? ""] ?? STAND.verlopen
  return (
    <>
      <Opening label={{ nl: "Mailinglijst", en: "Mailing list" }} titel={s.titel} zin={<T t={s.zin} />} />
      <div className="wrap mt-[clamp(48px,6vw,96px)]">
        <p className="m-0"><Link href="/" className="lnk"><T t={{ nl: "← Naar de voorpagina", en: "← To the home page" }} /></Link></p>
      </div>
    </>
  )
}
