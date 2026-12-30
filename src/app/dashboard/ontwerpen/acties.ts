"use server"

import { revalidatePath } from "next/cache"
import { gebeurtenis, wijzigKlanten, type Klant } from "@/lib/beheer/klanten"
import { ontwerpBestand } from "@/lib/crm/ontwerpen"
import { verwijderBestand } from "@/lib/crm/opslag"
import { eisEigenaar } from "@/lib/crm/toegang"

const log = (k: Klant, tekst: string): Klant => ({ ...k, activiteit: [gebeurtenis("Klant", tekst), ...k.activiteit].slice(0, 500) })

/** Een andere naam, of een andere klant. */
export async function wijzigOntwerp(klantId: string, id: string, d: FormData) {
  await eisEigenaar()
  const naam = String(d.get("naam") ?? "").trim().slice(0, 80)
  const naar = String(d.get("klantId") ?? "") || klantId
  if (!naam) return "Vul een naam in."
  await wijzigKlanten((lijst) => {
    const o = lijst.find((k) => k.id === klantId)?.ontwerpen.find((x) => x.id === id)
    if (!o || !lijst.some((k) => k.id === naar)) return lijst
    const nieuw = { ...o, naam }
    if (naar === klantId) return lijst.map((k) => (k.id === klantId ? { ...k, ontwerpen: k.ontwerpen.map((x) => (x.id === id ? nieuw : x)) } : k))
    return lijst.map((k) => (k.id === klantId ? { ...k, ontwerpen: k.ontwerpen.filter((x) => x.id !== id) } : k.id === naar ? log({ ...k, ontwerpen: [nieuw, ...k.ontwerpen] }, `Ontwerp "${naam}" toegevoegd`) : k))
  })
  revalidatePath("/dashboard", "layout")
}

export async function ontwerpWeg(klantId: string, id: string) {
  await eisEigenaar()
  let bestand = ""
  await wijzigKlanten((lijst) =>
    lijst.map((k) => {
      const o = k.id === klantId ? k.ontwerpen.find((x) => x.id === id) : undefined
      if (!o) return k
      if (o.ext) bestand = ontwerpBestand(o.id, o.ext)
      return { ...k, ontwerpen: k.ontwerpen.filter((x) => x.id !== id) }
    }),
  )
  if (bestand) await verwijderBestand(bestand)
  revalidatePath("/dashboard", "layout")
}
