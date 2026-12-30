"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { nieuweId } from "@/lib/beheer/stand"
import { BREIN, FASEN, VORMEN, breinVan, leesStudio, schrijfPost, wijzigStudio, type Fase, type StudioPost } from "@/lib/beheer/studio"
import { vandaagNL } from "@/lib/crm/overzicht"
import { eisEigenaar } from "@/lib/crm/toegang"

const tekst = (d: FormData, k: string, n: number) => String(d.get(k) ?? "").replace(/\r\n/g, "\n").trim().slice(0, n)
const WEG = "Deze post bestaat niet meer."

/** Past één post aan. Geeft een zin terug als hij er niet meer is. */
async function wijzigPost(id: string, f: (p: StudioPost) => void) {
  await eisEigenaar()
  let gevonden = false
  await wijzigStudio((s) => {
    const p = s.posts.find((x) => x.id === id)
    gevonden = Boolean(p)
    if (p) f(p)
  })
  revalidatePath("/dashboard", "layout")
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
  const s = await leesStudio()
  const p = s.posts.find((x) => x.id === id)
  if (!p) return WEG
  const uit = await schrijfPost(p, breinVan(s), tekst(d, "opmerking", 500))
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
