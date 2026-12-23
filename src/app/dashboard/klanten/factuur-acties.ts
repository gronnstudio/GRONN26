"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { gebeurtenis, leesKlanten, wijzigKlanten, type Klant } from "@/lib/beheer/klanten"
import { BTW_TARIEVEN } from "@/lib/crm/calculatie"
import { bewaarFactuur, leesFactuur, nieuwToken, type Factuur } from "@/lib/crm/factuur"
import { factuurTotaal, termijnRegels, type FactuurRegel } from "@/lib/crm/factuur-reken"
import { leesBp, leesCenten, zonderProcent, type Bp } from "@/lib/crm/geld"
import { leesOfferte } from "@/lib/crm/offerte"
import { eisEigenaar } from "@/lib/crm/toegang"
import { maakBetaallink, mollieAan } from "@/lib/mollie"

const tekst = (d: FormData, k: string, n: number) => String(d.get(k) ?? "").trim().slice(0, n)
const log = (k: Klant, t: string): Klant => ({ ...k, activiteit: [gebeurtenis("Stuk", t), ...k.activiteit].slice(0, 500) })

/**
 * Een factuur maken (Nick koos "Facturen in het dashboard", 5 nov 2026): een
 * termijn uit een akkoorde offerte (percentage), of een vrije regel. Het
 * nummer is voorgesteld maar aan te passen, zodat het aansluit op DigiBoox.
 */
export async function maakFactuur(klantId: string, d: FormData): Promise<string | void> {
  await eisEigenaar()
  const klanten = await leesKlanten()
  const k = klanten.find((x) => x.id === klantId)
  const nummer = tekst(d, "nummer", 40)
  const datum = /^\d{4}-\d{2}-\d{2}$/.test(tekst(d, "datum", 10)) ? tekst(d, "datum", 10) : ""
  if (!k || !nummer || !datum) return "Vul een factuurnummer en een datum in."
  // Hetzelfde nummer twee keer kan niet: een factuurnummer is uniek in de hele administratie.
  if (klanten.some((x) => x.stukken.some((s) => s.soort === "Factuur" && s.nummer.trim().toLowerCase() === nummer.toLowerCase()))) return `Nummer ${nummer} bestaat al. Kies een ander nummer.`

  const bron = tekst(d, "bron", 40)
  let regels: FactuurRegel[] = []
  let offerte: Factuur["offerte"]
  let termijn: Bp | undefined
  let titel = tekst(d, "titel", 120)
  if (bron) {
    const o = await leesOfferte(bron)
    const deel = leesBp(tekst(d, "procent", 8))
    if (!o || o.klantId !== k.id || !deel || deel <= 0 || deel > 10000) return "Vul een deel in tussen 0 en 100%."
    // Eerdere termijnen van deze offerte: samen niet boven 100 %.
    const eerder = (await Promise.all(k.stukken.filter((s) => s.factuur).map((s) => leesFactuur(s.factuur!)))).filter((f): f is Factuur => !!f && f.offerte?.token === o.token && !!f.deel)
    const r = termijnRegels(o, deel, tekst(d, "label", 60), eerder.map((f) => ({ deel: f.deel!, regels: f.regels })))
    if (!r) return "Van deze offerte is al zoveel gefactureerd dat dit deel er niet meer bij past."
    regels = r
    termijn = deel
    offerte = { nummer: o.nummer, token: o.token }
    titel ||= o.titel
  } else {
    const ingevoerd = leesCenten(tekst(d, "bedrag", 20))
    const btw = (leesBp(tekst(d, "btw", 4)) ?? 2100) as Bp
    const omschrijving = tekst(d, "omschrijving", 200)
    if (!ingevoerd || !omschrijving || !BTW_TARIEVEN.includes(btw)) return "Vul een omschrijving en een bedrag in."
    regels = [{ omschrijving, bedrag: tekst(d, "metbtw", 1) === "1" ? zonderProcent(ingevoerd, btw) : ingevoerd, btw }]
  }
  if (!regels.length) return "Er staat niets op deze factuur."
  const som = factuurTotaal(regels)
  if (som.totaal <= 0) return "Het bedrag moet hoger zijn dan nul."

  const token = nieuwToken()
  const stuk = { id: crypto.randomUUID(), soort: "Factuur" as const, nummer, bedrag: som.totaal / 100, datum, factuur: token, ...(offerte && termijn ? { termijn: { offerte: offerte.token, deel: termijn } } : {}) }
  // Eerst het nummer en de termijn vastleggen, en daarbij alles nog eens tellen: twee
  // gelijktijdige aanvragen lezen dezelfde stand, maar schrijven na elkaar (Codex, PR #215).
  let gelukt = false
  await wijzigKlanten((lijst) => {
    gelukt = false
    const x = lijst.find((y) => y.id === k.id)
    if (!x) return lijst
    if (lijst.some((y) => y.stukken.some((s) => s.soort === "Factuur" && s.nummer.trim().toLowerCase() === nummer.toLowerCase()))) return lijst
    if (stuk.termijn) {
      // De offerte kan intussen weggegooid zijn (PR #220): dan geen termijnfactuur meer.
      if (!x.stukken.some((s) => s.soort === "Offerte" && s.link === stuk.termijn!.offerte)) return lijst
      const al = x.stukken.reduce((t, s) => t + (s.termijn?.offerte === stuk.termijn!.offerte ? s.termijn.deel : 0), 0)
      if (al + stuk.termijn.deel > 10000) return lijst
    }
    gelukt = true
    return lijst.map((y) => (y.id === k.id ? log({ ...y, stukken: [...y.stukken, stuk].sort((a, b) => a.datum.localeCompare(b.datum)) }, `${offerte ? "Termijnfactuur" : "Factuur"} ${nummer} gemaakt`) : y))
  })
  if (!gelukt) return "De factuur is niet gemaakt: het nummer of dit deel van de offerte is intussen al gebruikt."

  const basis = "https://gronn.studio"
  let betaallink: string | undefined
  if (mollieAan()) {
    // Zonder link is de factuur ook goed (IBAN of overmaken); een storing bij Mollie houdt hem niet tegen.
    betaallink = (await maakBetaallink({ bedrag: som.totaal / 100, omschrijving: `Factuur ${nummer} GRØNN Studio`, terug: `${basis}/factuur/${token}?betaald=1` }).catch(() => null)) ?? undefined
  }
  const f: Factuur = {
    token,
    klantId: k.id,
    soort: offerte ? "Termijnfactuur" : "Factuur",
    nummer,
    datum,
    klant: k.bedrijf || k.naam,
    adres: [k.adres, k.plaats].filter(Boolean).join(", "),
    titel: titel || "Werkzaamheden",
    ...(offerte ? { offerte, deel: termijn } : {}),
    regels,
    btw: som.btw,
    totaal: som.totaal,
    ...(betaallink ? { betaallink } : {}),
  }
  try {
    await bewaarFactuur(f)
  } catch (fout) {
    // Zonder document geen verwijzing: de kaart terug zoals hij was, zodat nummer en termijn weer vrij zijn (Codex, PR #215).
    await wijzigKlanten((lijst) => lijst.map((y) => (y.id === k.id ? { ...y, stukken: y.stukken.filter((s) => s.factuur !== token) } : y)))
    throw fout
  }
  revalidatePath("/dashboard", "layout")
  redirect(`/dashboard/klanten/${k.id}?tab=stukken`)
}
