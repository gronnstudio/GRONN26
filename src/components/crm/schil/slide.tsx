"use client"

import { meld } from "../melding"

/** Bewaart een beeld op de telefoon via het deelmenu; een gewone download opent op iOS het bestand
    in hetzelfde tabblad, zonder weg terug. Zonder deelmenu (computer) gewoon downloaden. */
export function BeeldBewaren({ src, naam, children }: { src: string; naam: string; children: React.ReactNode }) {
  return (
    <button
      type="button"
      className="link"
      onClick={async () => {
        const blob = await (await fetch(src)).blob()
        const bestand = new File([blob], naam, { type: blob.type })
        if (navigator.canShare?.({ files: [bestand] })) return void (await navigator.share({ files: [bestand] }).catch(() => {}))
        const a = document.createElement("a")
        a.href = URL.createObjectURL(blob)
        a.download = naam
        a.click()
        URL.revokeObjectURL(a.href)
      }}
    >
      {children}
    </button>
  )
}

export function TekstKopieren({ tekst, children }: { tekst: string; children: React.ReactNode }) {
  return (
    <button type="button" className="knop vol" onClick={async () => { await navigator.clipboard.writeText(tekst); meld("Tekst gekopieerd") }}>{children}</button>
  )
}
