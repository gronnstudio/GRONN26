import "server-only"
import { leesJson, wijzigJson } from "@/lib/crm/opslag"
import type { Rubriek } from "@/lib/crm/papierwinkel"

const PAD = "dashboard/papierwinkel.json"

export const leesPapierwinkel = () => leesJson<Rubriek[]>(PAD, () => [])
export const wijzigPapierwinkel = (f: (l: Rubriek[]) => Rubriek[]) => wijzigJson<Rubriek[]>(PAD, () => [], f)
