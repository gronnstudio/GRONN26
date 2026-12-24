"use client"

import { usePathname, useRouter } from "next/navigation"
import { useRef } from "react"

/** Het paneel aan de zijkant. Open zolang ?dossier= in het adres staat, dus terug sluit hem ook. */
export function Lade({ naam, children }: { naam: string; children: React.ReactNode }) {
  const router = useRouter()
  const pad = usePathname()
  const doos = useRef<HTMLDialogElement | null>(null)
  return (
    <dialog
      ref={(d) => {
        doos.current = d
        if (d && !d.open) d.showModal()
      }}
      aria-label={`Dossier van ${naam}`}
      className="lade"
      onClose={(e) => e.target === e.currentTarget && router.push(pad, { scroll: false })}
      onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
    >
      <div>
        <button type="button" className="knop dicht" onClick={() => doos.current?.close()}>Sluiten</button>
        {children}
      </div>
    </dialog>
  )
}
