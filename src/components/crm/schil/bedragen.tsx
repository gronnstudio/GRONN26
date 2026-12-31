"use client"

import { useEffect, useState } from "react"
import { BEDRAGEN_DICHT } from "@/lib/crm/navigatie"

// Bedragen verbergen als er iemand meekijkt (Nick, 31 dec 2026). Eén plek voor het hele dashboard:
// elk bedrag in de tekst krijgt een markering die de cijfers afdekt, dus ook in schermen die later
// bijkomen. De tekst zelf verandert niet; printen en de PDF voor de klant blijven gewoon kloppen.
// Het koekje heeft geen einddatum: na het afsluiten van de browser of uitloggen staat alles weer open.
const CIJFERS = String.raw`-?\d(?:[\d.,]*\d)?`
const BEDRAG = new RegExp(String.raw`€\s*${CIJFERS}|${CIJFERS}\s*euro\b`, "gi")
const GELDVELD = /prijs|inkoop|tarief|bedrag|betaald|waarde|euro/i

function dekAf() {
  const stukken: Range[] = []
  const markeren = "highlights" in CSS
  document.querySelectorAll("[data-geld]").forEach((el) => el.removeAttribute("data-geld"))
  const loop = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  while (loop.nextNode()) {
    const tekst = loop.currentNode as Text
    if (!/€|euro/i.test(tekst.data) || /^(SCRIPT|STYLE|OPTION|TEXTAREA)$/.test(tekst.parentElement?.tagName ?? "")) continue
    for (const m of tekst.data.matchAll(BEDRAG)) {
      // Een oudere browser kent geen markeringen: dan gaat de hele zin dicht.
      if (!markeren) tekst.parentElement?.setAttribute("data-geld", "")
      else {
        const r = document.createRange()
        r.setStart(tekst, m.index)
        r.setEnd(tekst, m.index + m[0].length)
        stukken.push(r)
      }
    }
  }
  // In een veld werkt een markering niet: dat veld gaat dicht tot je erin staat.
  document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>("input, textarea, select").forEach((v) => {
    const tekst = v instanceof HTMLSelectElement ? [...v.options].map((o) => o.text).join(" ") : v.value
    const geld = tekst.search(BEDRAG) >= 0 || (v.inputMode === "decimal" && GELDVELD.test(v.labels?.[0]?.textContent ?? ""))
    if (geld) v.setAttribute("data-geld", "")
  })
  if (markeren) CSS.highlights.set("bedrag", new Highlight(...stukken))
}

const staatDicht = () => document.cookie.split("; ").includes(`${BEDRAGEN_DICHT}=1`)

export function BedragenKnop({ begin }: { begin: boolean }) {
  const [dicht, setDicht] = useState(begin)

  // Een ander tabblad volgt zodra je ernaartoe gaat.
  useEffect(() => {
    const kijk = () => setDicht(staatDicht())
    document.addEventListener("visibilitychange", kijk)
    return () => document.removeEventListener("visibilitychange", kijk)
  }, [])

  useEffect(() => {
    if (!dicht) return
    const schil = document.querySelector<HTMLElement>(".crm-nieuw")
    dekAf()
    schil?.setAttribute("data-afgedekt", "")
    const wacht = new MutationObserver(dekAf)
    wacht.observe(document.body, { childList: true, subtree: true, characterData: true })
    document.addEventListener("input", dekAf)
    return () => {
      wacht.disconnect()
      document.removeEventListener("input", dekAf)
      schil?.removeAttribute("data-afgedekt")
      if ("highlights" in CSS) CSS.highlights.delete("bedrag")
      document.querySelectorAll("[data-geld]").forEach((el) => el.removeAttribute("data-geld"))
    }
  }, [dicht])

  const wissel = () => {
    document.cookie = `${BEDRAGEN_DICHT}=${dicht ? "; max-age=0" : "1"}; path=/dashboard; samesite=lax`
    setDicht(!dicht)
  }

  return (
    <>
      {/* Tot de bedragen afgedekt zijn, blijft de pagina leeg: ook bij het laden geen flits. */}
      {dicht && <style>{`.crm-nieuw:not([data-afgedekt]) :is(.blad > :not(.kopbalk), .greun) { visibility: hidden; }`}</style>}
      <button type="button" onClick={wissel} aria-label={dicht ? "Bedragen tonen" : "Bedragen verbergen"} title={dicht ? "Bedragen tonen" : "Bedragen verbergen"} className="rand bedragen">
        <svg viewBox="0 0 24 24" aria-hidden><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z" />{!dicht && <path d="M4 4l16 16" />}</svg>
        <span className="lang">{dicht ? "Bedragen tonen" : "Bedragen verbergen"}</span>
        <span className="smal" aria-hidden>€</span>
      </button>
    </>
  )
}
