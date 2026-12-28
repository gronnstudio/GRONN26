import Link from "next/link"
import { Kopieer } from "@/components/kopieer"
import { T } from "@/components/taal"
import { BUSINESS } from "@/lib/business"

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
          <div className="g-voet-links">
            <a href={BUSINESS.instagram}>Instagram</a>
            <a href={BUSINESS.linkedin}>LinkedIn</a>
            <Link href="/privacy">Privacy</Link>
            <Link href="/voorwaarden"><T t={{ nl: "Voorwaarden", en: "Terms" }} /></Link>
          </div>
        </div>
        <div className="g-voet-naam" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/g27/img/wit.svg" alt="" width={784} height={167} loading="lazy" />
          <i />
        </div>
      </div>
    </footer>
  )
}
