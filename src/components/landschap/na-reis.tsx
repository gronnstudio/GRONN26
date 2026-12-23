"use client"

import Image from "next/image"
import Link from "next/link"
import { useEffect, useRef, useState, type PointerEvent } from "react"
import { Foto } from "@/components/foto"
import { Pijl } from "@/components/pijl"
import { T } from "@/components/taal"
import { WERK } from "@/components/werk/projecten"
import type { L } from "@/lib/i18n"
import "./na-reis.css"

// Het vel dat na de 3D-reis over de avondtuin schuift (23 dec 2026, naar guywolfs.nl,
// dat Nick stuurde): de projecten als strook die je opzij sleept, en de diensten als
// lijst naast één groot beeld dat met de regel meewisselt. Onder het vel komt de
// avondtuin terug, met de voet erop.

export type Dienst = { href: string; naam: L; tags: L[]; beeld: string }

/** Slepen met de muis; vegen, scrollen en Tab doet de browser zelf. */
function Strook() {
  const ref = useRef<HTMLUListElement>(null)
  const wijzer = useRef<HTMLSpanElement>(null)
  const greep = useRef<{ x: number; links: number; ver: boolean } | null>(null)

  const volg = (e: PointerEvent) => {
    const w = wijzer.current
    if (!w || e.pointerType !== "mouse") return
    w.style.translate = `${e.clientX}px ${e.clientY}px`
    w.dataset.zicht = ""
  }
  const laat = () => {
    const el = ref.current
    if (!greep.current || !el) return
    el.removeAttribute("data-sleept")
    // na het loslaten naar de dichtstbijzijnde kaart; de klik die nog komt telt niet als er gesleept is
    const rand = parseFloat(getComputedStyle(el).paddingLeft)
    const plekken = [...el.children].map((k) => (k as HTMLElement).offsetLeft - rand)
    const doel = plekken.reduce((a, b) => (Math.abs(b - el.scrollLeft) < Math.abs(a - el.scrollLeft) ? b : a))
    const stil = document.documentElement.classList.contains("stil") || matchMedia("(prefers-reduced-motion: reduce)").matches
    if (greep.current.ver) el.scrollTo({ left: doel, behavior: stil ? "instant" : "smooth" })
    setTimeout(() => { greep.current = null })
  }

  useEffect(() => {
    addEventListener("pointerup", laat)
    addEventListener("pointercancel", laat)
    return () => {
      removeEventListener("pointerup", laat)
      removeEventListener("pointercancel", laat)
    }
  }, [])

  return (
    <>
      <ul
        ref={ref}
        className="nr-strook"
        onPointerDown={(e) => {
          if (e.pointerType !== "mouse" || e.button) return
          greep.current = { x: e.clientX, links: e.currentTarget.scrollLeft, ver: false }
        }}
        onPointerMove={(e) => {
          volg(e)
          const g = greep.current
          if (!g || !e.buttons) return
          const d = e.clientX - g.x
          if (Math.abs(d) > 6) { g.ver = true; e.currentTarget.dataset.sleept = "" }
          if (g.ver) e.currentTarget.scrollLeft = g.links - d
        }}
        onPointerLeave={() => wijzer.current?.removeAttribute("data-zicht")}
        onDragStart={(e) => e.preventDefault()}
        onClickCapture={(e) => { if (greep.current?.ver) e.preventDefault() }}
      >
        {WERK.map((p) => (
          <li key={p.href}>
            <Link href={p.href} className="nr-kaart" draggable={false}>
              <Foto foto={p.foto} sizes="(min-width: 1024px) 760px, 82vw" className="nr-beeld" />
              <span className="ls-h3"><T t={p.naam} /></span>
              <span className="nr-plek">{p.plaats}, {p.jaar}</span>
            </Link>
          </li>
        ))}
      </ul>
      <span ref={wijzer} className="nr-wijzer" aria-hidden><Pijl richting="w" /><Pijl richting="e" /></span>
    </>
  )
}

function Diensten({ diensten }: { diensten: Dienst[] }) {
  const ref = useRef<HTMLUListElement>(null)
  const [nu, setNu] = useState(0)

  useEffect(() => {
    const rijen = [...(ref.current?.children ?? [])]
    // de rij die door het midden van het scherm loopt, kiest het beeld
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => { if (e.isIntersecting) setNu(rijen.indexOf(e.target)) }),
      { rootMargin: "-50% 0px -50% 0px" },
    )
    rijen.forEach((r) => io.observe(r))
    return () => io.disconnect()
  }, [])

  return (
    <div className="nr-diensten">
      <ul ref={ref}>
        {diensten.map((d, i) => (
          <li key={d.naam.nl} data-nu={i === nu || undefined}>
            <Link href={d.href} className="nr-dienst" onPointerEnter={() => setNu(i)} onFocus={() => setNu(i)}>
              <span className="nr-beeld nr-beeld-rij"><Image src={d.beeld} alt="" fill sizes="(min-width: 1024px) 1px, 92vw" /></span>
              <span className="nr-naam"><T t={d.naam} /> <Pijl richting="e" /></span>
              <span className="nr-tags">{d.tags.map((t, n) => <span key={t.nl}>{n ? ", " : ""}<T t={t} /></span>)}</span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="nr-plak" aria-hidden>
        {diensten.map((d, i) => (
          <Image key={d.beeld} src={d.beeld} alt="" fill sizes="(min-width: 1024px) 640px, 1px" data-nu={i === nu || undefined} />
        ))}
      </div>
    </div>
  )
}

export function NaReis({ diensten }: { diensten: Dienst[] }) {
  return (
    <div className="nr">
      <section aria-labelledby="nr-werk">
        <div className="ls-raster nr-kop">
          <h2 id="nr-werk" className="ls-h1"><T t={{ nl: "Gemaakt werk", en: "Completed work" }} /></h2>
          <Link href="/werk" className="ls-knop ls-knop-lijn"><T t={{ nl: "Bekijk al het werk", en: "See all work" }} /></Link>
        </div>
        <Strook />
      </section>
      <section className="ls-raster" aria-labelledby="nr-diensten">
        <h2 id="nr-diensten" className="ls-h1 nr-kop"><T t={{ nl: "Wat ik doe", en: "What I do" }} /></h2>
        <Diensten diensten={diensten} />
      </section>
    </div>
  )
}
