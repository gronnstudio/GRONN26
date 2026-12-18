import { LabLijst } from "@/components/architect/lab"
import { WERK } from "@/components/werk/projecten"

// Beginsituatie, ontwerpkeuze en wat er gemaakt is, in rijen zoals overal op de
// site (Nicks prompt, 15 dec 2026). De tekst staat in WERK (projecten.ts).
export function ProjectKort({ href }: { href: string }) {
  const p = WERK.find((w) => w.href === href)
  if (!p) return null
  return (
    <div className="ls project-kort">
      <LabLijst
        kop={{ nl: "In het kort", en: "In short" }}
        rijen={[
          [{ nl: "Beginsituatie", en: "Starting point" }, p.kort.begin],
          [{ nl: "Keuze", en: "Choice" }, p.kort.keuze],
          [{ nl: "Gemaakt", en: "Made" }, p.kort.gemaakt],
        ]}
      />
    </div>
  )
}
