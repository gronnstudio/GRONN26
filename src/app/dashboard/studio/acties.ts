"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { MAX_BEELDEN, MAX_KIJK, isVideo, mediaPad, montageVoor, legeMontage, schoonBeelden, type Beeld, type Bestand, type Gezicht, type Kijk } from "@/lib/beheer/montage"
import { nuNL, vroegst } from "@/lib/beheer/inplannen"
import { nieuweId } from "@/lib/beheer/stand"
import { BREIN, FASEN, VORMEN, actief, bedenkIdeeen, bedenkWeek, breinVan, kanInplannen, leesStudio, monteerPost, schrijfElders, schrijfPost, vindGezichten, vragenVan, vrijeDagen, vulIn, wijzigStudio, type Fase, type StudioPost } from "@/lib/beheer/studio"
import { lijstBestanden } from "@/lib/crm/opslag"
import { vandaagNL } from "@/lib/crm/overzicht"
import { eisEigenaar } from "@/lib/crm/toegang"

const tekst = (d: FormData, k: string, n: number) => String(d.get(k) ?? "").replace(/\r\n/g, "\n").trim().slice(0, n)
const WEG = "Deze post bestaat niet meer."

/** Past één post aan. Geeft een zin terug als hij er niet meer is. `stil` ververst de pagina niet. */
async function wijzigPost(id: string, f: (p: StudioPost) => void, stil = false) {
  await eisEigenaar()
  let gevonden = false
  await wijzigStudio((s) => {
    const p = s.posts.find((x) => x.id === id)
    gevonden = Boolean(p)
    if (p) f(p)
  })
  if (!stil) revalidatePath("/dashboard", "layout")
  if (!gevonden) return WEG
}

/** Andere tekst of een andere vorm: wat nog wacht op Metricool is niet meer wat Nick inplande. */
function losPlan(p: StudioPost) {
  if (!p.plan || p.plan.stand === "klaar") return
  p.plan = undefined
  if (p.fase === "Ingepland") p.fase = "Monteren"
}

export async function planIn(id: string, d: FormData) {
  const om = `${tekst(d, "datum", 10)}T${tekst(d, "tijd", 5)}`
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(om) || Number.isNaN(Date.parse(`${om}Z`))) return "Kies een dag en een tijd."
  const eerst = vroegst(nuNL())
  if (om < eerst) return `Dat is te snel. Op zijn vroegst ${eerst.slice(0, 10) === vandaagNL() ? "vandaag" : "morgen"} om ${eerst.slice(11)}.`
  let fout: string | undefined
  const mis = await wijzigPost(id, (p) => {
    fout = undefined
    if (p.plan?.stand === "klaar" && p.plan.om > nuNL()) return void (fout = "Hij staat al in Metricool.")
    if (!kanInplannen(p)) return void (fout = "Er ontbreekt nog iets. Kijk in de lijst hierboven.")
    if (p.montage!.klaar.length > 10) return void (fout = "Meer dan 10 beelden kan niet automatisch. Haal er een paar weg en maak ze opnieuw.")
    p.plan = { om, linkedin: d.get("linkedin") === "on" && Boolean(p.elders?.linkedin), stand: "wacht" }
    p.datum = om.slice(0, 10)
    p.fase = "Ingepland"
  })
  return mis ?? fout
}

export async function haalUitPlanning(id: string) {
  await wijzigPost(id, losPlan)
}

export async function nieuwIdee(d: FormData) {
  await eisEigenaar()
  const idee = tekst(d, "idee", 1000)
  if (!idee) return "Schrijf eerst je idee op."
  const vorm = VORMEN.find((v) => v === d.get("vorm")) ?? "Reel"
  const id = nieuweId()
  await wijzigStudio((s) => void s.posts.unshift({ id, vorm, fase: "Idee", idee, hook: "", hooks: [], script: "", opnames: "", caption: "", datum: "", sinds: vandaagNL() }))
  revalidatePath("/dashboard", "layout")
  redirect(`/dashboard/studio/${id}`)
}

