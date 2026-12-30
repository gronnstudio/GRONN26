"use client"

import { useState, useTransition } from "react"
import { conceptWeg } from "@/app/dashboard/dossier-acties"
import { berichtLink } from "@/lib/crm/overzicht"
import type { Conceptbericht } from "@/lib/crm/werkdag"
import { meld } from "../melding"

/** Een geschreven bericht. Kopiëren of openen kan pas na goedkeuren; versturen doet Nick altijd zelf. `bij`: hij staat al onder een taak. */
export function Concept({ c, bij }: { c: Conceptbericht; bij?: boolean }) {
  const [tekst, setTekst] = useState(c.tekst)
  const [goed, setGoed] = useState(false)
  const [bezig, start] = useTransition()
  const link = berichtLink(c, "Bericht van GRØNN Studio", tekst)
  const klaar = (gebruikt: boolean) => c.bewaard && start(() => conceptWeg(c.klantId!, gebruikt))
  const Vak = bij ? "div" : "li"
  return (
    <Vak id={c.id} className="bericht">
      {!bij && <p><b>{c.naam}</b><br /><span className="dim klein">{c.waarom}</span></p>}
      <textarea
        aria-label={`Bericht voor ${c.naam}`}
        rows={Math.min(9, 1 + tekst.split("\n").reduce((n, r) => n + Math.max(1, Math.ceil(r.length / 46)), 0))}
        value={tekst}
        onChange={(e) => {
          setTekst(e.target.value)
          setGoed(false)
        }}
      />
      <div className="rij">
        <button type="button" className="knop" disabled={goed || !tekst.trim()} onClick={() => setGoed(true)}>{goed ? "Goedgekeurd" : "Goedkeuren"}<span className="weg-uit-beeld">: bericht voor {c.naam}</span></button>
        <button
          type="button"
          className="knop"
          disabled={!goed || bezig}
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(tekst)
              meld("Gekopieerd. Versturen doe je zelf.")
              klaar(true)
            } catch {
              meld("Kopiëren lukte niet. Selecteer de tekst met de hand.")
            }
          }}
        >
          Kopieer
        </button>
        {link && goed && <a href={link.href} className="knop" onClick={() => klaar(true)} {...(link.href.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})}>{link.label === "Stuur appje" ? "Open in WhatsApp" : "Open in mail"}</a>}
        {c.bewaard && <button type="button" className="link" disabled={bezig} onClick={() => klaar(false)}>Weggooien</button>}
      </div>
    </Vak>
  )
}
