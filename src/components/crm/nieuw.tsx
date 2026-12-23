"use client"

import Link from "next/link"
import { useEffect, useRef } from "react"
import { NIEUW } from "@/lib/crm/navigatie"
import { Icoon } from "./iconen"

// Eén knop "Nieuw", één venster met wat je kunt beginnen: midden op het
// scherm op de computer, vanaf de onderkant op de telefoon.
export const OPEN_NIEUW = "crm-nieuw"

export function NieuwKnop() {
  return (
    <button type="button" onClick={() => dispatchEvent(new Event(OPEN_NIEUW))} className="crm-knop max-lg:hidden">
      Nieuw
    </button>
  )
}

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
      className="crm-paneel m-auto w-[min(420px,100vw)] max-w-none p-0 text-inkt backdrop:bg-black/40 max-sm:mb-0 max-sm:w-full max-sm:rounded-b-none max-sm:pb-[env(safe-area-inset-bottom)]"
    >
      <div className="flex items-center justify-between py-2 pr-2 pl-5">
        <h2 className="m-0 text-[16px] font-semibold">Nieuw</h2>
        <button type="button" onClick={sluit} aria-label="Sluiten" className="crm-knop-stil size-[44px] !px-0">
          <Icoon naam="sluit" />
        </button>
      </div>
      <ul className="m-0 list-none p-0 pb-2">
        {NIEUW.map((n) => (
          <li key={n.naam} className="border-t border-lijn">
            <Link href={n.href} onClick={sluit} className="block px-5 py-3 hover:bg-grond">
              <span className="block font-semibold">{n.naam}</span>
              <span className="block text-[13px] text-gedempt">{n.uitleg}</span>
            </Link>
          </li>
        ))}
      </ul>
    </dialog>
  )
}
