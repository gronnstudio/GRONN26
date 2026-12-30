"use client"

import { useEffect } from "react"
import { offerteGeopend } from "./acties"

/** Meldt vanuit de browser dat de offerte open staat. Niet op de server: WhatsApp en mail halen een link zelf al op voor het voorbeeldje. */
export function Geopend({ token }: { token: string }) {
  useEffect(() => {
    offerteGeopend(token).catch(() => {})
  }, [token])
  return null
}
