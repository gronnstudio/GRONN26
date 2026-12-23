"use client"

import { useEffect, useRef } from "react"

// Op de telefoon passen niet alle tabbladen naast elkaar: schuif het gekozen tabblad in beeld.
export function TabInBeeld({ actief }: { actief: string }) {
  const hier = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const rij = hier.current?.parentElement
    const tab = rij?.querySelector<HTMLElement>("[data-tab]")
    if (rij && tab) rij.scrollLeft = tab.offsetLeft - (rij.clientWidth - tab.offsetWidth) / 2
  }, [actief])
  return <span ref={hier} hidden />
}
