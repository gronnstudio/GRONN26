"use client"

import Link from "next/link"
import { useEffect, useRef } from "react"
import { NIEUW } from "@/lib/crm/navigatie"

// Eén knop "Nieuw", één venster met wat je kunt beginnen: midden op het
// scherm op de computer, vanaf de onderkant op de telefoon.
export const OPEN_NIEUW = "crm-nieuw"

export function NieuwVenster() {
  const doos = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const open = () => !doos.current?.open && doos.current?.showModal()
    addEventListener(OPEN_NIEUW, open)
    return () => removeEventListener(OPEN_NIEUW, open)
  }, [])
  const sluit = () => doos.current?.close()

  return (
    <dialog
      ref={doos}
      aria-label="Nieuw"
      onClick={(e) => e.target === e.currentTarget && sluit()}
      className="nieuwvenster"
    >
      <div>
        <h2>Wat komt erbij?</h2>
        <button type="button" onClick={sluit}>Sluit</button>
      </div>
      <ul>
        {NIEUW.map((n) => <li key={n.naam}><Link href={n.href} onClick={sluit}><b>{n.naam}</b><span>{n.uitleg}</span></Link></li>)}
      </ul>
    </dialog>
  )
}
