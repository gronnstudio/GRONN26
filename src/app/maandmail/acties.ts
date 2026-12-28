"use server"

import { headers } from "next/headers"
import { redirect } from "next/navigation"
import { leesStand, nieuweId, opslagAan, wijzigStand } from "@/lib/beheer/stand"
import { MAANDMAIL_PRIJS } from "@/lib/data/maandmail"
import { zegOp } from "@/lib/maandmail"
import { mailAan } from "@/lib/mail"
import { incassoAan, maakBetaling, maakKlant } from "@/lib/mollie"

export type Uitkomst = { fout?: string }
const kort = (v: FormDataEntryValue | null, n: number) => String(v ?? "").trim().slice(0, n)
const NIET = "Bestellen lukt nu niet. Probeer het zo nog eens."

export async function bestel(_: Uitkomst, d: FormData): Promise<Uitkomst> {
  if (d.get("website")) return {}
  const naam = kort(d.get("naam"), 80)
  const email = kort(d.get("email"), 160).toLowerCase()
  if (!naam || !/^\S+@\S+\.\S+$/.test(email)) return { fout: "Vul je naam en e-mail in." }
  if (!d.get("akkoord")) return { fout: "Ga akkoord met de incasso en de voorwaarden om te bestellen." }
  if (!opslagAan() || !mailAan() || !(await incassoAan())) return { fout: NIET }
  if ((await leesStand()).leden.some((l) => l.email === email && l.status === "actief")) return { fout: "Met dit adres krijg je de maandmail al. Je vindt je abonnement via de knop in je welkomstmail." }

  const id = nieuweId()
  const h = await headers()
  const basis = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`
  let checkout: string | undefined
  try {
    const klant = await maakKlant(naam, email)
    const b = await maakBetaling({
      bedrag: MAANDMAIL_PRIJS,
      omschrijving: "GRØNN maandmail, 1 jaar",
      terug: `${basis}/maandmail/lid?l=${id}`,
      webhook: /localhost|127\.0\.0\.1/.test(basis) ? undefined : `${basis}/api/mollie`,
      bestelling: id,
      klant: klant.id,
    })
    checkout = b._links.checkout?.href
    await wijzigStand((s) => { s.leden.unshift({ id, datum: new Date().toISOString(), naam, email, klant: klant.id, mollie: b.id, betaald: [], status: "open" }) })
  } catch (e) {
    console.error(e)
    return { fout: NIET }
  }
  if (!checkout) return { fout: NIET }
  redirect(checkout)
}

export async function opzeggen(id: string) {
  await zegOp(id)
  redirect(`/maandmail/lid?l=${encodeURIComponent(id)}`)
}
