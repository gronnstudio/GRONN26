import type { Metadata } from "next"
import { Opening } from "@/components/wereld/opening"
import { opslagAan } from "@/lib/beheer/stand"
import { gids } from "@/lib/data/gidsen"
import { mollieAan } from "@/lib/mollie"
import { gidsenAan } from "@/lib/stempel"
import { GidsFormulier } from "./formulier"

export const metadata: Metadata = {
  title: "Digitale gidsen",
  description: "Acht praktische gidsen als PDF van GRØNN Studio: vijver, moestuin, regenwater, voedselbos, bushcraft, bijen en vlinders, tuinontwerp.",
  alternates: { canonical: "/tuinen/gidsen" },
}

// De kassa voor de digitale gidsen (eigenaar, 31 dec 2026). Vanuit de shop kom je
// hier met ?g=<slug> of ?g=bundel; die keuze staat dan al aan.
export default async function Gidsen({ searchParams }: { searchParams: Promise<{ g?: string }> }) {
  const g = (await searchParams).g ?? "bundel"
  const start = g === "bundel" || gids(g) ? g : "bundel"
  return (
    <>
      <Opening
        label={{ nl: "Shop · digitale gidsen", en: "Shop · digital guides" }}
        titel={{ nl: "Digitale gidsen", en: "Digital guides" }}
        zin="Wat ik in mijn werk leer, in acht gidsen van 27 à 28 pagina's. Met tekeningen, rekenvoorbeelden en werkbladen om te printen."
      />
      <div className="wrap mt-[clamp(48px,6vw,96px)]">
        <GidsFormulier online={mollieAan() && opslagAan() && gidsenAan()} start={start} />
      </div>
    </>
  )
}
