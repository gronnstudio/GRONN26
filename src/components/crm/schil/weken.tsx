import Link from "next/link"
import type { Klusdag } from "@/lib/crm/agenda"
import { planbord } from "@/lib/crm/planbord"

const dag = (d: string) => new Date(`${d}T12:00Z`).toLocaleDateString("nl-NL", { day: "numeric", month: "short", timeZone: "UTC" })

/** De komende twaalf weken: per week hoe vol hij zit en aan welke klussen je werkt. */
export function Weken({ klus, nu }: { klus: Klusdag[]; nu: string }) {
  const bord = planbord(klus, nu, 12)
  return (
    <ul className="lijst weken" style={{ marginTop: 22 }}>
      {bord.weken.map((w, i) => {
        const hier = bord.rijen.filter((r) => r.dagen[i] > 0)
        const vol = hier.reduce((t, r) => t + r.dagen[i], 0)
        return (
          <li key={w.maandag}>
            <span><b>{i === 0 ? "Deze week" : i === 1 ? "Volgende week" : `Vanaf ${dag(w.maandag)}`}</b><span className="dim klein">Week {w.week}</span></span>
            <span className="weekbalk" style={{ "--dagen": Math.max(5, vol) } as React.CSSProperties}>
              {hier.map((r) => (
                <Link key={r.href} href={r.href} title={r.fasen.join(", ")} style={{ gridColumn: `span ${r.dagen[i]}`, "--kleur": r.kleur } as React.CSSProperties}><span>{r.wie}<span className="dim">, {r.dagen[i]} {r.dagen[i] === 1 ? "dag" : "dagen"}</span></span></Link>
              ))}
            </span>
            <span className={vol > 5 ? "rood" : "dim"}>{vol > 5 ? `${vol} dagen, te vol` : vol === 5 ? "Vol" : `${5 - vol} vrij`}</span>
          </li>
        )
      })}
    </ul>
  )
}
