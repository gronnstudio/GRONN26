import "server-only"
import { leesJson, schrijfJson, verwijderBestand, wijzigJson } from "@/lib/crm/opslag"
import { haalBerichten, naarE164, voegSamen, type Bericht } from "@/lib/crm/whatsapp"

// Per klant één document met zijn WhatsApp-berichten. Bird bewaart ze maar
// 30 dagen; hier blijven ze zolang de klant bestaat.
const pad = (klantId: string) => `dashboard/whatsapp/${klantId}.json`
const DAG = "dashboard/whatsapp-dag.json"
type Doc = { berichten: Bericht[] }
const leeg = (): Doc => ({ berichten: [] })

export const whatsappAan = () => Boolean(process.env.BIRD_API_KEY)

/** Haalt nieuwe berichten op en bewaart ze. Lukt dat niet, dan zie je wat er al bewaard was. */
export async function leesWhatsapp(k: { id: string; telefoon: string }): Promise<{ berichten: Bericht[]; bijgewerkt: boolean }> {
  const bewaard = (await leesJson<Doc>(pad(k.id), leeg)).berichten
  const nummer = naarE164(k.telefoon)
  const sleutel = process.env.BIRD_API_KEY
  if (!nummer || !sleutel) return { berichten: bewaard, bijgewerkt: false }
  try {
    const nieuw = await haalBerichten(nummer, sleutel)
    const bekend = new Set(bewaard.map((b) => b.id))
    if (nieuw.every((b) => bekend.has(b.id))) return { berichten: bewaard, bijgewerkt: true }
    const d = await wijzigJson<Doc>(pad(k.id), leeg, (oud) => ({ berichten: voegSamen(oud.berichten, nieuw) }))
    return { berichten: d.berichten, bijgewerkt: true }
  } catch (fout) {
    console.error("WhatsApp ophalen mislukt:", fout instanceof Error ? fout.message : "onbekend")
    return { berichten: bewaard, bijgewerkt: false }
  }
}

/** Eén keer per dag alle klanten langs (bij het openen van Vandaag), zodat niets na 30 dagen wegvalt. */
export async function bewaarAlleWhatsapp(klanten: { id: string; telefoon: string }[], vandaag: string) {
  if (!whatsappAan() || (await leesJson(DAG, () => ({ dag: "" }))).dag === vandaag) return
  let gelukt = true
  for (const k of klanten) if (naarE164(k.telefoon)) gelukt = (await leesWhatsapp(k)).bijgewerkt && gelukt
  if (gelukt) await schrijfJson(DAG, { dag: vandaag })
}

export const wisWhatsapp = (klantId: string) => verwijderBestand(pad(klantId))
