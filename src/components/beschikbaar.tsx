import { TelLink } from "@/components/handoff/klant"
import { T } from "@/components/taal"
import { BUSINESS } from "@/lib/business"
import type { L } from "@/lib/i18n"

// Beschikbaarheid (Nick, 6 dec 2026, na Dan Hoye's "Out of sight, out of
// work": zeg dat je beschikbaar bent). Eén pil met een zacht kloppend groen
// lampje; groen is hier Nicks bewuste uitzondering op het palet, alleen voor
// dit lampje. Pas de tekst hieronder aan als de agenda vol raakt; zet OPEN op
// false en de pil verdwijnt overal.
const OPEN = true
const WANNEER: L = { nl: "voorjaar 2027", en: "spring 2027" }

const BERICHT = encodeURIComponent("Hoi Nick, ik zag op je website dat je open staat voor nieuwe projecten.")

export function Beschikbaar({ plek, className = "" }: { plek: string; className?: string }) {
  if (!OPEN) return null
  return (
    <TelLink href={`${BUSINESS.whatsapp}?text=${BERICHT}`} gebeurtenis="cta_whatsapp" plek={`beschikbaar-${plek}`} className={`beschikbaar ${className}`}>
      <span className="beschikbaar-lampje" aria-hidden />
      <span>
        <T t={{ nl: "Open voor nieuwe projecten", en: "Open for new projects" }} />
        <span className="beschikbaar-planning"> · <span className="beschikbaar-nu"><T t={{ nl: "Nu plannen: ", en: "Now booking: " }} /></span><T t={WANNEER} /></span>
      </span>
    </TelLink>
  )
}
