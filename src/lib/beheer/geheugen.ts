import "server-only"
import { TODOS } from "@/lib/beheer/data"
import { DOCUMENTEN } from "@/lib/data/legal"

// Wat de assistent weet: dezelfde feiten als de GRØNN Vault (gronn-jarvis.zip,
// 6 okt 2026), plus de vaste to-do's. De klanten komen live uit het CRM (src/lib/crm/context.ts). Alleen op de server.
const VAST = `
# GRØNN Studio
Eenmanszaak van Nick Peters, Stein. KvK 42072154, btw NL005473265B04.
Vijvers en natuurlijke tuinen voor huiseigenaren in Stein en omgeving, met een vaste prijs vooraf.
Facturen en boekhouding in DigiBoox. Geen bedrijfsaansprakelijkheidsverzekering (alleen een fietsverzekering).

# Prijzen en marges (incl. btw)
Vijverdoorlichting €195; najaarsbeurt €250/350/450–650; winterklaar €95–185; bladnet €125/175/250.
Tuinontwerp en tuin aanleggen vanaf €2.500, omvormen vanaf €5.000. Uurloon ±€55–60 ex btw.
Materiaalopslag 10–15% op grote posten, 15–25% op kleine spullen; geen winkelnamen op offertes.
Offertenummer GR-O // JJJJ-MMDD-01; intern overzicht GR-N met hetzelfde nummer.

# Kleine letters
Voorwaarden en privacy vastgesteld 6 okt 2026, nog niet door een jurist getoetst. Bij elke particuliere offerte: voorwaarden, herroepingsformulier, fototoestemming. 14 dagen bedenktijd; geen materialen bestellen binnen die termijn.
`

export function geheugen() {
  const todos = TODOS.map((t) => `- ${t.wat} — ${t.waarom} Kosten: ${t.kosten}${t.dringend ? " (eerst)" : ""}`).join("\n")
  const docs = DOCUMENTEN.map((d) => `- ${d.doc.title}: ${d.doc.status}, versie ${d.doc.updated}`).join("\n")
  return `${VAST}\n# Te doen\n${todos}\n\n# Documenten\n${docs}`
}
