"use server"

import { revalidatePath } from "next/cache"
import { cookies } from "next/headers"
import { gebeurtenis, leesKlanten, wijzigKlanten } from "@/lib/beheer/klanten"
import type { Klant } from "@/lib/crm/klant"
import { KOEKJE, isEigenaar } from "@/lib/eigenaar"
import { leesOfferte, verlopen, wijzigOfferte } from "@/lib/crm/offerte"

// De klant zegt akkoord via de privélink. Wie de link heeft mag dit; meer kan
// de link niet: hij leest en wijzigt alleen deze ene offerte en zet bij de
// klant het stuk op akkoord.
export async function geefAkkoord(token: string, d: FormData) {
  const naam = String(d.get("naam") ?? "").trim().slice(0, 80)
  if (!naam || d.get("eens") !== "ja") return
  const nu = await leesOfferte(token)
  if (!nu || nu.status !== "open" || verlopen(nu)) return
  const o = await wijzigOfferte(token, (x) => (x.status === "open" ? { ...x, status: "akkoord", akkoord: { naam, op: new Date().toISOString() } } : x))
  if (!o || o.akkoord?.naam !== naam) return
  await wijzigKlanten((lijst) =>
    lijst.map((k) => {
      if (k.id !== o.klantId) return k
      const vroeg = ["Aanvraag", "Opname", "Offerte"].includes(k.fase)
      return {
        ...k,
        fase: vroeg ? "Akkoord" : k.fase,
        stukken: k.stukken.map((s) => (s.link === token ? { ...s, rond: true } : s)),
        activiteit: [gebeurtenis("Stuk", `Offerte ${o.nummer} akkoord via de link, door ${naam}`, "Formulier"), ...k.activiteit].slice(0, 500),
      }
    }),
  )
  revalidatePath(`/offerte/${token}`)
  revalidatePath("/dashboard", "layout")
}

/** De klant heeft de offerte voor zich. Alleen de eerste keer telt, en nooit als Nick zelf kijkt. */
export async function offerteGeopend(token: string) {
  if (await isEigenaar((await cookies()).get(KOEKJE)?.value)) return
  const o = await leesOfferte(token)
  if (!o || o.status !== "open") return
  const nieuw = (k: Klant) => k.id === o.klantId && k.stukken.some((s) => s.link === token && !s.bekeken)
  if (!(await leesKlanten()).some(nieuw)) return
  await wijzigKlanten((lijst) =>
    lijst.map((k) =>
      nieuw(k)
        ? { ...k, stukken: k.stukken.map((s) => (s.link === token ? { ...s, bekeken: new Date().toISOString() } : s)), activiteit: [gebeurtenis("Stuk", `Offerte ${o.nummer} geopend door de klant`, "Formulier"), ...k.activiteit].slice(0, 500) }
        : k,
    ),
  )
}
