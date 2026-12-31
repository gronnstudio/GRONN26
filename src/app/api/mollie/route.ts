import { NextResponse, type NextRequest } from "next/server"
import { leesStand, wijzigStand, type Stand } from "@/lib/beheer/stand"
import { bestelMail, bonMail, gidsMail } from "@/lib/bevestiging"
import { meldLid } from "@/lib/maandmail"
import { mailAan, stuurBevestiging } from "@/lib/mail"
import { haalBetaling } from "@/lib/mollie"

// Een borderpakket, een cadeaubon of digitale gidsen; alle drie houden hun Mollie-id bij.
const zoek = (s: Stand, id: string) => s.bestellingen.find((x) => x.mollie === id) ?? s.bonnen.find((x) => x.mollie === id) ?? s.gidsen.find((x) => x.mollie === id)

// Mollie meldt hier dat een betaling veranderde (alleen een id). De status
// halen we zelf op bij Mollie, zodat niemand een bestelling op betaald kan zetten.
export async function POST(request: NextRequest) {
  const id = String((await request.formData().catch(() => null))?.get("id") ?? "")
  if (!/^tr_\w+$/.test(id)) return new NextResponse(null, { status: 400 })
  const b = await haalBetaling(id)
  if (!b) return new NextResponse(null, { status: 404 })
  const status = b.status === "paid" ? "betaald" : ["canceled", "expired", "failed"].includes(b.status) ? "mislukt" : "open"
  const stand = await leesStand()
  // De maandmail heeft een klantnummer: de eerste betaling en elke jaarlijkse incasso.
  if (b.customerId && stand.leden.some((l) => l.klant === b.customerId)) {
    try {
      await meldLid(b, status)
      return new NextResponse(null, { status: 200 })
    } catch (e) {
      console.error("Maandmail bijwerken mislukt", e)
      return new NextResponse(null, { status: 500 })
    }
  }
  const bekend = zoek(stand, id)
  if (!bekend) return new NextResponse(null, { status: 200 })

  // De mail gaat alleen bij de overgang naar betaald: een oude bestelling krijgt er geen.
  const wordtBetaald = status === "betaald" && bekend.status !== "betaald"
  if (bekend.status !== status) {
    await wijzigStand((s) => {
      const x = zoek(s, id)
      if (!x) return
      x.status = status
      if (wordtBetaald) x.mail = "wacht"
    })
  }
  if (!mailAan() || !(wordtBetaald || (status === "betaald" && bekend.mail === "wacht"))) return new NextResponse(null, { status: 200 })

  // Eerst staat de betaling vast, dan pas de mail. Lukt die niet, dan meldt Mollie
  // zich na een 500 later opnieuw en proberen we het nog eens.
  try {
    await stuurBevestiging("pakket" in bekend ? bestelMail(bekend) : "gidsen" in bekend ? gidsMail(bekend) : bonMail(bekend), `bevestiging-${bekend.id}`)
    await wijzigStand((s) => {
      const x = zoek(s, id)
      if (x) x.mail = "verstuurd"
    })
  } catch (e) {
    console.error("Bevestigingsmail mislukt", e)
    return new NextResponse(null, { status: 500 })
  }
  return new NextResponse(null, { status: 200 })
}
