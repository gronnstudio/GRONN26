"use server"

import { revalidatePath } from "next/cache"
import { wijzigPapierwinkel } from "@/lib/beheer/papierwinkel"
import { stuk } from "@/lib/crm/papierwinkel"
import { veilig } from "@/lib/crm/samenwerking"
import { eisEigenaar } from "@/lib/crm/toegang"

export async function stukErbij(d: FormData): Promise<string | void> {
  await eisEigenaar()
  const s = { ...stuk(Object.fromEntries(d)), eigen: true }
  const naam = String(d.get("rubriek") ?? "").trim().slice(0, 80) || "Overig"
  if (!s.titel || !s.tekst || !veilig(s.href)) return "Vul een naam in, wat erin staat, en een link die met https:// begint."
  await wijzigPapierwinkel((l) => (l.some((r) => r.naam === naam) ? l.map((r) => (r.naam === naam ? { ...r, stukken: [...r.stukken, s] } : r)) : [...l, { naam, map: "", stukken: [s] }]))
  revalidatePath("/dashboard/papierwinkel")
}

/** Alleen een document dat Nick er zelf bij zette. Het bestand in Drive blijft staan. */
export async function stukWeg(rubriek: string, titel: string, href: string) {
  await eisEigenaar()
  await wijzigPapierwinkel((l) => l.map((r) => (r.naam === rubriek ? { ...r, stukken: r.stukken.filter((s) => !(s.eigen && s.titel === titel && s.href === href)) } : r)))
  revalidatePath("/dashboard/papierwinkel")
}