/** Claude vult de vrije dagen van de komende week met posts die klaar zijn om te filmen. */
export async function vulWeek(d: FormData) {
  await eisEigenaar()
  const s = await leesStudio()
  const dagen = vrijeDagen(actief(s.posts, vandaagNL()), vandaagNL())
  if (!dagen.length) return "Je week staat al vol."
  const uit = await bedenkWeek(s.posts, breinVan(s), dagen, tekst(d, "speelt", 1000))
  if (typeof uit === "string") return uit
  await wijzigStudio((nu) => void nu.posts.unshift(...uit.map((p) => ({ ...p, id: nieuweId() }))))
  revalidatePath("/dashboard", "layout")
}

/** Claude legt nieuwe ideeën op de plank. */
export async function meerIdeeen() {
  await eisEigenaar()
  const s = await leesStudio()
  const uit = await bedenkIdeeen(s.posts, breinVan(s), 5, vandaagNL())
  if (typeof uit === "string") return uit
  await wijzigStudio((nu) => void nu.posts.unshift(...uit.map((p) => ({ ...p, id: nieuweId() }))))
  revalidatePath("/dashboard", "layout")
}

export async function beantwoord(id: string, d: FormData) {
  return wijzigPost(id, (p) => vulIn(p, new Map(vragenVan(p).map((v) => [v, tekst(d, v, 200)]))))
}

export async function laatElders(id: string) {
  await eisEigenaar()
  const s = await leesStudio()
  const p = s.posts.find((x) => x.id === id)
  if (!p) return WEG
  const uit = await schrijfElders(p, breinVan(s))
  if (typeof uit === "string") return uit
  return wijzigPost(id, (nu) => void (nu.elders = uit))
}

export async function bewaarPost(id: string, d: FormData) {
  const idee = tekst(d, "idee", 1000)
  if (!idee) return "Het idee mag niet leeg zijn."
  const datum = tekst(d, "datum", 10)
  let oud: StudioPost | undefined
  const mis = await wijzigPost(id, (p) => {
    p.idee = idee
    p.hook = tekst(d, "eigen", 200) || tekst(d, "hook", 200)
    p.script = tekst(d, "script", 5000)
    p.opnames = tekst(d, "opnames", 3000)
    p.caption = tekst(d, "caption", 2200)
    if (d.has("datum")) p.datum = /^\d{4}-\d{2}-\d{2}$/.test(datum) ? datum : ""
    const vorm = VORMEN.find((v) => v === d.get("vorm"))
    oud = undefined
    if (!vorm || vorm === p.vorm) return
    oud = { ...p }
    p.vorm = vorm
    losPlan(p)
    p.oudeVorm = p.caption || p.script ? (p.oudeVorm ?? oud.vorm) : undefined
    if (p.oudeVorm === vorm) p.oudeVorm = undefined
    if (p.caption || p.script || p.hook || p.montage?.beelden.length) p.vorige = { vorm: oud.vorm, hook: p.hook, hooks: p.hooks, script: p.script, opnames: p.opnames, caption: p.caption, montage: p.montage }
    p.elders = undefined
    if (p.montage) p.montage = montageVoor(vorm, p.montage, p.hook, p.script)
  })
  const { oudeVorm: was } = (await leesStudio()).posts.find((x) => x.id === id) ?? {}
  if (mis || !oud || !was) return mis
  // Een andere vorm met tekst erin: Claude schrijft alles om, je eigen opening blijft staan.
  const { hook } = oud
  const vorm = VORMEN.find((v) => v === d.get("vorm"))!
  const uit = await schrijfPost({ ...oud, vorm }, breinVan(await leesStudio()), "", false, was)
  // Lukt het niet, dan zegt het blad zelf dat de tekst nog van de oude vorm is.
  if (typeof uit === "string") return uit
  return wijzigPost(id, (p) => {
    Object.assign(p, uit, { oudeVorm: undefined, hook: hook || uit.hooks[0], hooks: [...new Set([hook, ...uit.hooks])].filter(Boolean).slice(0, 3) })
    if (p.montage) p.montage = montageVoor(vorm, p.montage, p.hook, p.script)
  })
}

