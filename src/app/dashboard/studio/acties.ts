"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { MAX_BEELDEN, MAX_KIJK, isVideo, mediaPad, legeMontage, schoonBeelden, type Beeld, type Bestand, type Gezicht, type Kijk } from "@/lib/beheer/montage"
import { nieuweId } from "@/lib/beheer/stand"
import { BREIN, FASEN, VORMEN, bedenkWeek, breinVan, leesStudio, monteerPost, schrijfElders, schrijfPost, vindGezichten, vragenVan, vrijeDagen, vulIn, wijzigStudio, type Fase, type StudioPost } from "@/lib/beheer/studio"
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

export async function nieuwIdee(d: FormData) {
  await eisEigenaar()
  const idee = tekst(d, "idee", 1000)
  if (!idee) return "Schrijf eerst je idee op."
  const vorm = VORMEN.find((v) => v === d.get("vorm")) ?? "Reel"
  const id = nieuweId()
  await wijzigStudio((s) => void s.posts.unshift({ id, vorm, fase: "Idee", idee, hook: "", hooks: [], script: "", opnames: "", caption: "", datum: "" }))
  revalidatePath("/dashboard", "layout")
  redirect(`/dashboard/studio/${id}`)
}

/** Claude vult de vrije dagen van de komende week met posts die klaar zijn om te filmen. */
export async function vulWeek(d: FormData) {
  await eisEigenaar()
  const s = await leesStudio()
  const dagen = vrijeDagen(s.posts, vandaagNL())
  if (!dagen.length) return "Je week staat al vol."
  const uit = await bedenkWeek(s.posts, breinVan(s), dagen, tekst(d, "speelt", 1000))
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
  return wijzigPost(id, (p) => {
    p.idee = idee
    p.vorm = VORMEN.find((v) => v === d.get("vorm")) ?? p.vorm
    p.hook = tekst(d, "eigen", 200) || tekst(d, "hook", 200)
    p.script = tekst(d, "script", 5000)
    p.opnames = tekst(d, "opnames", 3000)
    p.caption = tekst(d, "caption", 2200)
    p.datum = /^\d{4}-\d{2}-\d{2}$/.test(datum) ? datum : ""
  })
}

export async function zetFase(id: string, fase: Fase) {
  if (!FASEN.includes(fase)) return
  await wijzigPost(id, (p) => {
    p.fase = fase
    if (fase === "Geplaatst" && !p.datum) p.datum = vandaagNL()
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
  const uit = await schrijfPost(p, breinVan(s), opmerking, d.get("wat") === "opening" && Boolean(p.caption || p.script))
  if (typeof uit === "string") return uit
  return wijzigPost(id, (nu) => {
    if (nu.caption || nu.script || nu.hook) nu.vorige = { hook: nu.hook, hooks: nu.hooks, script: nu.script, opnames: nu.opnames, caption: nu.caption }
    Object.assign(nu, uit, { hook: uit.hooks[0] })
    if (nu.fase === "Idee") nu.fase = "Script"
  })
}

export async function zetVorigeTerug(id: string) {
  await wijzigPost(id, (p) => {
    if (!p.vorige) return
    const { hook, hooks, script, opnames, caption } = p
    Object.assign(p, p.vorige, { vorige: { hook, hooks, script, opnames, caption } })
  })
}

/** Bewaart de lijst beelden terwijl Nick eraan werkt; het scherm heeft hem al. */
export async function bewaarMontage(id: string, beelden: Beeld[], geluid: boolean) {
  return wijzigPost(id, (p) => void (p.montage = { ...(p.montage ?? legeMontage()), beelden: schoonBeelden(beelden), geluid: geluid === true }), true)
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
