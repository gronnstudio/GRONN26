"use server"

import { revalidatePath } from "next/cache"
import { gebeurtenis, normaliseer, wijzigKlanten, type Klant } from "@/lib/beheer/klanten"
import { bewaarTeksten } from "@/lib/beheer/teksten"
import { leesCenten } from "@/lib/crm/geld"
import { eisEigenaar } from "@/lib/crm/toegang"

// Wat er in het dossier aan de zijkant bewaard wordt. normaliseer kijkt elke waarde na.

const veld = (d: FormData, naam: string, n: number) => String(d.get(naam) ?? "").trim().slice(0, n)

async function pasAan(id: string, f: (k: Klant) => Klant) {
  await eisEigenaar()
  await wijzigKlanten((lijst) => lijst.map((k) => (k.id === id ? normaliseer(f(k)) : k)))
  revalidatePath("/dashboard", "layout")
}

export async function bewaarDossier(id: string, d: FormData): Promise<string | void> {
  const km = veld(d, "km", 3)
  if (km && !/^\d{1,3}$/.test(km)) return "Vul de afstand in hele kilometers in."
  const doorlichting = leesCenten(veld(d, "doorlichting", 12)) ?? 0
  await pasAan(id, (k) => ({
    ...k,
    dossier: {
      dienst: veld(d, "dienst", 20) as Klant["dossier"]["dienst"],
      groep: veld(d, "groep", 40) as Klant["dossier"]["groep"],
      seizoen: veld(d, "seizoen", 20),
      beeld: veld(d, "beeld", 20) as Klant["dossier"]["beeld"],
      doorlichting,
      verreken: doorlichting > 0 && d.has("verreken"),
      akkoord: d.has("akkoord"),
      schoon: d.has("schoon"),
      concept: k.dossier.concept,
      ...(km ? { km: Number(km) } : {}),
    },
  }))
}

export async function bewaarConcept(id: string, d: FormData): Promise<string | void> {
  const concept = veld(d, "concept", 2000)
  if (!concept) return "Schrijf eerst een bericht."
  await pasAan(id, (k) => ({ ...k, dossier: { ...k.dossier, concept } }))
}

/** Een eigen concept weg: gebruikt komt op de tijdlijn, weggegooid niet. */
export async function conceptWeg(id: string, gebruikt: boolean) {
  await pasAan(id, (k) => ({
    ...k,
    dossier: { ...k.dossier, concept: "" },
    activiteit: gebruikt && k.dossier.concept ? [gebeurtenis("Gesprek", `Bericht goedgekeurd: ${k.dossier.concept}`), ...k.activiteit].slice(0, 500) : k.activiteit,
  }))
}

/** Hoeveel uren Nick per seizoen heeft, per dienst. */
export async function bewaarCapaciteit(d: FormData) {
  await eisEigenaar()
  const uren = (naam: string) => Math.min(2000, Math.max(0, Math.round(Number(veld(d, naam, 5)) || 0)))
  await bewaarTeksten({ capaciteit: { Ontwerp: uren("Ontwerp"), Aanleg: uren("Aanleg"), Onderhoud: uren("Onderhoud") } })
  revalidatePath("/dashboard", "layout")
}
