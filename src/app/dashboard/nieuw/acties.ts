"use server"

import { revalidatePath } from "next/cache"
import { gebeurtenis, wijzigKlanten, type Klant } from "@/lib/beheer/klanten"
import { plusDagen, vandaagNL } from "@/lib/crm/overzicht"
import { normaliseerProject, type Project } from "@/lib/crm/project"
import { eisEigenaar } from "@/lib/crm/toegang"

// Wat het nieuwe dashboard extra kan. De rest gaat via de bestaande acties van klanten, uren en
// planning, zodat oud en nieuw dezelfde gegevens op dezelfde manier wijzigen.

async function pasAan(id: string, f: (k: Klant) => Klant) {
  await eisEigenaar()
  await wijzigKlanten((lijst) => lijst.map((k) => (k.id === id ? f(k) : k)))
  revalidatePath("/dashboard", "layout")
}
const log = (k: Klant, tekst: string): Klant => ({ ...k, activiteit: [gebeurtenis("Gesprek", tekst), ...k.activiteit].slice(0, 500) })
const veld = (d: FormData, naam: string, n: number) => String(d.get(naam) ?? "").trim().slice(0, n)

/** De stap van een klant schuift naar morgen. */
export async function stapMorgen(id: string) {
  await pasAan(id, (k) => ({ ...k, opvolgen: plusDagen(vandaagNL(), 1) }))
}

/** Naar de offerte gevraagd: op de tijdlijn, en over een week staat de klant weer op Vandaag. */
export async function offerteGevraagd(id: string, dagen: number) {
  const later = Math.min(60, Math.max(1, Math.round(dagen) || 1))
  await pasAan(id, (k) => {
    const nieuw = { ...k, volgende: k.volgende || "Bellen over de offerte", opvolgen: plusDagen(vandaagNL(), later) }
    return later > 1 ? log(nieuw, "Naar de offerte gevraagd") : nieuw
  })
}

/** Gebeld of gesproken: wat er gezegd is op de tijdlijn, en meteen de volgende stap. */
export async function gesprek(id: string, d: FormData) {
  const tekst = veld(d, "tekst", 1000)
  const volgende = veld(d, "volgende", 300)
  const opvolgen = veld(d, "opvolgen", 10)
  if (!tekst && !volgende) return
  await pasAan(id, (k) => {
    const uit = tekst ? log(k, tekst) : k
    return volgende ? { ...uit, volgende, opvolgen: /^\d{4}-\d{2}-\d{2}$/.test(opvolgen) ? opvolgen : "" } : uit
  })
}

/** Het lopende project van een klant; is dat er nog niet, dan komt het er met deze stap bij. */
function metProject(k: Klant, f: (p: Project) => Project): Klant {
  const lopend = k.projecten.find((p) => !p.opgeleverd)
  if (lopend) return { ...k, projecten: k.projecten.map((p) => (p.id === lopend.id ? normaliseerProject(f(p)) : p)) }
  return { ...k, projecten: [...k.projecten, normaliseerProject(f(normaliseerProject({ titel: k.wat || k.naam })))] }
}

export async function taakErbij(id: string, d: FormData) {
  const naam = veld(d, "naam", 80)
  if (!naam) return
  await pasAan(id, (k) => metProject(k, (p) => ({ ...p, taken: [...p.taken, { id: crypto.randomUUID(), naam, dagen: 1, klaar: false }] })))
}

const opTaak = (id: string, projectId: string, f: (p: Project) => Project) => pasAan(id, (k) => ({ ...k, projecten: k.projecten.map((p) => (p.id === projectId ? f(p) : p)) }))

/** De stand gaat mee, zodat twee keer tikken niet terugzet wat je net afvinkte. */
export async function taakKlaar(id: string, projectId: string, taakId: string, klaar: boolean) {
  await opTaak(id, projectId, (p) => ({ ...p, taken: p.taken.map((t) => (t.id === taakId ? { ...t, klaar } : t)) }))
}

export async function taakWeg(id: string, projectId: string, taakId: string) {
  await opTaak(id, projectId, (p) => ({ ...p, taken: p.taken.filter((t) => t.id !== taakId) }))
}
