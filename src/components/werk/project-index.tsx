import Link from "next/link"
import { T } from "@/components/taal"
import { Beeld } from "@/components/landschap/beeld"
import type { Beeld as BeeldData } from "@/components/landschap/beelden"
import { WERK } from "./projecten"
import "./project-index.css"

/* Werk, sectie 1 (Nick koos de projectindex, 17 dec 2026): zoals een landschapsbureau
   zijn werk toont. Label, kop, daaronder alle projecten als lijst met dunne lijnen:
   project, plaats, soort, jaar. Bij hover of focus een kleine foto; op de telefoon
   staat die klein rechts in de regel. Nieuwste bovenaan. */
export function ProjectIndex() {
  const lijst = [...WERK].reverse()
  return (
    <section className="pi ls-raster" aria-labelledby="pi-kop">
      <p className="ls-label"><T t={{ nl: "Werk", en: "Work" }} /></p>
      <h1 id="pi-kop" className="pi-kop"><T t={{ nl: "Vijvers, tuinen en wat ik maakte.", en: "Ponds, gardens and what I made." }} /></h1>
      <div className="pi-tabel">
        <p className="pi-rij pi-hoofd" aria-hidden>
          <span><T t={{ nl: "Project", en: "Project" }} /></span>
          <span><T t={{ nl: "Plaats", en: "Place" }} /></span>
          <span><T t={{ nl: "Soort", en: "Type" }} /></span>
          <span className="pi-jaar"><T t={{ nl: "Jaar", en: "Year" }} /></span>
        </p>
        <ul className="pi-lijst">
          {lijst.map((p) => {
            const beeld: BeeldData = { ...p.foto, soort: "project", brandpunt: p.brandpunt }
            return (
              <li key={p.href}>
                <Link href={p.href} className="pi-rij" transitionTypes={["schuif"]}>
                  <span className="pi-naam"><T t={p.naam} /></span>
                  <span>{p.plaats !== "—" ? p.plaats : ""}</span>
                  <span><T t={p.type} /></span>
                  <span className="pi-jaar">{p.jaar}</span>
                  <span className="pi-foto" aria-hidden><Beeld beeld={beeld} sizes="240px" decoratief /></span>
                </Link>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
