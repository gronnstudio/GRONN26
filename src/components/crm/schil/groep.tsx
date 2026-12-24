import { PLANTGROEP_ICONEN, vlakken, type PlantgroepSlug } from "@/lib/iconen"

/** Het merkicoon van een plantgroep: kwartcirkels op vier bij vier, vaste kleuren in licht en donker. */
export function GroepIcoon({ groep }: { groep: PlantgroepSlug | "" }) {
  if (!groep) return null
  const g = PLANTGROEP_ICONEN[groep]
  return (
    <svg viewBox="-.75 -.75 5.5 5.5" aria-hidden className="groepicoon">
      <path fill={g.grond} d="M-.75-.75h5.5v5.5h-5.5z" />
      {vlakken(g.vormen, g.inkt, g.tint).map((v, i) => <path key={i} fill={v.kleur} d={v.d} />)}
    </svg>
  )
}
