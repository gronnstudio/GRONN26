"use client"

import { track } from "@vercel/analytics"
import { BUSINESS } from "@/lib/business"
import { useTaal } from "@/components/taal-klant"
import "./sneltoetsen.css"

// Links midden aan de rand: Instagram, LinkedIn en daaronder WhatsApp, als
// ronde knoppen zonder tekst, elk in de eigen merkkleur (eigenaar, 13 dec 2026).
// Sneltoetsen en Weergave staan er in huisstijl onder; zie sneltoetsen.css.
// Verving het Earth-flapje; Earth staat in de voet onder Familie en in het
// menu. Alleen met muis of trackpad op een breed scherm, net als Sneltoetsen;
// op de telefoon staan dezelfde links in de voet.
export function ZijKnoppen() {
  const en = useTaal() === "en"
  return (
    <nav aria-label={en ? "Social" : "Sociaal"} className="zij-knoppen">
      <a href={BUSINESS.instagram} className="rand-knop zij-knop zij-insta" aria-label="Instagram" title="Instagram">
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.3" cy="6.7" r="1" fill="currentColor" stroke="none" /></svg>
      </a>
      <a href={BUSINESS.linkedin} className="rand-knop zij-knop zij-linkedin" aria-label="LinkedIn" title="LinkedIn">
        <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden fill="currentColor"><path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9.5h4V21H3zM9.5 9.5h3.8v1.6h.06c.53-1 1.83-2.06 3.77-2.06 4.03 0 4.77 2.65 4.77 6.1V21h-4v-5.2c0-1.24-.02-2.84-1.73-2.84-1.73 0-2 1.35-2 2.75V21h-4z" /></svg>
      </a>
      <a href={BUSINESS.whatsapp} className="rand-knop zij-knop zij-whatsapp" aria-label="WhatsApp" title="WhatsApp" onClick={() => track("cta_whatsapp", { plek: "zijkant" })}>
        <svg viewBox="0 0 24 24" width="19" height="19" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
          <path d="M12 3.2a8.8 8.8 0 0 0-7.6 13.2L3.2 20.8l4.5-1.1A8.8 8.8 0 1 0 12 3.2Z" />
          <path d="M9.1 8.2c-.5.3-.8.9-.7 1.5.4 2.6 2.4 4.6 5 5 .6.1 1.2-.2 1.5-.7l.5-.9-2-1-.9.9a5.6 5.6 0 0 1-2.4-2.4l.9-.9-1-2-.9.5Z" fill="currentColor" stroke="none" />
        </svg>
      </a>
    </nav>
  )
}
