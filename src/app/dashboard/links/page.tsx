import type { Metadata } from "next"
import Link from "next/link"
import { Deel, Kop } from "@/components/crm/schil/delen"
import { EIGEN_PAGINAS, KOPPELINGEN } from "@/lib/beheer/data"
import { VAST } from "@/lib/beheer/leveranciers"

export const metadata: Metadata = { title: "Links" }

function Lijst({ items }: { items: readonly { naam: string; uitleg: string; href: string }[] }) {
  return (
    <ul className="lijst">
      {items.map((k) => (
        <li key={k.naam + k.href}><a href={k.href} className="linkregel" {...(k.href.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})}><b>{k.naam}</b><span className="dim">{k.uitleg}</span></a></li>
      ))}
    </ul>
  )
}

export default function Links() {
  return (
    <main className="nc">
      <Kop titel="Links" />
      <div className="kolommen">
        <Deel titel="Wat je gebruikt"><Lijst items={KOPPELINGEN} /></Deel>
        <Deel titel="Je eigen pagina's"><Lijst items={EIGEN_PAGINAS} /></Deel>
        <Deel titel="Leveranciers" rechts={<Link href="/dashboard/leveranciers" className="link">Alle leveranciers</Link>}>
          <Lijst items={VAST.flatMap((l) => (l.links ?? []).map((k) => ({ naam: l.naam, uitleg: k.tekst, href: k.href })))} />
        </Deel>
      </div>
    </main>
  )
}
