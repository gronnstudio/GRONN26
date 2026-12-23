"use client"

import { useState } from "react"
import { totaalDagen, type PlanFase } from "@/lib/crm/planning"
import { agendaBestand, planDagen } from "@/lib/crm/project"
import { hoofd } from "@/components/crm/schil/delen"
import { PdfKnoppen } from "@/components/crm/pdf-knoppen"

const dag = (x: string) => new Date(`${x}T12:00:00Z`).toLocaleDateString("nl-NL", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" })
const wanneer = (d?: { van: string; tot: string }) => (d ? (d.van === d.tot ? dag(d.van) : `${dag(d.van)} t/m ${dag(d.tot)}`) : "")

/** Altijd op datum (Nick, 2 nov 2026), met echte werkdagen vanaf de eerste dag; za en zo tellen niet mee. */
function opVolgorde(plan: PlanFase[], start: string) {
  const dagen = planDagen(plan, start)
  const van = (i: number) => dagen[i]?.van ?? "9"
  return { dagen, volgorde: plan.map((_, i) => i).sort((a, b) => (van(a) < van(b) ? -1 : van(a) > van(b) ? 1 : a - b)) }
}

// De werkplanning in het rekenblad: per klus de werkdagen, machines en leveringen.
// Het voorstel komt uit de maten van de tuin; daarna is alles met de hand aan te passen.
export function Planning({ titel, plan, onPlan, start, onStart, voorstel, onWerkomschrijving }: { titel: string; plan: PlanFase[]; start: string; onStart: (s: string) => void; onPlan: (p: PlanFase[]) => void; voorstel?: PlanFase[]; onWerkomschrijving: (plan: PlanFase[]) => void }) {
  const zet = (i: number, d: Partial<PlanFase>) => onPlan(plan.map((f, j) => (j === i ? { ...f, ...d } : f)))
  const { dagen, volgorde } = opVolgorde(plan, start)
  const agenda = () => {
    const ics = agendaBestand(plan.map((f, i) => ({ ...dagen[i], titel: `${f.naam || "Werkdag"}${titel ? `, ${titel}` : ""}` })).filter((x) => x.van))
    const a = document.createElement("a")
    a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }))
    a.download = `Planning ${titel || "GRØNN"}.ics`
    a.click()
    URL.revokeObjectURL(a.href)
  }
  return (
    <section aria-labelledby="planning-kop">
      <div className="kop">
        <h2 id="planning-kop">Planning</h2>
        {plan.length > 0 && <span className="dim">Samen {totaalDagen(plan).toLocaleString("nl-NL")} werkdagen</span>}
      </div>
      <p className="dim klein">Tik de dagen aan waarop je werkt, en vul daarna in wat er gebeurt. De klant ziet dit als werkvolgorde op de offerte.</p>
      <div className="planraster">
        <div>
          <Maand plan={plan} onPlan={onPlan} start={start} />
          <div className="vorm"><label>Eerste werkdag<input type="date" value={start} onChange={(e) => onStart(e.target.value)} /></label></div>
        </div>
        <ul className="lijst">
          {volgorde.map((i) => {
            const f = plan[i]
            return (
              <li key={f.id} className="vorm plandag">
                <div className="kop">
                  <h3>{dagen[i] ? hoofd(wanneer(dagen[i])) : "Nog geen dag"}</h3>
                  <button type="button" onClick={() => onPlan(plan.filter((_, j) => j !== i))} className="link">Weghalen</button>
                </div>
                <div className="velden">
                  <label>Wat gebeurt er?<input value={f.naam} onChange={(e) => zet(i, { naam: e.target.value })} /></label>
                  <label>Aantal dagen<input type="number" min={0.5} max={60} step={0.5} value={f.dagen} onChange={(e) => zet(i, { dagen: Math.max(0.5, Number(e.target.value) || 0.5) })} /></label>
                  <label>Machines en bijzonderheden<input value={f.machines} onChange={(e) => zet(i, { machines: e.target.value })} /></label>
                  <label>Levering<input value={f.levering} onChange={(e) => zet(i, { levering: e.target.value })} /></label>
                </div>
                {f.uitleg && <p className="dim klein" style={{ marginTop: 8 }}>{f.uitleg}</p>}
              </li>
            )
          })}
        </ul>
      </div>
      <div className="rij" style={{ marginTop: 16 }}>
        {voorstel && voorstel.length > 0 && <button type="button" onClick={() => onPlan(voorstel)} className="knop">{plan.length ? "Opnieuw uit de maten" : "Maak een planning uit de maten"}</button>}
        {plan.length > 0 && <button type="button" onClick={() => onWerkomschrijving(plan.filter((f) => f.naam.trim()))} className="knop">Zet in de omschrijving</button>}
        {dagen.length > 0 && plan.length > 0 && (
          <>
            <button type="button" onClick={agenda} className="knop">Zet in je agenda</button>
            <PdfKnoppen naam={`Planning ${titel || "GRØNN Studio"}`} doel=".planning-druk" className="rij" crm />
          </>
        )}
      </div>
    </section>
  )
}

