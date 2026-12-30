import { spraakAan } from "@/lib/crm/spraakpoort"
import type { Metadata } from "next"
import { cookies, headers } from "next/headers"
import { geistMono as mono, montserrat, syne } from "@/fonts"
import { Schil } from "@/components/crm/schil/schil"
import type { Treffer } from "@/components/crm/zoekvenster"
import { leesCatalogus } from "@/lib/beheer/catalogus"
import { isEigen } from "@/lib/crm/catalogus"
import { leesKlanten } from "@/lib/beheer/klanten"
import { GROEPEN as LEVERANCIERS } from "@/lib/beheer/leveranciers"
import { leesStand } from "@/lib/beheer/stand"
import { leesTeksten } from "@/lib/beheer/teksten"
import { isOnderhoud } from "@/lib/crm/agenda"
import { gekozenSeizoen, isDoorlichting, seizoenen } from "@/lib/crm/dossier"
import { LOPEND, geldOverzicht, vandaagNL } from "@/lib/crm/overzicht"
import { conceptenVan, dagtaken } from "@/lib/crm/werkdag"

// Het bedrijfssysteem achter de login (vervangt sinds 29 okt 2026 het oude
// Jarvis-dashboard). src/proxy.ts laat hier alleen de eigenaar in; elke
// actie controleert dat nog een keer (eisEigenaar).
//
// De letters staan hier nog een keer op de schil: Layout Tuinplan (html.plan)
// zet op de site andere letters, het systeem houdt Syne en Montserrat. Geist
// Mono is voor bedragen, maten en tijden (masterprompt CRM).

export const metadata: Metadata = {
  title: { absolute: "GRØNN Studio · Systeem", template: "%s · GRØNN Studio" },
  robots: { index: false, follow: false },
}
export const dynamic = "force-dynamic"

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [klanten, catalogus, stand, teksten, koek, h] = await Promise.all([leesKlanten(), leesCatalogus(), leesStand(), leesTeksten(), cookies(), headers()])
  const nu = vandaagNL()

  // Wat het zoekvenster kan vinden. Bewust zonder telefoon, e-mail of adres.
  const index: Treffer[] = [
    ...klanten.map((k) => ({ groep: "Klanten", titel: k.naam, sub: [k.fase, k.wat, k.plaats, k.bedrijf, ...k.tags].filter(Boolean).join(", "), href: `/dashboard/klanten/${k.id}` })),
    ...klanten.flatMap((k) => k.tuinen.map((t) => ({ groep: "Tuinen", titel: t.naam, sub: k.naam, href: `/dashboard/klanten/${k.id}/tuin/${t.id}` }))),
    ...klanten.flatMap((k) => k.calculaties.map((c) => ({ groep: "Calculaties", titel: c.titel, sub: k.naam, href: `/dashboard/klanten/${k.id}/calculatie/${c.id}` }))),
    ...klanten.flatMap((k) => k.ontwerpen.map((o) => ({ groep: "Ontwerpen", titel: o.naam, sub: k.naam, href: `/dashboard/klanten/${k.id}?tab=ontwerpen` }))),
    ...klanten.flatMap((k) => k.stukken.map((s) => ({ groep: "Offertes en facturen", titel: s.nummer, sub: `${s.soort}, ${k.naam}`, href: `/dashboard/klanten/${k.id}?tab=stukken` }))),
    // Alleen eigen items: de duizenden regels uit prijslijsten zoek je op de catalogus zelf.
    ...catalogus.filter(isEigen).map((i) => ({ groep: "Catalogus", titel: i.naam, sub: [i.leverancier, i.eenheid].filter(Boolean).join(", "), href: `/dashboard/catalogus?q=${encodeURIComponent(i.naam)}` })),
    ...LEVERANCIERS.flatMap((g) => g.leveranciers.map((l) => ({ groep: "Leveranciers", titel: l.naam, sub: `${g.naam}, ${l.wat}`, href: `/dashboard/leveranciers?tab=${l.contact || l.links || l.notities ? "vast" : g.id}` }))),
  ]
  const geld = geldOverzicht(klanten, nu)
  const tellers = {
    aanvragen: stand.aanvragen.filter((a) => !a.klaar).length,
    doorlichtingen: klanten.filter(isDoorlichting).length,
    offertes: geld.offertesOpen.length,
    facturen: geld.teLaat.length,
    projecten: klanten.filter((k) => LOPEND.includes(k.fase)).length,
    onderhoud: klanten.filter(isOnderhoud).length,
    concepten: conceptenVan(klanten, dagtaken(klanten, stand, nu, teksten.review)).length,
  }
  const keuzes = seizoenen(nu)

  return (
    <div data-links className={`${syne.variable} ${montserrat.variable} ${mono.variable}`}>
      <Schil
        index={index}
        tellers={tellers}
        // In een kader van /dashboard/naast: alleen het scherm zelf, zonder menu.
        ingebed={h.get("sec-fetch-dest") === "iframe"}
        spraak={spraakAan()}
        smal={koek.get("crm-smal")?.value === "1"}
        seizoenen={keuzes}
        seizoen={gekozenSeizoen(keuzes, koek.get("crm-seizoen")?.value)}
      >
        {children}
      </Schil>
    </div>
  )
}
