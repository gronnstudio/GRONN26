import "server-only"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { NIEUW_KOEKJE, nieuwePlek } from "./nieuw-dashboard"

/** Doorsturen na een server-actie. Dat gaat niet langs src/proxy.ts, dus hier kiest het koekje oud of nieuw. */
export async function stuurNaar(pad: string, zoek = ""): Promise<never> {
  const nieuw = (await cookies()).has(NIEUW_KOEKJE) ? nieuwePlek(pad) : null
  redirect((nieuw ?? pad) + zoek)
}
