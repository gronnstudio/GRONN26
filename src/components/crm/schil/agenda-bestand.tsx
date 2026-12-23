"use client"

import { agendaBestand } from "@/lib/crm/project"

/** De hele agenda als één bestand, voor wie geen koppeling wil. */
export function AgendaBestand({ items }: { items: Parameters<typeof agendaBestand>[0] }) {
  if (!items.length) return null
  return (
    <button
      type="button"
      className="link"
      onClick={() => {
        const a = document.createElement("a")
        a.href = URL.createObjectURL(new Blob([agendaBestand(items)], { type: "text/calendar" }))
        a.download = "Planning GRØNN.ics"
        a.click()
        URL.revokeObjectURL(a.href)
      }}
    >
      Downloaden als bestand
    </button>
  )
}