/** Een andere stap. Wie terug gaat, haalt hem ook uit de planning; wat al in Metricool staat, moet daar weg. */
function naarFase(p: StudioPost, fase: Fase): string | undefined {
  if (!["Ingepland", "Geplaatst"].includes(fase) && p.plan) {
    if (p.plan.stand === "klaar" && p.plan.om > nuNL()) return "Hij staat al in Metricool. Haal hem daar eerst weg."
    p.plan = undefined
  }
  p.fase = fase
  p.archief = undefined
  if (fase === "Idee") p.sinds = vandaagNL()
  if (fase === "Geplaatst" && !p.datum) p.datum = vandaagNL()
}

export async function zetFase(id: string, fase: Fase) {
  let fout: string | undefined
  if (FASEN.includes(fase)) await wijzigPost(id, (p) => void (fout = naarFase(p, fase)))
  return fout
}

/** Een kaart losgelaten in de Studio: op een stap, op het archief, op een dag of op "Geen dag". */
export async function versleep(id: string, naar: string) {
  const nu = nuNL()
  let fout: string | undefined
  const mis = await wijzigPost(id, (p) => {
    fout = undefined
    if (FASEN.includes(naar as Fase)) return void (fout = naarFase(p, naar as Fase) ?? undefined)
    if (p.plan?.stand === "klaar" && p.plan.om > nu) return void (fout = "Hij staat al in Metricool. Verzet hem daar.")
    if (naar === "Archief") {
      if (p.plan?.stand !== "klaar") losPlan(p)
      p.archief = true
      return
    }
    if (p.fase === "Geplaatst") return void (fout = "Deze is al geplaatst.")
    if (naar === "Geen dag") {
      losPlan(p)
      p.datum = ""
      return
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(naar) || naar < nu.slice(0, 10)) return void (fout = "Kies een dag die nog komt.")
    if (p.plan) {
      // Hij hield zijn tijd; alleen de dag schuift op.
      const om = `${naar}T${p.plan.om.slice(11)}`
      if (om < vroegst(nu)) return void (fout = "Dat is te snel voor Metricool. Kies een latere dag.")
      p.plan = { om, linkedin: p.plan.linkedin, stand: "wacht" }
    }
    p.datum = naar
    if (p.archief || p.fase === "Idee") p.sinds = vandaagNL()
    p.archief = undefined
  })
  return mis ?? fout
}

/** Uit het archief: hij staat weer waar hij stond, en een idee begint opnieuw te tellen. */
export async function haalTerug(id: string) {
  await wijzigPost(id, (p) => {
    p.archief = undefined
    p.sinds = vandaagNL()
  })
}

export async function laatSchrijven(id: string, d: FormData) {
  await eisEigenaar()
  const opmerking = tekst(d, "opmerking", 500).replace(/\n+/g, " ")
  if (opmerking && d.get("onthoud")) await wijzigStudio((s) => {
    const oud = breinVan(s).geleerd.split("\n").filter((r) => r && r !== opmerking)
    // Vol? Dan valt de oudste opmerking eraf.
    while ([...oud, opmerking].join("\n").length > 4000) oud.shift()
    s.brein = { ...s.brein, geleerd: [...oud, opmerking].join("\n") }
  })
  const s = await leesStudio()
  const p = s.posts.find((x) => x.id === id)
  if (!p) return WEG
  const opening = d.get("wat") === "opening" && Boolean(p.caption || p.script)
  const uit = await schrijfPost(p, breinVan(s), opmerking, opening, opening ? undefined : p.oudeVorm)
  if (typeof uit === "string") return uit
  return wijzigPost(id, (nu) => {
    losPlan(nu)
    if (nu.caption || nu.script || nu.hook) nu.vorige = { hook: nu.hook, hooks: nu.hooks, script: nu.script, opnames: nu.opnames, caption: nu.caption }
    Object.assign(nu, uit, { hook: uit.hooks[0] })
    if (!opening) nu.oudeVorm = undefined
    if (nu.fase === "Idee") nu.fase = "Script"
    nu.archief = undefined
  })
}