/** Het blad achter "Download PDF" van de planning; op het scherm niet te zien. */
export function PlanningDruk({ titel, plan, start }: { titel: string; plan: PlanFase[]; start: string }) {
  const { dagen, volgorde } = opVolgorde(plan, start)
  if (!plan.length || !dagen.length) return null
  return (
    <article className="planning-druk hidden bg-white p-[18mm] text-[11pt] text-op-accent">
      <h1 className="m-0 text-[18pt]">Planning{titel ? `, ${titel}` : ""}</h1>
      <table className="mt-6 w-full border-collapse text-left">
        <thead><tr>{["Wanneer", "Wat", "Bijzonderheden", "Levering"].map((x) => <th key={x} className="border-b py-2">{x}</th>)}</tr></thead>
        <tbody>
          {volgorde.map((i) => (
            <tr key={plan[i].id}>{[wanneer(dagen[i]), plan[i].naam, plan[i].machines, plan[i].levering].map((x, j) => <td key={j} className="border-b py-2 pr-3 align-top">{x}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </article>
  )
}

const iso = (d: Date) => d.toISOString().slice(0, 10)
/** Eerst de dagen aantikken, daarna invullen (Nick, 2 nov 2026). Nog een tik haalt een lege dag weg; een ingevulde haal je weg bij de regel. */
function Maand({ plan, onPlan, start }: { plan: PlanFase[]; onPlan: (p: PlanFase[]) => void; start: string }) {
  const [maand, setMaand] = useState(() => (start || iso(new Date())).slice(0, 7))
  const dagen = planDagen(plan, start)
  const bezet = new Map<string, PlanFase>()
  plan.forEach((f, i) => {
    const d = dagen[i]
    if (!d) return
    for (let x = new Date(`${d.van}T12:00:00Z`); iso(x) <= d.tot; x.setUTCDate(x.getUTCDate() + 1)) if (!bezet.has(iso(x))) bezet.set(iso(x), f)
  })
  const eerste = new Date(`${maand}-01T12:00:00Z`)
  const leeg = (eerste.getUTCDay() + 6) % 7
  const aantal = new Date(Date.UTC(eerste.getUTCFullYear(), eerste.getUTCMonth() + 1, 0)).getUTCDate()
  const schuif = (n: number) => { const d = new Date(eerste); d.setUTCMonth(d.getUTCMonth() + n); setMaand(iso(d).slice(0, 7)) }
  const tik = (datum: string) => {
    const f = bezet.get(datum)
    if (!f) onPlan([...plan, { id: crypto.randomUUID(), naam: "", dagen: 1, machines: "", levering: "", datum }])
    else if (!f.naam.trim() && f.datum === datum) onPlan(plan.filter((x) => x.id !== f.id))
  }
  return (
    <div className="kiesmaand">
      <div className="kop">
        <button type="button" onClick={() => schuif(-1)} className="link">Vorige</button>
        <b>{hoofd(eerste.toLocaleDateString("nl-NL", { month: "long", year: "numeric", timeZone: "UTC" }))}</b>
        <button type="button" onClick={() => schuif(1)} className="link">Volgende</button>
      </div>
      <div className="dagen">
        {["ma", "di", "wo", "do", "vr", "za", "zo"].map((d) => <span key={d} className="dim klein">{d}</span>)}
        {Array.from({ length: leeg }, (_, i) => <span key={`l${i}`} />)}
        {Array.from({ length: aantal }, (_, i) => {
          const datum = `${maand}-${String(i + 1).padStart(2, "0")}`
          const f = bezet.get(datum)
          return <button key={datum} type="button" aria-pressed={!!f} data-leeg={(f && !f.naam.trim()) || undefined} onClick={() => tik(datum)} title={f?.naam || undefined}>{i + 1}</button>
        })}
      </div>
    </div>
  )
}
