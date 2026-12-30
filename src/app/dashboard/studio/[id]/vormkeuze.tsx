"use client"

import { useRef } from "react"
import { useFormStatus } from "react-dom"
import type { Soort } from "@/lib/beheer/instagram-cijfers"

const VORMEN: Soort[] = ["Foto", "Carrousel", "Reel"]

/** Reel, carrousel of foto. Een tik bewaart wat je typte en past meteen de hele post aan (eigenaar, 30 dec 2026). */
export function VormKeuze({ vorm, geschreven }: { vorm: Soort; geschreven: boolean }) {
  const veld = useRef<HTMLInputElement>(null)
  const { pending, data } = useFormStatus()
  const straks = pending ? data.get("vorm") : vorm
  return (
    <div className="kiesvorm">
      <input ref={veld} type="hidden" name="vorm" defaultValue={vorm} />
      <div role="group" aria-label="Wat wordt het?">
        {VORMEN.map((v) => (
          <button key={v} type="button" aria-pressed={v === straks} disabled={pending} onClick={() => {
            if (v === vorm || !veld.current) return
            veld.current.value = v
            veld.current.form?.requestSubmit()
          }}>{v}</button>
        ))}
      </div>
      <p className="dim" role="status">{pending && straks !== vorm && geschreven ? `Claude maakt er een ${String(straks).toLowerCase()} van. Dat duurt even.` : ""}</p>
    </div>
  )
}
