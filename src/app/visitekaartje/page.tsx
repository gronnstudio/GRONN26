import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import { Pijl } from "@/components/pijl"
import { BUSINESS } from "@/lib/business"
import { VCARD_PAD } from "@/lib/vcard"
import "@/components/landschap/landschap.css"

// Het digitale visitekaartje (Nick, 11 dec 2026): één link die hij via WhatsApp deelt na een
// kennismaking. In WhatsApp toont de link Nicks foto en naam; op de pagina zet één knop hem in je
// contacten. Geen straat of postcode, alleen "Stein en omgeving".
const naam = `${BUSINESS.owner.given} ${BUSINESS.owner.family}`
const zin = `Vijvers en natuurlijke tuinen in ${BUSINESS.address.area}.`

export const metadata: Metadata = {
  title: { absolute: `${naam} · ${BUSINESS.name}` },
  description: `${zin} Tik om me in je contacten te zetten.`,
  openGraph: {
    type: "profile",
    locale: "nl_NL",
    siteName: BUSINESS.name,
    title: `${naam} · ${BUSINESS.name}`,
    description: `${zin} Tik om me in je contacten te zetten.`,
    images: [{ url: "/nick/contactfoto.jpg", width: 400, height: 400, alt: naam }],
  },
  twitter: { card: "summary" },
}

const rij = "flex min-h-[56px] items-center justify-between gap-4 border-b border-lijn py-3"

export default function Visitekaartje() {
  const site = "gronn.studio"
  return (
    <div className="ls">
      <div className="ls-raster pt-[clamp(32px,8vw,96px)] pb-[clamp(48px,8vw,120px)]">
        <div className="mx-auto max-w-[520px]">
          <Image src="/nick/contactfoto.jpg" alt={naam} width={120} height={120} priority className="size-[120px] rounded-full object-cover" />
          <h1 className="m-0 mt-6 font-[family-name:var(--font-syne)] text-[clamp(36px,8vw,56px)] leading-[1.05] font-bold tracking-[-0.02em]">{naam}</h1>
          <p className="m-0 mt-3 text-[18px] leading-[1.5] text-gedempt">{BUSINESS.name}. {zin}</p>
          <a href={VCARD_PAD} className="ls-knop ls-knop-actie mt-8 w-full sm:w-auto">
            Zet in je contacten <Pijl richting="s" />
          </a>
          <ul className="m-0 mt-10 list-none border-t border-lijn p-0">
            <li><a href={BUSINESS.whatsapp} className={rij}><span className="text-gedempt">WhatsApp</span><span className="inline-flex items-center gap-2">{BUSINESS.phone} <Pijl /></span></a></li>
            <li><a href={BUSINESS.emailHref} className={rij}><span className="text-gedempt">Mail</span><span className="inline-flex items-center gap-2">{BUSINESS.email} <Pijl /></span></a></li>
            <li><Link href="/" className={rij}><span className="text-gedempt">Website</span><span className="inline-flex items-center gap-2">{site} <Pijl /></span></Link></li>
            <li><a href={BUSINESS.instagram} className={rij}><span className="text-gedempt">Instagram</span><span className="inline-flex items-center gap-2">@gronn.studio <Pijl /></span></a></li>
          </ul>
        </div>
      </div>
    </div>
  )
}
