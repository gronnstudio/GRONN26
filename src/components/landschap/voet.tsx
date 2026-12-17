"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { T } from "@/components/taal"
import { Pijl } from "@/components/pijl"
import { Kopieer } from "@/components/kopieer"
import { FAMILIE } from "@/lib/familie"
import { TelLink } from "@/components/handoff/klant"
import { BUSINESS } from "@/lib/business"
import type { L } from "@/lib/i18n"
import "./vergelijk.css"

// ContactInvitation en SiteFooter uit de bouwbrief (§10, beelden 12 en 23):
// één donker slot onderaan elke pagina met één hoofdactie naar de bestaande
// intake, de bestaande contactgegevens uit business.ts en daaronder de
// secundaire en juridische links. Geen adres (eigenaar, 11 nov 2026). Op de
// pagina's die zelf het formulier zijn staat alleen de voet.
const ZONDER_UITNODIGING = ["/kennismaken", "/start-een-project"]

// De links in drie groepen met een kop, zodat je ziet wat bij elkaar hoort
// (eigenaar, 7 dec 2026: "footer is erg rommelig").
const GROEPEN: [L, [string, L][]][] = [
  [{ nl: "Diensten", en: "Services" }, [["/werk#vijvers", { nl: "Vijvers", en: "Ponds" }], ["/werk#tuinen", { nl: "Tuinen", en: "Gardens" }], ["/tuinen/borderpakketten", { nl: "Zelf aan de slag", en: "Do it yourself" }], ["/prijzen", { nl: "Prijzen", en: "Prices" }], ["/werk", { nl: "Werk", en: "Work" }]]],
  [{ nl: "Studio", en: "Studio" }, [["/over", { nl: "Over de studio", en: "About the studio" }], ["/journaal", { nl: "Journaal", en: "Journal" }], ["/faq", { nl: "Vragen", en: "Questions" }], ["/shop", { nl: "Shop", en: "Shop" }], ["/kennismaken", { nl: "Contact", en: "Contact" }]]],
  [{ nl: "Juridisch", en: "Legal" }, [["/privacy", { nl: "Privacy", en: "Privacy" }], ["/voorwaarden", { nl: "Voorwaarden", en: "Terms" }], ["/herroeping", { nl: "Herroeping", en: "Withdrawal" }], ["/colofon", { nl: "Colofon", en: "Colophon" }], ["/merk", { nl: "Merk", en: "Brand" }]]],
]

export function SiteVoet() {
  const pad = usePathname() ?? "/"
  const uitnodiging = !ZONDER_UITNODIGING.some((p) => pad === p || pad.startsWith(p + "/"))
  return (
    <footer className="ls ls-voet">
      {uitnodiging ? (
        <section className="ls-raster ls-uitnodiging" aria-labelledby="ls-uitnodiging">
          <p className="ls-label"><T t={{ nl: "Kennismaken", en: "Get in touch" }} /></p>
          <h2 id="ls-uitnodiging" className="ls-display"><T t={{ nl: "Vertel wat je buiten wilt.", en: "Tell me what you want outside." }} /></h2>
          <div className="ls-knoppen">
            <TelLink href="/kennismaken" gebeurtenis="cta_kennismaken" plek="slot" className="ls-knop ls-knop-actie">
              <T t={{ nl: "Kennismaken", en: "Get in touch" }} /> <Pijl richting="ne" />
            </TelLink>
            <a href={BUSINESS.whatsapp} className="ls-knop ls-knop-lijn">WhatsApp</a>
          </div>
        </section>
      ) : null}

      {/* vier dunne kolommen onder één lijn (Nick koos footer A, 17 dec 2026) */}
      <nav className="ls-raster ls-voet-links" aria-label="Footer">
        {GROEPEN.map(([kop, links], g) => (
          <div key={kop.nl}>
            <p className="ls-label"><T t={kop} /></p>
            <ul>
              {links.map(([href, naam]) => (
                <li key={href}><Link href={href}><T t={naam} /></Link></li>
              ))}
              {g === 1 ? FAMILIE.map((f) => <li key={f.id}><a href={f.href}>{f.naam} <Pijl richting="ne" /></a></li>) : null}
            </ul>
          </div>
        )).flatMap((kolom, g) => g === 2 ? [(
          <div key="contact">
            <p className="ls-label">Contact</p>
            <ul>
              <li><a href={BUSINESS.whatsapp}>WhatsApp</a></li>
              <li><a href={BUSINESS.emailHref}>{BUSINESS.email}</a></li>
              <li><a href={BUSINESS.phoneHref} className="tabular-nums">{BUSINESS.phone}</a></li>
              <li><a href={BUSINESS.instagram}>Instagram</a></li>
              <li><a href={BUSINESS.linkedin}>LinkedIn</a></li>
            </ul>
          </div>
        ), kolom] : [kolom])}
      </nav>

      <div className="ls-raster ls-voet-onder">
        <p className="ls-annotatie">© {new Date().getFullYear()} {BUSINESS.name} · <T t={{ nl: "Stein en omgeving", en: "Stein and surroundings" }} /></p>
        <div className="ls-voet-kopie">
          <Kopieer label="KVK" waarde={BUSINESS.kvk} kaal />
          <Kopieer label="BTW" waarde={BUSINESS.btw} kaal />
          <a href="/dashboard" rel="nofollow" className="ls-voet-login">Dashboard</a>
          {/* de Instagram-weekbrief, ook achter de login (eigenaar, 13 dec 2026) */}
          <a href="/dashboard/instagram" rel="nofollow" className="ls-voet-login">Instagram</a>
        </div>
      </div>
      {/* het woordmerk groot onderaan, onderrand afgesneden; het bestaande merk, nooit nagetekend */}
      <div className="ls-voet-merk" aria-hidden>
        <img className="ls-voet-merk-licht" src="/brand/woordmerk-primair-antraciet.svg" alt="" />
        <img className="ls-voet-merk-donker" src="/brand/woordmerk-primair.svg" alt="" />
      </div>
    </footer>
  )
}
