import { Kopieer } from "@/components/kopieer"
import { T, type Tekst } from "@/components/taal"
import { BUSINESS } from "@/lib/business"
import { FAMILIE } from "@/lib/familie"

const LINKS: [{ nl: string; en: string }, [string, Tekst][]][] = [
  [{ nl: "Diensten", en: "Services" }, [
    ["/vijvers/aanleggen", { nl: "Vijver aanleggen", en: "Building a pond" }],
    ["/vijvers/renoveren-en-onderhoud", { nl: "Renovatie en onderhoud", en: "Renovation and maintenance" }],
    ["/vijvers/waterval-en-beekloop", { nl: "Waterval en beekloop", en: "Waterfall and stream" }],
    ["/werk", { nl: "Werk", en: "Work" }],
    ["/prijzen", { nl: "Prijzen", en: "Prices" }],
  ]],
  [{ nl: "Studio", en: "Studio" }, [
    ["/over", { nl: "Over mij", en: "About me" }],
    ["/journaal", { nl: "Journaal", en: "Journal" }],
    ["/shop", "Shop"],
    ["/tuinen/cadeaubon", { nl: "Cadeaubon", en: "Gift card" }],
    ["/faq", { nl: "Veelgestelde vragen", en: "FAQ" }],
  ]],
  [{ nl: "Volgen", en: "Follow" }, [
    [BUSINESS.instagram, "Instagram"],
    [BUSINESS.linkedin, "LinkedIn"],
    [BUSINESS.whatsapp, "WhatsApp"],
    ...FAMILIE.map((f): [string, Tekst] => [f.href, f.naam]),
  ]],
  [{ nl: "Service", en: "Service" }, [
    ["/kennismaken", { nl: "Kennismaken", en: "Get in touch" }],
    ["/privacy", "Privacy"],
    ["/voorwaarden", { nl: "Voorwaarden", en: "Terms" }],
    ["/herroeping", { nl: "Herroeping", en: "Withdrawal" }],
    ["/dashboard", "Dashboard"],
  ]],
]

// De voet van de nieuwe site, voor de pagina's die hier blijven draaien. Zelfde
// inhoud en beeld als de voet in gronnstudio/G27, zonder de mailinglijst.
export function G27Voet() {
  return (
    <footer className="ls ls-voet g-voet">
      <div className="ls-raster">
        <h2 className="ls-display g-stip"><T t={{ nl: "Vertel wat je buiten wilt", en: "Tell me what you want outside" }} /></h2>
        <div className="g-voet-rij">
          <div className="g-voet-contact">
            <a href={BUSINESS.phoneHref} className="tabular-nums">{BUSINESS.phone}</a>
            <a href={BUSINESS.emailHref}>{BUSINESS.email}</a>
            <span><T t={{ nl: "Stein en omgeving", en: "Stein and surroundings" }} /></span>
          </div>
          <div className="g-voet-gegevens">
            <Kopieer label="Naam" waarde={BUSINESS.name} kaal />
            <Kopieer label="KVK" waarde={BUSINESS.kvk} kaal />
            <Kopieer label="Btw" waarde={BUSINESS.btw} kaal />
          </div>
        </div>
        <nav className="g-voet-meer" aria-label="Alle pagina’s">
          {LINKS.map(([kop, rij]) => (
            <div key={kop.nl}>
              <p><T t={kop} /></p>
              {rij.map(([href, naam]) => <a key={href} href={href} rel={href === "/dashboard" ? "nofollow" : undefined}><T t={naam} /></a>)}
            </div>
          ))}
        </nav>
        <div className="g-voet-naam" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/g27/img/wit.svg" alt="" width={784} height={167} loading="lazy" />
          <i />
        </div>
      </div>
    </footer>
  )
}
