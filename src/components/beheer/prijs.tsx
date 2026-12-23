"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { Fragment, useEffect, useMemo, useState, useTransition } from "react"
import { BTW_TARIEVEN, EENHEDEN, dubbelen, ontdubbeld, SOORTEN, STANDAARD, isSoort, nieuweRegel, reken, tekort, wegzetten, type Regel as CalcRegel, type Soort } from "@/lib/crm/calculatie"
import { alsRegel, type Item } from "@/lib/crm/catalogus"
import { leesBp, leesCenten, leesMilli, plusProcent, toonDecimaal, toonEuro, zonderProcent, type Milli } from "@/lib/crm/geld"
import { Venster } from "@/components/crm/schil/venster"
import { metNieuweNummers } from "@/lib/crm/nummer"
import { metArbeid, perGroep } from "@/components/crm/groepen"
import { PdfKnoppen } from "@/components/crm/pdf-knoppen"
import { planDagen } from "@/lib/crm/project"
import { TekstOpmaak } from "@/components/crm/tekst-opmaak"
import { bewaarCalculatie, onthoudPrijs } from "@/app/dashboard/calculatie/acties"
import { Rekenhulp } from "./rekenhulp"
import { Planning, PlanningDruk } from "@/components/crm/planning"
import { metWerkvolgorde, type PlanFase } from "@/lib/crm/planning"
import { faseInvoer, metActueleBedragen, opmaakTekst, werkomschrijving, zonderTermijnen, type FaseUren, type Opmaak } from "@/lib/crm/werkomschrijving"

// Het rekenblad: van uren en inkoop naar een prijs waar genoeg aan overblijft
// (eigenaar, 29 okt 2026). Sinds de CRM-bouw (zelfde dag) rekent het met
// src/lib/crm/calculatie.ts, in centen; regels hebben een hoeveelheid,
// eenheid en prijs per eenheid, de catalogus vult prijzen in en "Onthoud"
// zet een prijs terug in de catalogus. Bij een klant bewaar je elke versie.

type Schatting = { uren: number; posten: { wat: string; toelichting?: string; uren: number; fase?: string }[]; regels?: { wat: string; soort: string; inkoop: number; fase?: string; post?: string }[]; aannames: string }

/** Een regel zoals hij in de invulvelden staat: tekst, nog niet ontleed. */
type Invul = { id: string; soort: Soort; omschrijving: string; hoeveelheid: string; eenheid: string; inkoop: string; opslag: string; btw: number; afval: string; korting: string; optioneel: boolean; doorKlant: boolean; groep: string; catalogusId?: string; meetstaat?: string; schatting?: boolean; /** Wat Nick typte terwijl "met btw" aan stond */ inkoopIncl?: string }

// "Met btw" (eigenaar, 29 okt 2026: "ik wil met btw"): inkoop en verkoop
// tonen en invoeren incl. btw. Opgeslagen en gerekend wordt altijd excl.
const MET_BTW = "gronn-rekenblad-met-btw"
const inclTekst = (r: Invul) => {
  const c = leesCenten(r.inkoop)
  return c ? toonDecimaal(plusProcent(c, r.btw), 2, 2) : ""
}
const exclUit = (tekst: string, btw: number) => {
  const c = leesCenten(tekst)
  return c === null ? "" : toonDecimaal(zonderProcent(Math.max(0, c), btw), 2, 2)
}
// Grind en zand per big bag (BB): snel ½, 1 of een veelvoud kiezen, of los gestort (eigenaar, 29 okt 2026).
const isBigBag = (eenheid: string) => /^bb$|big ?bag/i.test(eenheid.trim())
const BB_KEUZES: [string, string][] = [["½", "0,5"], ["1", "1"], ["2", "2"], ["3", "3"]]

export type KlantKeuze = { id: string; naam: string; tuinen: { id: string; naam: string }[] }
export type Begin = { klantId: string; calculatieId?: string; titel: string; tuinId?: string; beschrijving: string; uren: Milli; uurtarief: number; onvoorzien: number; korting: number; betaald?: number; betaaldTekst?: string; regels: CalcRegel[]; nr?: number; planning?: PlanFase[]; planStart?: string; planVoorstel?: PlanFase[]; fasen?: FaseUren[] }

const naarInvul = (r: CalcRegel): Invul => ({
  id: r.id,
  soort: r.soort,
  omschrijving: r.omschrijving,
  hoeveelheid: toonDecimaal(r.hoeveelheid, 3),
  eenheid: r.eenheid,
  inkoop: r.inkoop ? toonDecimaal(r.inkoop, 2, 2) : "",
  opslag: toonDecimaal(r.opslag, 2),
  btw: r.btw,
  afval: toonDecimaal(r.afval, 2),
  korting: r.korting ? toonDecimaal(r.korting, 2) : "",
  optioneel: !!r.optioneel,
  doorKlant: !!r.doorKlant,
  groep: r.groep ?? "",
  catalogusId: r.catalogusId,
  meetstaat: r.meetstaat,
  schatting: r.schatting,
})
const naarRegel = (r: Invul): CalcRegel => ({
  id: r.id,
  soort: r.soort,
  omschrijving: r.omschrijving,
  hoeveelheid: Math.max(0, leesMilli(r.hoeveelheid) ?? 0),
  eenheid: r.eenheid,
  inkoop: Math.max(0, leesCenten(r.inkoop) ?? 0),
  opslag: Math.max(0, leesBp(r.opslag) ?? 0),
  btw: r.btw,
  afval: Math.max(0, leesBp(r.afval) ?? 0),
  korting: Math.min(10000, Math.max(0, leesBp(r.korting) ?? 0)) || undefined,
  groep: r.groep.trim() || undefined,
  optioneel: r.optioneel || undefined,
  doorKlant: r.doorKlant || undefined,
  catalogusId: r.catalogusId,
  meetstaat: r.meetstaat,
  schatting: r.schatting,
})
// Drie secties in het rekenblad (Nick, 30 okt 2026). De soort van een regel bepaalt de sectie; transport, afvoer en de rest vallen onder materialen.
const SECTIES: { id: string; naam: string; enkel: string; soort: Soort; bij: (s: Soort) => boolean }[] = [
  { id: "materialen", naam: "Materiaal", enkel: "Materiaal", soort: "materiaal", bij: (s) => s !== "planten" && s !== "machine" },
  { id: "planten", naam: "Planten", enkel: "Plant", soort: "planten", bij: (s) => s === "planten" },
  { id: "machines", naam: "Machines", enkel: "Machine", soort: "machine", bij: (s) => s === "machine" },
]
// Wat de klant zelf doet staat in een eigen deel, los van de soort (Nick, 6 nov 2026).
const sectieVan = (r: Invul) => (r.doorKlant ? "klant" : (SECTIES.find((s) => s.bij(r.soort))?.id ?? "materialen"))
// Het nummer van een fase: "Fase 2 — Maart 2027" is 2.
const faseNr = (naam = "") => naam.match(/\d+/)?.[0] ?? ""
const leeg = () => naarInvul(nieuweRegel("materiaal", { hoeveelheid: 1000 }))

