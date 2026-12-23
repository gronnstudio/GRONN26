"use client"

import { useRef } from "react"
import { useFormStatus } from "react-dom"
import { meld } from "../melding"

/** Een knop voor een server-actie: dicht zolang hij bezig is, zodat een tweede tik niets dubbel doet. */
export function Knop({ children, className = "knop", ...rest }: React.ComponentProps<"button">) {
  const { pending } = useFormStatus()
  return (
    <button {...rest} disabled={pending} className={className}>{children}</button>
  )
}

/** Eén knop die één ding doet, met daarna een korte melding dat het gebeurd is. */
export function Doe({ actie, klaar, className, children }: { actie: () => Promise<void>; klaar?: string; className?: string; children: React.ReactNode }) {
  return (
    <form
      action={async () => {
        await actie()
        if (klaar) meld(klaar)
      }}
    >
      <Knop className={className}>{children}</Knop>
    </form>
  )
}

/** Een knop die een venster met een formulier opent. Het venster gaat pas dicht als het bewaard is. */
export function Venster({ knop, className = "knop", titel, uitleg, bewaar = "Opslaan", actie, begin = false, children }: { knop: string; className?: string; titel: string; uitleg?: string; bewaar?: string; actie: (d: FormData) => Promise<void>; begin?: boolean; children: React.ReactNode }) {
  const doos = useRef<HTMLDialogElement | null>(null)
  const eerste = useRef(begin)
  return (
    <>
      <button type="button" className={className} onClick={() => doos.current?.showModal()}>{knop}</button>
      <dialog
        ref={(d) => {
          doos.current = d
          if (d && eerste.current && !d.open) {
            eerste.current = false
            d.showModal()
          }
        }}
        aria-label={titel}
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
      >
        <form
          action={async (d) => {
            await actie(d)
            doos.current?.close()
            meld("Opgeslagen")
          }}
        >
          <h2>{titel}</h2>
          {uitleg && <p className="dim">{uitleg}</p>}
          <div className="velden">{children}</div>
          <div className="rij">
            <Knop className="knop vol">{bewaar}</Knop>
            <button type="button" className="knop" onClick={() => doos.current?.close()}>Niet doen</button>
          </div>
        </form>
      </dialog>
    </>
  )
}
