"use client"

import { useRouter } from "next/navigation"

// Terug en Volgende bovenaan elke pagina (Nick, 30 okt 2026): makkelijker dan
// in het kruimelpad mikken. Gewoon de geschiedenis van de browser.
export function TerugVooruit() {
  const router = useRouter()
  const knop = "grid min-h-[32px] cursor-pointer place-items-center rounded-full px-2.5 text-[13px] text-gedempt hover:text-inkt"
  return (
    <div className="flex shrink-0 gap-1.5">
      <button type="button" onClick={() => router.back()} className={knop}>Terug</button>
      <button type="button" onClick={() => router.forward()} className={knop}>Volgende</button>
    </div>
  )
}
