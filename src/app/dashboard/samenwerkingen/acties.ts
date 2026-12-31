"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { wijzigSamenwerkingen } from "@/lib/beheer/samenwerkingen"
import { nieuweSamenwerking, veilig, type Samenwerking } from "@/lib/crm/samenwerking"
import { vandaagNL } from "@/lib/crm/overzicht"
import { eisEigenaar } from "@/lib/crm/toegang"

async function pasAan(id: string, f: (s: Samenwerking) => Samenwerking) {
  await eisEigenaar()
  await wijzigSamenwerkingen((l) => l.map((s) => (s.id === id ? f(s) : s)))
  revalidatePath("/dashboard/samenwerkingen")
}

const veld = (d: FormData, n: string, lang: number) => String(d.get(n) ?? "").trim().slice(0, lang)

export async function partnerErbij(d: FormData): Promise<string | void> {
  await eisEigenaar()
  const naam = veld(d, "naam", 80)
  if (!naam) return "Vul de naam van de partner in."
  let id = ""
  await wijzigSamenwerkingen((l) => {
    const s = nieuweSamenwerking(naam, veld(d, "sub", 160), vandaagNL(), l.map((x) => x.id))
    id = s.id
    return [...l, s]
  })
  revalidatePath("/dashboard", "layout")
  redirect(`/dashboard/samenwerkingen?met=${id}`)
}

export async function zetStand(id: string, d: FormData) {
  await pasAan(id, (s) => ({ ...s, stand: veld(d, "stand", 1000), datum: vandaagNL() }))
}

export async function afspraakErbij(id: string, d: FormData): Promise<string | void> {
  const r = { titel: veld(d, "titel", 120), tekst: veld(d, "tekst", 2000), eigen: true }
  if (!r.titel || !r.tekst) return "Vul allebei de velden in."
  await pasAan(id, (s) => ({ ...s, afspraken: [...s.afspraken, r] }))
}

export async function documentErbij(id: string, d: FormData): Promise<string | void> {
  const r = { titel: veld(d, "titel", 120), tekst: "", href: veld(d, "href", 500), eigen: true }
  if (!r.titel || !veilig(r.href)) return "Vul een naam in en een link die met https:// begint."
  await pasAan(id, (s) => ({ ...s, bestanden: [...s.bestanden, r] }))
}

export async function regelWeg(id: string, soort: "afspraken" | "bestanden", titel: string) {
  await pasAan(id, (s) => ({ ...s, [soort]: s[soort].filter((r) => !(r.eigen && r.titel === titel)) }))
}

export async function puntKlaar(id: string, punt: string, klaar: boolean) {
  await pasAan(id, (s) => ({ ...s, punten: s.punten.map((p) => (p.id === punt ? { ...p, klaar } : p)) }))
}

export async function puntErbij(id: string, d: FormData) {
  const naam = veld(d, "naam", 160)
  if (!naam) return
  await pasAan(id, (s) => ({ ...s, punten: [...s.punten, { id: crypto.randomUUID(), groep: veld(d, "groep", 60) || "Nog te doen", naam, uitleg: "", wie: veld(d, "wie", 60), klaar: false, eigen: true }] }))
}

/** Alleen een punt dat Nick er zelf bij zette. */
export async function puntWeg(id: string, punt: string) {
  await pasAan(id, (s) => ({ ...s, punten: s.punten.filter((p) => !(p.id === punt && p.eigen)) }))
}