export function PrijsRekenaar({ kop, klanten = [], catalogus = [], begin }: { kop: React.ReactNode; klanten?: KlantKeuze[]; catalogus?: Item[]; begin?: Begin }) {
  const [klantId, setKlantId] = useState(begin?.klantId ?? "")
  const [klantNaam, setKlantNaam] = useState("")
  const [titel, setTitel] = useState(begin?.titel ?? "")
  const [tuinId, setTuinId] = useState(begin?.tuinId ?? "")
  const [calcId, setCalcId] = useState(begin?.calculatieId)
  const [, setVersie] = useState(begin?.nr ?? 0)
  const [uren, setUren] = useState(begin ? toonDecimaal(begin.uren, 3) : "")
  const [tarief, setTarief] = useState(toonDecimaal(begin?.uurtarief ?? STANDAARD.uurtarief, 2))
  const [korting, setKorting] = useState(toonDecimaal(begin?.korting ?? 0, 2))
  // Wat de klant al betaalde, bijv. een voorschot (Nick, 2 nov 2026); gaat af van wat nog moet komen.
  const [betaald, setBetaald] = useState(begin?.betaald ? toonDecimaal(begin.betaald, 2) : "")
  const [onvoorzien, setOnvoorzien] = useState(toonDecimaal(begin?.onvoorzien ?? 0, 2))
  const [regels, setRegels] = useState<Invul[]>(begin?.regels.length ? begin.regels.map(naarInvul) : [leeg()])
  const [beschrijving, setBeschrijving] = useState(zonderTermijnen(begin?.beschrijving ?? ""))
  const [plan, setPlan] = useState<PlanFase[]>(begin?.planning ?? [])
  const [betaaldTekst, setBetaaldTekst] = useState(begin?.betaaldTekst ?? "")
  const [planStart, setPlanStart] = useState(begin?.planStart ?? "")
  // Uren per fase, als de klus in delen gaat; de uren hierboven zijn dan de som.
  const [fasen, setFasen] = useState<FaseUren[]>(begin?.fasen ?? [])
  const [vorige, setVorige] = useState<string | null>(null)
  const [schatting, setSchatting] = useState<Schatting | null>(null)
  const [bezig, setBezig] = useState(false)
  const [fout, setFout] = useState("")
  const [meer, setMeer] = useState("")
  const [melding, setMelding] = useState("")
  const [bewaart, start] = useTransition()
  const [metBtw, setMetBtw] = useState(false)
  useEffect(() => {
    try {
      if (localStorage.getItem(MET_BTW) === "1") setTimeout(() => setMetBtw(true), 0)
    } catch {}
  }, [])
  const kiesBtw = (aan: boolean) => {
    setMetBtw(aan)
    setRegels((oud) => oud.map((r) => ({ ...r, inkoopIncl: undefined })))
    try {
      localStorage.setItem(MET_BTW, aan ? "1" : "0")
    } catch {}
  }
  const router = useRouter()

  const klant = klanten.find((k) => k.id === klantId)
  const perNaam = useMemo(() => new Map(catalogus.map((i) => [i.naam.toLowerCase(), i])), [catalogus])

  // Eerst de vrije tekst in Nicks layout zetten (Nick, 2 nov 2026); daarna verschijnt Schat de uren.
  const zetOm = async () => {
    setBezig(true)
    setFout("")
    try {
      const r = await fetch("/api/werkomschrijving", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ beschrijving }) })
      const data = (await r.json()) as Opmaak & { fout?: string }
      if (!r.ok || data.fout) throw new Error(data.fout || "Omzetten lukte niet.")
      setVorige(beschrijving)
      setBeschrijving(opmaakTekst(klant?.naam ?? "", data))
    } catch (e) {
      setFout(e instanceof Error ? e.message : "Omzetten lukte niet.")
    } finally {
      setBezig(false)
    }
  }

  // Greun stelt de uren voor op basis van de beschrijving; Nick past het getal aan.
  const schat = async () => {
    setBezig(true)
    setFout("")
    try {
      const r = await fetch("/api/uren-schatting", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ beschrijving }) })
      const data = (await r.json()) as Schatting & { fout?: string }
      if (!r.ok || data.fout) throw new Error(data.fout || "Geen schatting gekregen.")
      setSchatting(data)
      // De uren zijn de som van de posten, door de code opgeteld; het totaal van het model telt niet.
      const som = (data.posten ?? []).reduce((t, p) => t + (Number(p.uren) || 0), 0)
      // Staat er al een calculatie (uren en regels), dan blijven die bedragen staan: de schatting zet alleen fasen en opmaak (Nick, 30 okt 2026).
      const bestaand = regels.filter((r) => r.omschrijving.trim() || r.inkoop.trim())
      const behoud = urenMilli > 0 && bestaand.length > 0
      if (!behoud) setUren(String(Math.round(som || data.uren)))
      // Machines en materiaal als eigen regels erbij; lege regels gaan weg.
      const posten = (data.posten ?? []).map((p) => ({ wat: p.wat, toelichting: p.toelichting ?? "", uren: Number(p.uren) || 0, fase: (p.fase ?? "").trim().slice(0, 60) }))
      const faseNamen = [...new Set(posten.map((p) => p.fase))].filter(Boolean)
      const metFase = faseNamen.length > 1
      const nieuweFasen = metFase ? faseNamen.map((naam) => ({ naam, uren: Math.round(posten.filter((p) => p.fase === naam).reduce((t, p) => t + p.uren, 0) * 1000) })) : []
      if (metFase) posten.forEach((p) => (p.fase ||= faseNamen[0]))
      else posten.forEach((p) => (p.fase = ""))
      // Bij behoud: de bestaande uren naar verhouding over de fasen en posten.
      const schaal = behoud && som > 0 ? urenMilli / 1000 / som : 1
      if (behoud) posten.forEach((p) => (p.uren = p.uren * schaal))
      setFasen(behoud ? nieuweFasen.map((f) => ({ ...f, uren: Math.round(f.uren * schaal) })) : nieuweFasen)
      const gekoppeld: (CalcRegel & { post?: string })[] = []
      const extra = (data.regels ?? []).map((x) => {
        const soort: Soort = isSoort(x.soort) ? x.soort : "overig"
        const uitCatalogus = perNaam.get(x.wat.toLowerCase())
        const totaal = Math.round(x.inkoop) * 100
        const groep = metFase ? (faseNamen.includes((x.fase ?? "").trim()) ? (x.fase ?? "").trim() : faseNamen[0]) : undefined
        // Uit de catalogus: zijn prijs per eenheid, en het aantal (dagen, tonnen) teruggerekend uit Claudes totaal, op halve eenheden.
        const r = uitCatalogus?.inkoop ? { ...alsRegel(uitCatalogus, Math.max(500, Math.round((totaal * 2) / uitCatalogus.inkoop) * 500)), groep } : nieuweRegel(soort, { omschrijving: x.wat, eenheid: "post", inkoop: totaal, groep })
        gekoppeld.push({ ...r, post: x.post })
        return { ...naarInvul(r), schatting: true }
      })
      // Opnieuw schatten vervangt de regels van de vorige schatting, in plaats van ze er nog eens onder te zetten.
      const blijft = regels.filter((r) => !r.schatting && (r.omschrijving.trim() || r.inkoop.trim()))
      if (behoud) {
        // Elke bestaande regel krijgt de fase en post van de geschatte regel met dezelfde naam, anders de eerste fase.
        const perNaamSchatting = new Map((data.regels ?? []).map((x) => [x.wat.trim().toLowerCase(), x]))
        gekoppeld.length = 0
        const met = bestaand.map((r) => {
          const x = perNaamSchatting.get(r.omschrijving.trim().toLowerCase())
          const groep = metFase ? (x && faseNamen.includes((x.fase ?? "").trim()) ? (x.fase ?? "").trim() : r.groep && faseNamen.includes(r.groep) ? r.groep : faseNamen[0]) : r.groep
          gekoppeld.push({ ...naarRegel({ ...r, groep: groep ?? "" }), post: x?.post })
          return { ...r, groep: groep ?? "" }
        })
        setRegels(met)
      } else setRegels([...blijft, ...extra].length ? [...blijft, ...extra] : [leeg()])
      // De beschrijving in Nicks vaste opmaak; de bedragen rekent de code uit de regels en uren.
      if (posten.length) {
        setVorige(beschrijving)
        setBeschrijving(werkomschrijving({ klant: klant?.naam ?? klantNaam, posten, regels: behoud ? gekoppeld : [...blijft.map(naarRegel), ...gekoppeld], uurtarief: invoer.uurtarief, onvoorzien: invoer.onvoorzien, korting: invoer.korting }))
      }
    } catch (e) {
      setFout(e instanceof Error ? e.message : "Geen schatting gekregen.")
    } finally {
      setBezig(false)
    }
  }

  // Verandert de prijs of het tarief op een andere manier dan via het incl.-veld, dan geldt de getypte incl.-tekst niet meer.
  // Een regel die Nick met de hand aanpast is geen schatting meer: opnieuw schatten laat hem staan.
  const zet = (i: number, r: Partial<Invul>) =>
    setRegels(regels.map((x, j) => (j === i ? { ...x, ...r, schatting: undefined, ...(!("inkoopIncl" in r) && ("inkoop" in r || "btw" in r) ? { inkoopIncl: undefined } : {}) } : x)))
  // Omhoog en omlaag binnen hetzelfde deel: de buurregel is de vorige of volgende regel van dat deel,
  // ook als er in de lijst regels van een ander deel tussen staan.
  const buur = (i: number, d: -1 | 1) => {
    let j = i + d
    while (j >= 0 && j < regels.length && sectieVan(regels[j]) !== sectieVan(regels[i])) j += d
    return j >= 0 && j < regels.length ? j : -1
  }
  const schuif = (i: number, d: -1 | 1) => {
    const j = buur(i, d)
    if (j < 0) return
    const nieuw = [...regels]
    ;[nieuw[i], nieuw[j]] = [nieuw[j], nieuw[i]]
    setRegels(nieuw)
  }
  // Een omschrijving die precies een catalogusnaam is, neemt eenheid en prijs over.
  const zetOmschrijving = (i: number, tekst: string) => {
    const item = perNaam.get(tekst.toLowerCase())
    if (item && item.id !== regels[i].catalogusId) zet(i, { ...naarInvul(alsRegel(item, leesMilli(regels[i].hoeveelheid) ?? 1000)), id: regels[i].id, meetstaat: regels[i].meetstaat, ...(regels[i].meetstaat ? { afval: "0" } : {}) })
    else zet(i, { omschrijving: tekst })
  }
  const dubbel = dubbelen(regels)
  const ontdubbel = () => setRegels(ontdubbeld(regels))
  const voegToe = (r: CalcRegel) => setRegels((oud) => [...oud.filter((x) => x.omschrijving.trim() || x.inkoop.trim()), naarInvul(r)])

  // Fase 1 tot 6 (Nick, 30 okt 2026): een nummer kiezen; een fase uit de schatting houdt zijn volle naam.
  const kiesFase = (i: number, n: string) => {
    const naam = n ? (fasen.find((f) => faseNr(f.naam) === n)?.naam ?? `Fase ${n}`) : ""
    zet(i, { groep: naam })
    if (naam && !fasen.some((f) => f.naam === naam)) setFasen([...fasen, { naam, uren: 0 }].sort((x, y) => faseNr(x.naam).localeCompare(faseNr(y.naam))))
  }
  const wis = (i: number) => setRegels(regels.length > 1 ? regels.filter((_, j) => j !== i) : [leeg()])
  const klantRegels = regels.map((r, i) => [r, i] as const).filter(([r]) => r.doorKlant)

  const urenMilli = Math.max(0, leesMilli(uren) ?? 0)
  const invoer = {
    uren: urenMilli,
    uurtarief: Math.max(0, leesCenten(tarief) ?? 0),
    onvoorzien: Math.min(5000, Math.max(0, leesBp(onvoorzien) ?? 0)),
    korting: Math.min(10000, Math.max(0, leesBp(korting) ?? 0)),
    regels: regels.map(naarRegel),
  }
  const u = reken(invoer)
  const regelKorting = u.regels.reduce((t, r) => t + r.kortingBedrag, 0)
  const vroegste = (sec: (typeof SECTIES)[number]) => Math.min(99, ...regels.filter((r) => !r.doorKlant && sec.bij(r.soort)).map((r) => Number(faseNr(r.groep)) || 99)) * 10 + SECTIES.indexOf(sec)
  const w = wegzetten(u)
  const alBetaald = Math.max(0, leesCenten(betaald) ?? 0)
  const faseNamen = [...new Set(u.regels.map((r) => r.groep ?? ""))].sort((a, b) => (a ? b ? a.localeCompare(b) : -1 : 1))
  // Per fase alles bij elkaar (Nick, 2 nov 2026): materiaal, planten, machines én de arbeid van die fase,
  // met korting en btw. Wat zonder fase blijft (uren of regels) staat apart, zodat de som klopt.
  const faseSom = faseNamen.filter(Boolean).map((naam) => {
    const uit = reken(faseInvoer({ ...invoer, fasen }, naam))
    return { naam, uren: fasen.find((f) => f.naam === naam)?.uren ?? 0, totaal: uit.totaal }
  })
  // Wat nog in geen fase zit (meestal arbeid zonder uren per fase) gaat naar verhouding over de fasen,
  // zodat de fasen samen altijd het totaal zijn (Nick, 2 nov 2026). Uren per fase gaan daar voor.
  const faseRest = u.totaal - faseSom.reduce((t, f) => t + f.totaal, 0)
  const faseBasis = faseSom.reduce((t, f) => t + f.totaal, 0)
  if (faseBasis > 0 && faseRest !== 0) {
    let over = faseRest
    for (let i = 0; i < faseSom.length; i++) {
      const f = faseSom[i]
      const deel = i === faseSom.length - 1 ? over : Math.round((faseRest * f.totaal) / faseBasis)
      f.totaal += deel
      over -= deel
    }
  }
  // De lijst is leidend: na elke wijziging in regels of uren gaan de bedragen in de werkomschrijving mee (Nick, 2 nov 2026).
  const faseExcl: { naam: string; verkoop: number }[] = []
  let exclOver = u.verkoop
  for (let i = 0; i < faseSom.length; i++) {
    const v = i === faseSom.length - 1 ? exclOver : u.totaal ? Math.round((faseSom[i].totaal * u.verkoop) / u.totaal) : 0
    exclOver -= v
    faseExcl.push({ naam: faseSom[i].naam, verkoop: v })
  }
  // Tijdens het renderen bijwerken zodra de som verandert (React: "adjusting state when a prop changes"),
  // geen effect: dat gaf een extra render en faalt de lint.
  const somSleutel = JSON.stringify([u.verkoop, u.btwTotaal, u.totaal, faseExcl])
  const [vorigeSom, setVorigeSom] = useState("")
  if (vorigeSom !== somSleutel) {
    setVorigeSom(somSleutel)
    const n = metActueleBedragen(beschrijving, { verkoop: u.verkoop, btw: u.btwTotaal, totaal: u.totaal, fasen: faseExcl })
    if (n !== beschrijving) setBeschrijving(n)
  }

  const goed = urenMilli > 0 && u.perUur >= STANDAARD.minimumPerUur
  const te = tekort(u, urenMilli)

  const bewaar = (soort: "concept" | "definitief") =>
    start(async () => {
      setMelding("")
      const uit = await bewaarCalculatie({ klantId, calculatieId: calcId, titel, tuinId: tuinId || undefined, beschrijving, planning: plan, planStart: planStart || undefined, fasen, betaald: alBetaald, betaaldTekst: betaaldTekst.trim() || undefined, soort, ...invoer })
      if ("fout" in uit) return setMelding(uit.fout)
      setCalcId(uit.id)
      setVersie(uit.nr)
      setMelding(soort === "definitief" ? "Bewaard als definitief." : "Bewaard als concept.")
      // Op de klantpagina: naar het vaste adres van deze calculatie.
      // Ook na een meetstaat-import naar het vaste adres: verversen mag de import niet herhalen.
      if (begin && (!calcId || window.location.search.includes("meetstaat="))) router.replace(`/dashboard/klanten/${klantId}/calculatie/${uit.id}`)
    })

  const onthoud = (i: number) =>
    start(async () => {
      const uit = await onthoudPrijs(naarRegel(regels[i]))
      if ("fout" in uit) return setMelding(uit.fout)
      zet(i, { catalogusId: uit.id })
      setMelding(`"${regels[i].omschrijving}" staat in de catalogus.`)
    })

  const naamVoorPrint = klant?.naam ?? klantNaam
  const werkOpbouw = /^\|.*\|\s*$/m.test(beschrijving)
  const regelsVoorKlant = u.regels.filter((r) => r.verkoop > 0)
  const materiaalIncl = u.regels.filter((r) => !r.optioneel).reduce((t, r) => t + r.verkoop + Math.round((r.verkoop * r.btw) / 10_000), 0)
  const printDagen = planDagen(plan, planStart)
  const kort = (x: string) => new Date(`${x}T12:00:00Z`).toLocaleDateString("nl-NL", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" })
  const printDag = (van: string, tot: string) => (van === tot ? kort(van) : `${kort(van)} t/m ${kort(tot)}`)

  const incl = (excl: number, btw: number) => (metBtw ? plusProcent(excl, btw) : excl)
  const uitVan = (id: string) => [...u.regels, ...u.optioneel].find((x) => x.id === id)

  /** Eén regel: wat, hoeveel en voor hoeveel. Alles wat je zelden aanpast zit onder "Meer". */
  const regelVeld = (r: Invul, i: number) => {
    const uit = uitVan(r.id)
    const bijzonder = [faseNr(r.groep) && `Fase ${faseNr(r.groep)}`, r.optioneel && "optioneel", r.korting && r.korting !== "0" && `${r.korting}% korting`, r.afval && r.afval !== "0" && uit && `${toonDecimaal(uit.brutoHoeveelheid, 3)} ${r.eenheid} met snijverlies`].filter(Boolean).join(", ")
    return (
      <li key={r.id} className="rekenregel" data-klant={r.doorKlant || undefined}>
        <div className="los">
          <input aria-label="Omschrijving" list={r.doorKlant ? undefined : "catalogus-namen"} value={r.omschrijving} onChange={(e) => (r.doorKlant ? zet(i, { omschrijving: e.target.value }) : zetOmschrijving(i, e.target.value))} />
          {bijzonder && <small className="dim">{bijzonder}</small>}
        </div>
        <label className="los"><span>Aantal</span><input aria-label="Aantal" inputMode="decimal" value={r.hoeveelheid} onChange={(e) => zet(i, { hoeveelheid: e.target.value })} /></label>
        <label className="los"><span>Eenheid</span><input aria-label="Eenheid" list="eenheden" value={r.eenheid} onChange={(e) => zet(i, { eenheid: e.target.value.slice(0, 12) })} /></label>
        {r.doorKlant ? (
          <span className="dim geenprijs">Zonder prijs</span>
        ) : (
          <>
            <label className="los">
              <span>Inkoop</span>
              {metBtw ? (
                <input aria-label="Inkoop per eenheid met btw" inputMode="decimal" value={r.inkoopIncl ?? inclTekst(r)} onChange={(e) => zet(i, { inkoopIncl: e.target.value, inkoop: exclUit(e.target.value, r.btw) })} />
              ) : (
                <input aria-label="Inkoop per eenheid" inputMode="decimal" value={r.inkoop} onChange={(e) => zet(i, { inkoop: e.target.value })} />
              )}
            </label>
            <b className={r.optioneel ? "dim" : undefined}><span className="dim">Verkoop </span>{uit ? toonEuro(incl(uit.verkoop, r.btw)) : ""}</b>
          </>
        )}
        <button type="button" aria-expanded={meer === r.id} onClick={() => setMeer(meer === r.id ? "" : r.id)} className="link">Meer<span className="weg-uit-beeld"> bij {r.omschrijving || "deze regel"}</span></button>
        {meer === r.id && (
          <div className="regelmeer">
            {!r.doorKlant && isBigBag(r.eenheid) && (
              <div role="group" aria-label="Aantal big bags" className="keuze">
                {BB_KEUZES.map(([t, v]) => <button key={t} type="button" aria-pressed={r.hoeveelheid === v} onClick={() => zet(i, { hoeveelheid: v })}>{t}</button>)}
                <button type="button" onClick={() => zet(i, { eenheid: "m³", inkoop: "", inkoopIncl: undefined })}>Los gestort</button>
              </div>
            )}
            <div className="vorm velden">
              <label>Fase<select value={faseNr(r.groep)} onChange={(e) => kiesFase(i, e.target.value)}><option value="">Geen</option>{["1", "2", "3", "4", "5", "6"].map((n) => <option key={n} value={n}>{n}</option>)}</select></label>
              {!r.doorKlant && (
                <>
                  <label>Soort<select value={r.soort} onChange={(e) => { const s = e.target.value as Soort; zet(i, { soort: s, opslag: toonDecimaal(SOORTEN[s].opslag, 2), btw: SOORTEN[s].btw }) }}>{Object.entries(SOORTEN).map(([id, s]) => <option key={id} value={id}>{s.naam}</option>)}</select></label>
                  <label>Btw<select value={r.btw} onChange={(e) => { const btw = Number(e.target.value); zet(i, metBtw && r.inkoopIncl ? { btw, inkoop: exclUit(r.inkoopIncl, btw) } : { btw }) }}>{BTW_TARIEVEN.map((b) => <option key={b} value={b}>{b / 100}%</option>)}</select></label>
                  <label>Opslag in %<input inputMode="decimal" value={r.opslag} onChange={(e) => zet(i, { opslag: e.target.value })} /></label>
                  <label>Snijverlies in %<input inputMode="decimal" value={r.afval} onChange={(e) => zet(i, { afval: e.target.value })} /></label>
                  <label>Korting in %<input inputMode="decimal" value={r.korting} onChange={(e) => zet(i, { korting: e.target.value })} /></label>
                </>
              )}
            </div>
            <div className="rij">
              {r.doorKlant ? (
                <button type="button" onClick={() => zet(i, { doorKlant: false })} className="knop">Terug in de prijs</button>
              ) : (
                <>
                  <label className="aan"><input type="checkbox" checked={r.optioneel} onChange={(e) => zet(i, { optioneel: e.target.checked })} />Optioneel</label>
                  <button type="button" onClick={() => zet(i, { doorKlant: true, optioneel: false })} className="knop">De klant doet dit zelf</button>
                  <button type="button" onClick={() => onthoud(i)} disabled={bewaart || !r.omschrijving.trim()} className="knop">{r.catalogusId ? "Prijs bijwerken in de catalogus" : "Prijs onthouden in de catalogus"}</button>
                </>
              )}
              <button type="button" disabled={buur(i, -1) < 0} onClick={() => schuif(i, -1)} className="knop">Omhoog</button>
              <button type="button" disabled={buur(i, 1) < 0} onClick={() => schuif(i, 1)} className="knop">Omlaag</button>
              <button type="button" onClick={() => wis(i)} className="knop">Regel weghalen</button>
            </div>
          </div>
        )}
      </li>
    )
  }

  return (
    <>
      <main className="nc print:hidden">
        {kop}
        <div className="twee dicht">
          <div>
            <section className="vorm">
              <div className="velden drie">
                {begin ? null : (
                  <label>
                    Klant
                    {klanten.length ? (
                      <select value={klantId} onChange={(e) => { setKlantId(e.target.value); setCalcId(undefined); setVersie(0); setTuinId("") }}>
                        <option value="">Nog geen klant</option>
                        {klanten.map((k) => <option key={k.id} value={k.id}>{k.naam}</option>)}
                      </select>
                    ) : (
                      <input value={klantNaam} onChange={(e) => setKlantNaam(e.target.value)} />
                    )}
                  </label>
                )}
                <label>Naam van de klus<input value={titel} onChange={(e) => setTitel(e.target.value)} /></label>
                {klant && klant.tuinen.length > 0 && (
                  <label>Tuin<select value={tuinId} onChange={(e) => setTuinId(e.target.value)}><option value="">Geen</option>{klant.tuinen.map((t) => <option key={t.id} value={t.id}>{t.naam}</option>)}</select></label>
                )}
              </div>
              <label>Wat moet er gebeuren?<textarea value={beschrijving} onChange={(e) => setBeschrijving(e.target.value)} rows={5} /></label>
              <div className="rij" style={{ marginTop: 10 }}>
                {beschrijving.trim() && !werkOpbouw && <button type="button" onClick={zetOm} disabled={bezig} className="knop">{bezig ? "Greun is bezig" : "Laat Greun er een werkomschrijving van maken"}</button>}
                {werkOpbouw && <button type="button" onClick={schat} disabled={bezig} className="knop">{bezig ? "Greun rekent" : "Laat Greun de uren schatten"}</button>}
                {vorige !== null && <button type="button" onClick={() => { setBeschrijving(vorige); setVorige(null) }} className="link">Mijn eigen tekst terug</button>}
              </div>
              {fout && <p role="alert" className="rood fout">{fout}</p>}
              {schatting && (
                <details className="uitklap" open>
                  <summary>Voorstel van Greun: {Math.round(schatting.uren)} uur, met 5% ruimte</summary>
                  <dl>{schatting.posten.map((p) => <div key={p.wat}><dt>{p.wat}</dt><dd>{p.uren} uur</dd></div>)}</dl>
                  <p className="dim klein" style={{ marginTop: 10 }}>
                    {!!schatting.regels?.length && `De ${schatting.regels.length} regels voor machines en materiaal staan hieronder, met een geschatte inkoopprijs. `}
                    {schatting.aannames && `Aangenomen: ${schatting.aannames} `}Klopt iets niet, pas het dan hieronder aan.
                  </p>
                </details>
              )}
            </section>

            <section className="vorm">
              <h2>Jouw werk</h2>
              <div className="velden drie">
                <label>Uren, met laden en rijden<input inputMode="decimal" value={uren} onChange={(e) => setUren(e.target.value)} /></label>
                <label>Uurtarief zonder btw<input inputMode="decimal" value={tarief} onChange={(e) => setTarief(e.target.value)} /></label>
              </div>
              <details className="uitklap">
                <summary>Korting, onvoorzien en al betaald{alBetaald > 0 || invoer.korting > 0 || invoer.onvoorzien > 0 ? " (ingevuld)" : ""}</summary>
                <div className="velden drie">
                  <label>Korting in %<input inputMode="decimal" value={korting} onChange={(e) => setKorting(e.target.value)} /></label>
                  <label>Onvoorzien in %<input inputMode="decimal" value={onvoorzien} onChange={(e) => setOnvoorzien(e.target.value)} /></label>
                  <label>Al betaald met btw, in euro<input inputMode="decimal" value={betaald} onChange={(e) => setBetaald(e.target.value)} /></label>
                  <label className="heel">Waarvoor is er al betaald?<input value={betaaldTekst} onChange={(e) => setBetaaldTekst(e.target.value)} maxLength={80} /></label>
                </div>
              </details>
            </section>

            <section>
              <div className="kop">
                <h2>Wat je inkoopt</h2>
                <label className="aan"><input type="checkbox" checked={metBtw} onChange={(e) => kiesBtw(e.target.checked)} />Toon bedragen met btw</label>
              </div>
              <p className="dim klein">Kies een naam uit je <Link href="/dashboard/catalogus" className="inzin">catalogus</Link> en de prijs staat er meteen bij.</p>
              <datalist id="catalogus-namen">{catalogus.map((i) => <option key={i.id} value={i.naam}>{`${toonEuro(i.inkoop)} per ${i.eenheid}${i.leverancier ? `, ${i.leverancier}` : ""}`}</option>)}</datalist>
              <datalist id="eenheden">{EENHEDEN.map((e) => <option key={e} value={e} />)}</datalist>
              {/* Op volgorde van hun vroegste fase (Nick, 2 nov 2026): machines in fase 1 staan dan bovenaan. */}
              {[...SECTIES].sort((a, b) => vroegste(a) - vroegste(b)).map((sec) => {
                const hier = regels.map((r, i) => [r, i] as const).filter(([r]) => !r.doorKlant && sec.bij(r.soort))
                const som = hier.reduce((t, [r]) => t + (r.optioneel ? 0 : incl(uitVan(r.id)?.verkoop ?? 0, r.btw)), 0)
                return (
                  <div key={sec.id} role="group" aria-label={sec.naam} className="rekendeel">
                    <div className="kop">
                      <h3>{sec.naam}{hier.length > 0 && <span className="dim"> {toonEuro(som)}</span>}</h3>
                      <button type="button" onClick={() => setRegels([...regels, naarInvul(nieuweRegel(sec.soort, { hoeveelheid: 1000 }))])} className="link">{sec.enkel} erbij</button>
                    </div>
                    {hier.length > 0 && <div className="rekenkop" aria-hidden><span>Wat</span><span>Aantal</span><span>Eenheid</span><span>Inkoop</span><span>Verkoop</span></div>}
                    <ul>{hier.map(([r, i]) => regelVeld(r, i))}</ul>
                  </div>
                )
              })}
              {/* Wat de klant zelf doet (Nick, 6 nov 2026): staat op de offerte, zonder prijs en niet in het totaal. */}
              <div role="group" aria-label="Wat de klant zelf doet" className="rekendeel">
                <div className="kop">
                  <h3>Wat de klant zelf doet</h3>
                  <button type="button" onClick={() => setRegels([...regels, { ...naarInvul(nieuweRegel("overig", { hoeveelheid: 1000 })), doorKlant: true }])} className="link">Taak erbij</button>
                </div>
                <ul>{klantRegels.map(([r, i]) => regelVeld(r, i))}</ul>
              </div>
              {dubbel.length > 0 && (
                <p role="status" data-stil className="rij" style={{ marginTop: 14 }}>
                  Dubbel in de lijst: {dubbel.map(([naam, n]) => `${naam} (${n} keer)`).join(", ")}.
                  <button type="button" onClick={ontdubbel} className="knop">Houd alleen de laatste</button>
                </p>
              )}
              <Venster knop="Alle regels wissen" className="link" titel="Alle regels wissen?" uitleg="Wat je eerder bewaarde blijft staan." bewaar="Wissen" klaar="Gewist" actie={async () => setRegels([leeg()])}>{null}</Venster>
            </section>

            <Rekenhulp catalogus={catalogus} onRegel={voegToe} onUren={(m) => setUren(toonDecimaal(urenMilli + m, 3))} />
            <Planning titel={titel} plan={plan} onPlan={setPlan} start={planStart} onStart={setPlanStart} voorstel={begin?.planVoorstel} onWerkomschrijving={(p) => setBeschrijving((b) => metWerkvolgorde(b, p))} />
          </div>

          <aside className="uitkomst">
            <section>
              <h2>Je houdt over</h2>
              <p className="groot">{toonEuro(u.winst)}</p>
              {urenMilli > 0 ? (
                <p className={goed ? undefined : "rood"}>{toonEuro(u.perUur)} per uur. {goed ? "Dat is genoeg." : `Dat is te weinig, reken ${toonEuro(te)} meer.`}</p>
              ) : (
                <p className="dim">Vul je uren in.</p>
              )}
            </section>
            <section>
              <h2>De klant betaalt</h2>
              <dl>
                <Regel t="Arbeid" b={u.arbeid} />
                <Regel t="Materiaal en overig" b={u.materiaal} />
                {u.onvoorzien > 0 && <Regel t="Onvoorzien" b={u.onvoorzien} />}
                {u.korting > 0 && <Regel t="Korting" b={-u.korting} />}
                <Regel t="Zonder btw" b={u.verkoop} />
                {u.btw.map((b) => <Regel key={b.tarief} t={`Btw ${b.tarief / 100}%`} b={b.btw} />)}
                <Regel t="Met btw" b={u.totaal} vet />
                {alBetaald > 0 && <Regel t={betaaldTekst.trim() || "Al betaald"} b={-alBetaald} />}
                {alBetaald > 0 && <Regel t="Nog te betalen" b={u.totaal - alBetaald} vet />}
              </dl>
              {u.optioneel.length > 0 && <p className="dim klein">Optioneel en niet meegeteld: {toonEuro(u.optioneel.reduce((t, r) => t + r.verkoop, 0))} zonder btw</p>}
            </section>
            <section>
              {/* Twee concepten en één definitief, geen versienummers (Nick, 5 nov 2026). */}
              {klantId ? (
                <div className="rij">
                  <button type="button" onClick={() => bewaar("definitief")} disabled={bewaart} className="knop vol">Bewaar als definitief</button>
                  <button type="button" onClick={() => bewaar("concept")} disabled={bewaart} className="knop">Bewaar als concept</button>
                </div>
              ) : (
                <p className="dim">Kies bovenaan een klant om dit te bewaren.</p>
              )}
              {melding && <p role="status" style={{ marginTop: 10 }}>{melding}</p>}
              <PdfKnoppen naam={`Calculatie ${titel || "GRØNN Studio"}`} doel=".calculatie-druk" uit={!u.verkoop} className="rij pdf" crm />
              <p className="dim klein">Op de PDF staan alleen de prijzen, niet je inkoop, opslag of uren.</p>
            </section>
            <details className="uitklap">
              <summary>Wat je na betaling apart zet</summary>
              <dl>
                <Regel t="Leveranciers, met btw" b={w.leveranciers} />
                <Regel t="Btw om af te dragen" b={w.btwAfdragen} />
                <Regel t={`Belasting, ${STANDAARD.reserveBelasting / 100}% van je winst`} b={w.reserve} />
                <Regel t="Vrij voor jou" b={w.vrij} vet />
              </dl>
              <p className="dim klein" style={{ marginTop: 8 }}>Je marge is {toonDecimaal(u.marge, 2)}% van de verkoop. Op je inkoop zit {toonDecimaal(u.opslag, 2)}% opslag.</p>
            </details>
          </aside>
        </div>
      </main>
      <PlanningDruk titel={titel} plan={plan} start={planStart} />

      {/* Wat de klant krijgt: alleen verkoopprijzen. Op het scherm verborgen. */}
      <article className="calculatie-druk hidden bg-white pb-[18mm] text-[11pt] text-op-accent print:block">
        {/* Dezelfde kop als de offerte (Nick, 30 okt 2026: "hou deze layout aan"). */}
        <div className="rounded-b-[24px] bg-[#202020] px-[18mm] pt-[12mm] pb-[8mm]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/woordmerk-primair.svg" alt="GRØNN Studio" className="h-[36px] w-auto" />
          <p className="m-0 mt-5 text-[8pt] font-semibold tracking-[.18em] text-[#ff5b04] uppercase">Vijvers en natuurlijke tuinen · Stein en omgeving</p>
        </div>
        <div className="px-[18mm]">
        {/* Rustiger opbouw (Nick, 5 nov 2026: "erg rommelig"): kop met gegevens, posten als tabel met kolomkoppen, totalen rechts. */}
        <p className="m-0 mt-10 text-[8pt] font-semibold tracking-[.14em] text-gedempt uppercase">Prijsoverzicht</p>
        <h1 className="syne m-0 mt-2 text-[22pt] leading-[1.15]">{naamVoorPrint || "Prijsoverzicht"}</h1>
        {/* Klantnaam, het nummer eronder (Nick, 5 nov 2026); oude nummers in de nieuwe vorm. */}
        {(() => { const vandaag = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Amsterdam" }); const nr = metNieuweNummers(titel).match(/GR-[A-Z]+ \/\/ \d{4}-\d{4}-\d{2,}/)?.[0]?.replace(/\d{4}-\d{4}(?=-\d+$)/, `${vandaag.slice(0, 4)}-${vandaag.slice(5, 7)}${vandaag.slice(8, 10)}`); return nr ? <p className="m-0 mt-1 text-[11pt] text-gedempt">{nr}</p> : null })()}
        <dl className="m-0 mt-5 flex gap-12 border-b border-lijn pb-5 text-[10pt]">
          <div><dt className="text-[8pt] text-gedempt">Datum</dt><dd className="m-0 font-medium">{new Date().toLocaleDateString("nl-NL", { day: "numeric", month: "long", year: "numeric" })}</dd></div>
        </dl>
        {beschrijving.trim() && <TekstOpmaak tekst={beschrijving.trim()} zonderPrijzen className="mt-6 leading-[1.5]" />}
        {(u.arbeid > 0 || regelsVoorKlant.length > 0) && (() => {
          // Arbeid zit in de posten, geen eigen regel (Nick, 5 nov 2026: "niet zo obvious zichtbaar").
          const metA = metArbeid(regelsVoorKlant, u.arbeid, (r) => r.verkoop, (r, verkoop) => ({ ...r, verkoop }))
          const regels = metA ?? regelsVoorKlant
          // Een hoeveelheid alleen waar die iets zegt (niet "1 st"), en de kolom alleen als de meeste regels er een hebben (Nick, 5 nov 2026: "alleen bij waaltjes? beetje gek").
          const hv = (r: (typeof regelsVoorKlant)[number]) => (r.eenheid !== "post" && !(r.brutoHoeveelheid === 1000 && r.eenheid === "st") ? `${toonDecimaal(r.brutoHoeveelheid, 3)} ${r.eenheid}` : "")
          const kolom = regelsVoorKlant.filter((r) => hv(r)).length * 2 > regelsVoorKlant.length
          return (
          <>
            <h2 className="m-0 mt-8 text-[8pt] font-semibold tracking-[.14em] text-gedempt uppercase">Wat er gebeurt</h2>
            <table className="mt-2 w-full table-fixed border-collapse">
              <colgroup><col />{kolom && <col className="w-[30mm]" />}<col className="w-[32mm]" /></colgroup>
              <thead>
                <tr className="border-b-2 border-[#202020] text-[8pt] text-gedempt">
                  <th scope="col" className="pb-1.5 text-left font-semibold">Omschrijving</th>
                  {kolom && <th scope="col" className="pb-1.5 text-right font-semibold">Hoeveelheid</th>}
                  <th scope="col" className="pb-1.5 text-right font-semibold">Excl. btw</th>
                </tr>
              </thead>
              <tbody>
                {perGroep(regels).map((g) => (
                  <Fragment key={g.naam || "alle"}>
                    {g.naam && (
                      <tr><th colSpan={kolom ? 3 : 2} scope="colgroup" className="pt-4 pb-1 text-left text-[10pt] font-semibold">{g.naam}</th></tr>
                    )}
                    {g.rijen.map((r) => (
                      <PostRij key={r.id} t={r.omschrijving || SOORTEN[r.soort].naam} h={kolom ? hv(r) : undefined} b={r.verkoop} />
                    ))}
                    {g.naam && (
                      <tr><td colSpan={kolom ? 2 : 1} className="py-1.5 text-right text-gedempt">Subtotaal {g.naam.toLowerCase()}</td><td className="py-1.5 text-right whitespace-nowrap crm-cijfer font-semibold">{toonEuro(g.rijen.reduce((t, r) => t + r.verkoop, 0))}</td></tr>
                    )}
                  </Fragment>
                ))}
                {!metA && u.arbeid > 0 && <PostRij t="Aanleg" h={kolom ? "" : undefined} b={u.arbeid} />}
              </tbody>
            </table>
          </>
          )
        })()}
        <dl data-blok className="m-0 mt-4 ml-auto grid w-[90mm] gap-1.5">
          {/* De korting zichtbaar, ook die op losse regels (Nick, 5 nov 2026). */}
          {regelKorting > 0 && <Rij t="Prijs zonder korting" b={u.regels.reduce((t, r) => t + r.verkoop, 0) + u.arbeid + regelKorting} />}
          {u.onvoorzien > 0 && <Rij t="Onvoorzien" b={u.onvoorzien} />}
          {u.korting + regelKorting > 0 && <Rij t="Korting" b={-(u.korting + regelKorting)} />}
          <Rij t="Totaal excl. btw" b={u.verkoop} vet />
          {u.btw.map((b) => (
            <Rij key={b.tarief} t={`Btw ${b.tarief / 100} %`} b={b.btw} />
          ))}
          <Rij t="Totaal incl. btw" b={u.totaal} vet />
          {alBetaald > 0 && <Rij t={betaaldTekst.trim() || "Al betaald"} b={-alBetaald} />}
          {alBetaald > 0 && <Rij t="Nog te betalen" b={u.totaal - alBetaald} vet />}
        </dl>
        {/* Betaling (Nick, 2 nov 2026): aanbetaling, factuur materiaal, rest bij oplevering. 5 nov: ook de rest per factuur, niet contant. */}
        <div data-blok className="mt-8">
          <h2 className="m-0 text-[8pt] font-semibold tracking-[.14em] text-gedempt uppercase">Betaling</h2>
          <dl className="m-0 mt-2 grid gap-1.5 border-t-2 border-[#202020] pt-2">
            {alBetaald > 0 && <Rij t={betaaldTekst.trim() || "Aanbetaling, al voldaan"} b={alBetaald} />}
            {materiaalIncl > 0 && <Rij t="Factuur materiaal en overig, incl. btw" b={materiaalIncl} />}
            <Rij t="Rest, factuur bij oplevering" b={Math.max(0, u.totaal - alBetaald - materiaalIncl)} vet />
          </dl>
        </div>
        {plan.some((f) => f.naam.trim()) && (
          <>
            <h2 className="m-0 mt-8 text-[8pt] font-semibold tracking-[.14em] text-gedempt uppercase">Planning</h2>
            <ol className="m-0 mt-2 grid list-none gap-0 border-t-2 border-[#202020] p-0">
              {plan.map((f, i) => f.naam.trim() && (
                <li key={f.id} className="flex justify-between gap-6 border-b border-lijn py-1.5">
                  <span>{f.naam}{f.machines ? ` · ${f.machines}` : ""}</span>
                  <span className="shrink-0">{printDagen[i] ? printDag(printDagen[i].van, printDagen[i].tot) : `${f.dagen.toLocaleString("nl-NL")} dag${f.dagen === 1 ? "" : "en"}`}</span>
                </li>
              ))}
            </ol>
          </>
        )}
        {u.doorKlant.length > 0 && (
          <>
            <h2 className="m-0 mt-8 text-[8pt] font-semibold tracking-[.14em] text-gedempt uppercase">Door de klant zelf uit te voeren, niet in de prijs</h2>
            <ul className="m-0 mt-2 list-none border-t-2 border-[#202020] p-0">
              {u.doorKlant.map((r) => <li key={r.id} className="border-b border-lijn py-1.5">{r.omschrijving || "Werk"}{r.hoeveelheid !== 1000 || r.eenheid !== "st" ? ` · ${toonDecimaal(r.hoeveelheid, 3)} ${r.eenheid}` : ""}</li>)}
            </ul>
          </>
        )}
        {u.optioneel.length > 0 && (
          <>
            <h2 className="m-0 mt-8 text-[8pt] font-semibold tracking-[.14em] text-gedempt uppercase">Optioneel, niet in het totaal</h2>
            <table className="mt-2 w-full table-fixed border-collapse border-t-2 border-[#202020]">
              <colgroup><col /><col className="w-[32mm]" /></colgroup>
              <tbody>
                {u.optioneel.map((r) => <PostRij key={r.id} t={r.omschrijving || SOORTEN[r.soort].naam} b={r.verkoop} />)}
              </tbody>
            </table>
          </>
        )}
        <p className="m-0 mt-10 text-[9pt] leading-[1.5] text-gedempt">Dit is een prijsindicatie, geen factuur. GRØNN Studio · Stein · hello@gronn.studio · gronn.studio</p>
        </div>
      </article>
    </>
  )
}

/** Een bedrag in de zijkant van het rekenblad. */
function Regel({ t, b, vet }: { t: string; b: number; vet?: boolean }) {
  return <div className={vet ? "vet" : undefined}><dt>{t}</dt><dd>{toonEuro(b)}</dd></div>
}

function PostRij({ t, h, b }: { t: string; h?: string; b: number }) {
  return (
    <tr className="border-b border-lijn align-top">
      <td className="py-1.5 pr-3">{t}</td>
      {h !== undefined && <td className="py-1.5 pr-3 text-right whitespace-nowrap text-gedempt crm-cijfer">{h}</td>}
      <td className="py-1.5 text-right whitespace-nowrap crm-cijfer">{toonEuro(b)}</td>
    </tr>
  )
}

function Rij({ t, b, vet }: { t: string; b: number; vet?: boolean }) {
  return (
    <div className={`flex justify-between gap-4 ${vet ? "border-t border-lijn pt-2 font-semibold" : ""}`}>
      <dt>{t}</dt>
      <dd className="m-0 whitespace-nowrap crm-cijfer">{toonEuro(b)}</dd>
    </div>
  )
}