export async function zetVorigeTerug(id: string) {
  await wijzigPost(id, (p) => {
    if (!p.vorige) return
    losPlan(p)
    const { hook, hooks, script, opnames, caption, vorm, montage } = p
    const anders = p.vorige.vorm && p.vorige.vorm !== vorm
    Object.assign(p, p.vorige, { vorige: { hook, hooks, script, opnames, caption, ...(anders && { vorm, montage }) } })
    if (anders) p.elders = p.oudeVorm = undefined
  })
}

/** Bewaart de lijst beelden terwijl Nick eraan werkt; het scherm heeft hem al. */
export async function bewaarMontage(id: string, beelden: Beeld[], geluid: boolean) {
  return wijzigPost(id, (p) => void (p.montage = { ...(p.montage ?? legeMontage()), beelden: schoonBeelden(beelden).slice(0, p.vorm === "Foto" ? 1 : MAX_BEELDEN), geluid: geluid === true }), true)
}

/** De gemaakte video of carrousel staat in de opslag. */
export async function bewaarKlaar(id: string, paden: string[]) {
  const klaar = Array.isArray(paden) ? paden.map(String).filter(mediaPad).slice(0, MAX_BEELDEN) : []
  return wijzigPost(id, (p) => {
    p.montage = { ...(p.montage ?? legeMontage()), klaar }
    if (FASEN.indexOf(p.fase) < FASEN.indexOf("Monteren")) p.fase = "Monteren"
  })
}

export async function laatMonteren(id: string, bestanden: Bestand[], kijk: Kijk[], opmerking: string): Promise<Beeld[] | string> {
  await eisEigenaar()
  const s = await leesStudio()
  const p = s.posts.find((x) => x.id === id)
  if (!p) return WEG
  const lijst = (Array.isArray(bestanden) ? bestanden : [])
    .filter((b) => mediaPad(String(b.pad)))
    .slice(0, MAX_BEELDEN)
    .map((b) => ({ nr: Number(b.nr), pad: b.pad, soort: isVideo(b.pad) ? ("video" as const) : ("foto" as const), duur: Number(b.duur) || 0, geluid: b.geluid.slice(0, 60).map(([a, z]) => [Number(a), Number(z)] as [number, number]) }))
  const beelden = (Array.isArray(kijk) ? kijk : []).slice(0, MAX_KIJK).map((k) => ({ nr: Number(k.nr), tijd: Number(k.tijd), jpg: String(k.jpg) }))
  if (!lijst.length || !beelden.length) return "Zet er eerst een opname bij."
  return monteerPost(p, breinVan(s), lijst, beelden, String(opmerking).trim().slice(0, 500))
}

/** De nieuwste foto's en video's uit de opslag, om uit te kiezen. */
export async function mediaLijst(): Promise<string[]> {
  await eisEigenaar()
  return (await lijstBestanden("media/")).sort((a, b) => +b.datum - +a.datum).slice(0, 60).map((b) => b.pad)
}

export async function verwijderPost(id: string, d: FormData) {
  await eisEigenaar()
  if (tekst(d, "bevestig", 20).toLowerCase() !== "verwijderen") return "Typ het woord verwijderen."
  await wijzigStudio((s) => void (s.posts = s.posts.filter((p) => p.id !== id)))
  revalidatePath("/dashboard", "layout")
  redirect("/dashboard/studio")
}

export async function bewaarBrein(d: FormData) {
  await eisEigenaar()
  await wijzigStudio((s) => void (s.brein = Object.fromEntries(BREIN.map((b) => [b.sleutel, tekst(d, b.sleutel, 4000)]))))
  revalidatePath("/dashboard", "layout")
}

/** Waar het gezicht zit op elk stilstaand beeld, zodat het overal op dezelfde hoogte komt. */
export async function zoekGezichten(beelden: string[]): Promise<(Gezicht | null)[] | string> {
  await eisEigenaar()
  const lijst = (Array.isArray(beelden) ? beelden : []).slice(0, MAX_BEELDEN).map(String)
  return lijst.length ? vindGezichten(lijst) : []
}
