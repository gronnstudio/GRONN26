"use client"

import { T, kies } from "@/components/taal"
import { useTaal } from "@/components/taal-klant"
import { MAX_ANTWOORD, MOODBOARD_VRAGEN, type Antwoorden } from "@/lib/data/moodboard-vragen"

// De vragen liggen als kaarten op het canvas, boven de foto's en notities. De
// plek staat vast en wordt niet bewaard: alleen de antwoorden horen bij het bord.

const B = 340
const H = 300
const TUSSEN = 24
const RIJEN = 3

type Vak = { x: number; y: number; b: number; h: number }

const { groepen, kaarten, vak } = (() => {
  const top = -200 - RIJEN * (H + TUSSEN)
  const groepen: { x: number; y: number; kop: (typeof MOODBOARD_VRAGEN)[number]["kop"] }[] = []
  const kaarten: (Vak & (typeof MOODBOARD_VRAGEN)[number]["vragen"][number])[] = []
  let x = 0
  for (const g of MOODBOARD_VRAGEN) {
    groepen.push({ x, y: top - 100, kop: g.kop })
    g.vragen.forEach((v, i) => kaarten.push({ ...v, x: x + Math.floor(i / RIJEN) * (B + TUSSEN), y: top + (i % RIJEN) * (H + TUSSEN), b: B, h: H }))
    x += Math.ceil(g.vragen.length / RIJEN) * (B + TUSSEN) + 72
  }
  return { groepen, kaarten, vak: { x: 0, y: top - 100, b: x - 72 - TUSSEN, h: 100 + RIJEN * (H + TUSSEN) - TUSSEN } satisfies Vak }
})()

export const AANTAL = kaarten.length
export const ALLE_VRAGEN: Vak = vak
export const kaartVak = (i: number): Vak => kaarten[i]
export const ingevuld = (a: Antwoorden) => kaarten.filter((k) => a[k.id]?.trim()).length
export const eersteOpen = (a: Antwoorden) => Math.max(0, kaarten.findIndex((k) => !a[k.id]?.trim()))

export function Vragen({ antwoorden, zet, open, ga, uit }: { antwoorden: Antwoorden; zet: (id: string, antwoord: string) => void; open: number | null; ga: (naar: number | "bord") => void; uit: boolean }) {
  const taal = useTaal()
  return (
    <>
      {groepen.map((g) => (
        <h2 key={g.kop.nl} className="mb-groep" style={{ transform: `translate(${g.x}px, ${g.y}px)` }}>
          <T t={g.kop} />
        </h2>
      ))}
      {kaarten.map((k, i) => (
        <div key={k.id} className="mb-kaart" data-vraag={i} data-open={open === i || undefined} data-vol={antwoorden[k.id]?.trim() ? "" : undefined} style={{ transform: `translate(${k.x}px, ${k.y}px)`, width: k.b, height: k.h }}>
          <label htmlFor={`mb-vraag-${k.id}`}><T t={k.vraag} /></label>
          <textarea
            id={`mb-vraag-${k.id}`}
            maxLength={MAX_ANTWOORD}
            value={antwoorden[k.id] ?? ""}
            placeholder={kies({ nl: "Mag open blijven", en: "Can be left open" }, taal)}
            disabled={uit}
            onChange={(e) => zet(k.id, e.target.value)}
            onFocus={() => open !== i && ga(i)}
          />
          <div className="mb-kaart-voet">
            <button type="button" onClick={() => ga(i - 1)} disabled={i === 0}><T t={{ nl: "Vorige", en: "Previous" }} /></button>
            <span>{kies({ nl: `${i + 1} van ${AANTAL}`, en: `${i + 1} of ${AANTAL}` }, taal)}</span>
            <button type="button" onClick={() => ga(i + 1 < AANTAL ? i + 1 : "bord")}><T t={i + 1 < AANTAL ? { nl: "Volgende", en: "Next" } : { nl: "Klaar", en: "Done" }} /></button>
          </div>
        </div>
      ))}
    </>
  )
}
