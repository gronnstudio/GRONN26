"use server"

import { revalidatePath } from "next/cache"
import { gebeurtenis, leesKlanten, normaliseer, wijzigKlanten, type Klant } from "@/lib/beheer/klanten"
import { leesStand, nieuweId, schrijfStand } from "@/lib/beheer/stand"
import { leesUren, schrijfUren } from "@/lib/beheer/uren"
import { maakVoorstel, type Terug, type Voorstel } from "@/lib/crm/greun"
import { vandaagNL } from "@/lib/crm/overzicht"
import { eisEigenaar } from "@/lib/crm/toegang"
import { metFase } from "@/lib/crm/werkdag"

// Wat Greun klaarzette en Nick bevestigde. Het voorstel komt uit de browser terug en wordt hier
// opnieuw nagekeken. Elk voorstel is terug te draaien; `Terug` is wat daarvoor nodig is.

const pasAan = (id: string, f: (k: Klant) => Klant) => wijzigKlanten((lijst) => lijst.map((k) => (k.id === id ? f(k) : k)))

export async function doeVoorstel(ruw: Voorstel): Promise<{ terug: Terug } | { fout: string }> {
  await eisEigenaar()
  const klanten = await leesKlanten()
  const v = maakVoorstel(String(ruw?.soort), ruw, klanten)
  if (typeof v === "string") return { fout: v }
  let terug: Terug
  if (v.soort === "notitie") {
    const g = gebeurtenis(v.als, v.tekst)
    await pasAan(v.klantId, (k) => ({ ...k, activiteit: [g, ...k.activiteit].slice(0, 500) }))
    terug = { soort: "notitie", klantId: v.klantId, id: g.id }
  } else if (v.soort === "stap") {
    const k = klanten.find((x) => x.id === v.klantId)!
    terug = { soort: "stap", klantId: k.id, stap: k.volgende, datum: k.opvolgen }
    await pasAan(k.id, (x) => ({ ...x, volgende: v.stap, opvolgen: v.datum }))
  } else if (v.soort === "fase") {
    const k = klanten.find((x) => x.id === v.klantId)!
    terug = { soort: "fase", klantId: k.id, fase: k.fase }
    await zetFase(k.id, v.fase)
  } else if (v.soort === "uren") {
    const id = crypto.randomUUID()
    await schrijfUren([{ id, datum: v.datum, soort: v.als, klant: v.klant, wat: v.wat, uren: v.uren }, ...(await leesUren())])
    terug = { soort: "uren", id }
  } else if (v.soort === "agenda") {
    const id = nieuweId()
    const s = await leesStand()
    s.planning.push({ id, datum: v.datum, wat: v.wat })
    await schrijfStand(s)
    terug = { soort: "agenda", id }
  } else {
    const id = crypto.randomUUID()
    const klant = normaliseer({ id, naam: v.naam, wat: v.wat, plaats: v.plaats, bron: "Anders", aangemaakt: vandaagNL(), activiteit: [gebeurtenis("Klant", "Klant aangemaakt")] })
    await wijzigKlanten((lijst) => [klant, ...lijst])
    terug = { soort: "klant", id }
  }
  revalidatePath("/dashboard", "layout")
  return { terug }
}

const zetFase = (id: string, fase: Klant["fase"]) =>
  pasAan(id, (k) => (k.fase === fase ? k : { ...metFase(k, fase, vandaagNL()), activiteit: [gebeurtenis("Fase", `${k.fase} → ${fase}`), ...k.activiteit].slice(0, 500) }))

export async function draaiTerug(t: Terug): Promise<string | void> {
  await eisEigenaar()
  if (t.soort === "notitie") await pasAan(t.klantId, (k) => ({ ...k, activiteit: k.activiteit.filter((g) => g.id !== t.id) }))
  else if (t.soort === "stap") await pasAan(t.klantId, (k) => ({ ...k, volgende: String(t.stap).slice(0, 300), opvolgen: /^\d{4}-\d{2}-\d{2}$/.test(t.datum) ? t.datum : "" }))
  else if (t.soort === "fase") {
    const nagekeken = maakVoorstel("fase", t, await leesKlanten())
    if (typeof nagekeken === "string") return nagekeken
    await zetFase(t.klantId, t.fase)
  } else if (t.soort === "uren") await schrijfUren((await leesUren()).filter((r) => r.id !== t.id))
  else if (t.soort === "agenda") {
    const s = await leesStand()
    s.planning = s.planning.filter((p) => p.id !== t.id)
    await schrijfStand(s)
  } else if (t.soort === "klant") {
    // Alleen zolang er nog niets bij staat: daarna is het een echte klantkaart.
    const k = (await leesKlanten()).find((x) => x.id === t.id)
    if (k && (k.stukken.length || k.tuinen.length || k.calculaties.length || k.projecten.length || k.activiteit.length > 1)) return "Er staat al iets bij deze klant. Verwijder hem op de klantpagina."
    await wijzigKlanten((lijst) => lijst.filter((x) => x.id !== t.id))
  }
  revalidatePath("/dashboard", "layout")
}
