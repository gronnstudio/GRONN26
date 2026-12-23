"use client"

import { meldGemaild } from "@/app/dashboard/klanten/mail-acties"

/** Opent je mailprogramma met de mail klaar; bij de klant komt te staan dat de mail is klaargezet. */
export function Mail({ href, klantId, wat, className = "knop", children = "Mailen" }: { href: string; klantId: string; wat: string; className?: string; children?: React.ReactNode }) {
  return <a href={href} onClick={() => void meldGemaild(klantId, wat)} className={className}>{children}</a>
}
