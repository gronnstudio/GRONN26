"use client"

import { useEffect } from "react"
import { usePathname } from "next/navigation"
import "./beleving.css"

// Tekstbeweging op de voorpagina: grote zinnen kleuren woord voor woord in.
// Bij minder beweging staat alles stil. Koppen bewegen niet meer (Nick, 11 dec
// 2026: "vind de animatie van heading ook niet mooi"). De 3D-objecten van 8 dec (lelie, druppel, blad,
// steen) zijn weg (Nick, 11 dec 2026: "de objecten doen allemaal afbreuk").

// Tekst kleurt in terwijl je scrolt: van half grijs naar vol, regel voor regel
// (Nick, 11 dec 2026 op de voorpagina; 15 dec 2026 sitebreed: "Deze animatie
// op hele webpagina toepassen", naar Uncode about-lab). Sinds 15 dec doet CSS
// het werk (view-timeline in beleving.css); dit stukje zoekt alleen de
// alinea's en zet er één inline span omheen, want een achtergrond met
// background-clip: text loopt alleen over regels door op een inline element.
// Elke lopende alinea in .ls telt, behalve in kaarten, lijsten, knoppen,
// formulieren, beeld en de opening over een foto. Browsers zonder
// scroll-timeline en "minder beweging" tonen gewoon de tekst.
const NIET = "li, a, button, label, form, figure, figcaption, nav, footer, header, table, dialog, summary, .ca-opening, .ro, .ls-hero, [data-links], .ls-kaart, .ca-stuk, .ca-prijs-rij, .ls-film, .ink-uit"

export function Inkleur() {
  const pad = usePathname()
  useEffect(() => {
    const id = setTimeout(() => {
      // ook de koppen vullen zich (Nick, 17 dec 2026: "tekst invulling op de hele webpagina");
      // de schakelaar en Wat verandert er vullen hun kop al woord voor woord
      document.querySelectorAll<HTMLElement>("main .ls p, main .ls .ls-inkleur, main .ls h2, main .ls h3").forEach((p) => {
        if (p.dataset.inkleur || p.closest(NIET) || p.closest(".sk, .vs, .sr-only")) return
        // alleen zichtbare lopende tekst: geen labels in kapitalen, geen korte regels
        const st = getComputedStyle(p), kop = /^H[23]$/.test(p.tagName)
        if (p.innerText.trim().length < (kop ? 8 : 60) || st.textTransform === "uppercase" || parseFloat(st.fontSize) < 15) return
        if (p.querySelector("input, button, select, textarea, img")) return
        const r = document.createElement("span")
        r.className = "ink-r"
        r.append(...p.childNodes)
        p.append(r)
        p.dataset.inkleur = "1"
        p.classList.add("ls-inkleur")
      })
    }, 60)
    return () => clearTimeout(id)
  }, [pad])
  return null
}
