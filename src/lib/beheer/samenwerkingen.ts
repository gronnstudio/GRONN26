import "server-only"
import { leesJson, wijzigJson } from "@/lib/crm/opslag"
import type { Samenwerking } from "@/lib/crm/samenwerking"

const PAD = "dashboard/samenwerkingen.json"

export const leesSamenwerkingen = () => leesJson<Samenwerking[]>(PAD, () => [])
export const wijzigSamenwerkingen = (f: (l: Samenwerking[]) => Samenwerking[]) => wijzigJson<Samenwerking[]>(PAD, () => [], f)
