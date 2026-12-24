"use client"

import { useRouter } from "next/navigation"
import { onthoud } from "./weergave"

/** Welk seizoen het overzicht laat zien. Staat in een koekje, zodat de server het ook weet. */
export function SeizoenKeuze({ keuzes, nu, className }: { keuzes: string[]; nu: string; className?: string }) {
  const router = useRouter()
  return (
    <select
      aria-label="Seizoen"
      className={`seizoen ${className ?? ""}`}
      value={nu}
      onChange={(e) => {
        onthoud("crm-seizoen", e.target.value)
        router.refresh()
      }}
    >
      {keuzes.map((s) => <option key={s}>{s}</option>)}
    </select>
  )
}
