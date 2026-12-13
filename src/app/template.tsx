import { ViewTransition, type ReactNode } from "react"

// Een template wordt bij elke navigatie opnieuw gemaakt (een layout niet),
// dus enter en exit vuren hier. Links met transitionTypes={["schuif"]} laten
// de nieuwe pagina van rechts binnenschuiven (eigenaar, 13 nov 2026); elke
// andere link vervaagt kort (eigenaar, 13 dec
// 2026: "tussen paginas een korte animatie, zodat het soepeltjes uitziet").
// Terug of vooruit in de browser wisselt gewoon, zonder overgang.
// De CSS staat in globals.css (vervaag) en handoff.css (schuif).
export default function Template({ children }: { children: ReactNode }) {
  return (
    <ViewTransition enter={{ schuif: "schuif-in", default: "vervaag-in" }} exit={{ schuif: "schuif-uit", default: "vervaag-uit" }} default="none">
      {/* een eigen ondergrond, zodat de oude pagina niet door de nieuwe heen schijnt tijdens het schuiven */}
      <div className="vt-pagina">{children}</div>
    </ViewTransition>
  )
}
