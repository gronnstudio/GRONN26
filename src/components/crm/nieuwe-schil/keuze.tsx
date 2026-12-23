"use client"

import { usePathname } from "next/navigation"
import { useState } from "react"
import { Schil } from "@/components/crm/schil"
import type { Treffer } from "@/components/crm/zoekvenster"
import { isNieuwPad } from "@/lib/crm/nieuw-dashboard"
import { NieuweSchil } from "./schil"

/** Oud of nieuw menu. Het koekje beslist (src/proxy.ts); een adres onder /dashboard/nieuw is altijd nieuw. */
export function SchilKeuze({ nieuw, ...props }: { nieuw: boolean; index: Treffer[]; tellers: { vandaag: number; aanvragen: number; facturen: number }; namen: Record<string, string>; children: React.ReactNode }) {
  const pad = usePathname()
  // Vastgehouden: wie vanuit het nieuwe dashboard naar een bestaand scherm klikt, houdt het nieuwe menu.
  const [begin] = useState(nieuw || isNieuwPad(pad))
  if (begin || isNieuwPad(pad)) return <NieuweSchil index={props.index} tellers={props.tellers}>{props.children}</NieuweSchil>
  return <Schil {...props} />
}
