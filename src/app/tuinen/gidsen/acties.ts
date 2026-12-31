"use server"

import { headers } from "next/headers"
import { redirect } from "next/navigation"
import { BUNDEL_PRIJS, GIDSEN, GIDS_PRIJS, gids } from "@/lib/data/gidsen"
import { leesStand, nieuweId, opslagAan, schrijfStand } from "@/lib/beheer/stand"
import { maakBetaling, mollieAan } from "@/lib/mollie"
import { gidsenAan } from "@/lib/stempel"

export type Uitkomst = { fout?: string }

const kort = (v: FormDataEntryValue | null, n: number) => String(v ?? "").trim().slice(0, n)

// Eén gids of de bundel; de prijs komt van de server, nooit uit het formulier.
export async function koopGids(_: Uitkomst, d: FormData): Promise<Uitkomst> {
  if (!mollieAan() || !opslagAan() || !gidsenAan()) return { fout: "Online kopen staat nu uit. App Nick op 06 18 11 80 14." }
  if (d.get("website")) return {}
  const keuze = kort(d.get("gids"), 40)
  const bundel = keuze === "bundel"
  const een = bundel ? undefined : gids(keuze)
  if (!bundel && !een) return { fout: "Kies een gids." }
  const naam = kort(d.get("naam"), 80)
  const email = kort(d.get("email"), 160)
  if (!naam || !/^\S+@\S+\.\S+$/.test(email)) return { fout: "Vul je naam en e-mail in." }
  if (!d.get("akkoord")) return { fout: "Ga akkoord met de voorwaarden om te kopen." }
  if (!d.get("direct")) return { fout: "Vink aan dat je de gids meteen wilt downloaden." }

  const id = nieuweId()
  const h = await headers()
  const basis = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`
  const lokaal = /localhost|127\.0\.0\.1/.test(basis)
  const bedrag = bundel ? BUNDEL_PRIJS : GIDS_PRIJS
  let checkout: string | undefined
  try {
    const b = await maakBetaling({
      bedrag,
      omschrijving: bundel ? "Digitale gidsen GRØNN, alle acht" : `Digitale gids GRØNN: ${een!.titel}`,
      terug: `${basis}/tuinen/gidsen/klaar?b=${id}`,
      webhook: lokaal ? undefined : `${basis}/api/mollie`,
      bestelling: id,
    })
    checkout = b._links.checkout?.href
    const s = await leesStand()
    s.gidsen.unshift({ id, datum: new Date().toISOString(), gidsen: bundel ? GIDSEN.map((g) => g.slug) : [een!.slug], bundel, bedrag, naam, email, mollie: b.id, status: "open" })
    await schrijfStand(s)
  } catch (e) {
    console.error(e)
    return { fout: "Betalen lukt nu niet. Probeer het zo nog eens." }
  }
  if (!checkout) return { fout: "Betalen lukt nu niet. Probeer het zo nog eens." }
  redirect(checkout)
}
