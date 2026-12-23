"use client"

import { NIEUW_KOEKJE } from "@/lib/crm/nieuw-dashboard"

/** Koekje weg en de pagina helemaal opnieuw: dan staat het oude menu er weer. */
export function NaarOud() {
  return (
    <button
      type="button"
      className="knop"
      onClick={() => {
        document.cookie = `${NIEUW_KOEKJE}=; path=/dashboard; max-age=0`
        // Bewust een volledige herlading: het menu wordt op de server gekozen.
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        location.assign("/dashboard")
      }}
    >
      Terug naar het oude dashboard
    </button>
  )
}
