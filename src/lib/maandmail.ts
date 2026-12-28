import "server-only"
import { lidGestoptMail, lidMail } from "./bevestiging"
import { leesStand, wijzigStand, type Lid } from "./beheer/stand"
import { MAANDMAIL_PRIJS, jaarLater, terugBijOpzeggen } from "./data/maandmail"
import { stuurBevestiging, stuurMail } from "./mail"
import { haalVanLijst, zetOpLijst } from "./mailinglijst"
import { maakAbonnement, stopAbonnement, type MollieBetaling } from "./mollie"

const vandaag = () => new Date().toISOString().slice(0, 10)

/** Een lid bijwerken en de nieuwe stand teruggeven. */
async function zet(klant: string, f: (l: Lid) => void) {
  await wijzigStand((s) => {
    const l = s.leden.find((x) => x.klant === klant)
    if (l) f(l)
  })
}

// Mollie meldt een betaling van een abonnee. Elke stap mag twee keer: mislukt er iets,
// dan antwoordt de webhook met 500 en meldt Mollie zich later opnieuw.
export async function meldLid(b: MollieBetaling, status: "betaald" | "mislukt" | "open") {
  const klant = b.customerId!
  const lees = async () => (await leesStand()).leden.find((l) => l.klant === klant)!
  const lid = await lees()
  const teruggeboekt = Number(b.amountChargedBack?.value ?? 0) > 0

  if (teruggeboekt || (status === "mislukt" && lid.status === "actief")) {
    // Een incasso ging niet door of is teruggehaald: stoppen, niet blijven proberen.
    if (lid.status !== "actief") return
    if (lid.abonnement) await stopAbonnement(klant, lid.abonnement).catch(() => {}) // kan al gestopt zijn door Mollie
    await haalVanLijst(lid.email, "Maandmail")
    return zet(klant, (l) => { l.status = "mislukt" })
  }
  if (status === "mislukt" && lid.status === "open") return zet(klant, (l) => { l.status = "mislukt" })
  if (status !== "betaald") return

  if (!lid.betaald.includes(b.id)) {
    const eerste = !b.subscriptionId
    await zet(klant, (l) => {
      if (l.betaald.includes(b.id)) return
      l.betaald.push(b.id)
      l.tot = jaarLater(l.tot ?? vandaag())
      if (l.status !== "gestopt") l.status = "actief"
      if (eerste) l.mail = "wacht"
    })
  }
  const nu = await lees()
  if (nu.status !== "actief") return
  if (!nu.abonnement) {
    const { id } = await maakAbonnement({ klant, bedrag: MAANDMAIL_PRIJS, start: nu.tot!, omschrijving: "GRØNN maandmail, 1 jaar", webhook: "https://gronn.studio/api/mollie", sleutel: `maandmail-${nu.id}` })
    await zet(klant, (l) => { l.abonnement = id })
  }
  if (nu.mail === "wacht") {
    await zetOpLijst(nu.email, "Maandmail")
    await haalVanLijst(nu.email, "Mailinglijst")
    await stuurBevestiging(lidMail(nu), `maandmail-${nu.id}`)
    await zet(klant, (l) => { l.mail = "verstuurd" })
  }
}

/** Wie heeft opgezegd krijgt de mails tot het einde van het betaalde jaar. Dit haalt ze daarna van de lijst. */
export async function ruimLijstOp() {
  const weg = (await leesStand()).leden.filter((l) => l.status === "gestopt" && l.tot && l.tot < vandaag())
  for (const l of weg) await haalVanLijst(l.email, "Maandmail")
}

/** Opzeggen of herroepen vanaf de eigen pagina. Terugbetalen doet Nick zelf in Mollie. */
export async function zegOp(id: string) {
  const lid = (await leesStand()).leden.find((l) => l.id === id)
  if (!lid || lid.status !== "actief" || !lid.tot) return
  if (lid.abonnement) await stopAbonnement(lid.klant, lid.abonnement)
  const terug = terugBijOpzeggen(lid.datum, lid.tot, vandaag())
  await zet(lid.klant, (l) => {
    l.status = "gestopt"
    if (terug) l.terug = terug
  })
  // Vanaf hier is het opgezegd; een storing bij de mail mag dat niet als mislukt laten zien.
  try {
    if (terug) await haalVanLijst(lid.email, "Maandmail")
    await stuurMail(lidGestoptMail({ ...lid, terug: terug || undefined }), `maandmail-stop-${lid.id}`)
  } catch (e) {
    console.error("Mail na opzeggen mislukt", e)
  }
}
