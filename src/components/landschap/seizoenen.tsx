"use client"

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react"
import Image from "next/image"
import { T } from "@/components/taal"
import type { L } from "@/lib/i18n"
import { useTaal } from "@/components/taal-klant"
import "./seizoenen.css"

// De opening als één tuin door de seizoenen (Nick, 16 dec 2026: "iets dat zich kan
// meten aan Understory"). Dezelfde tuin met vijver van plantdag tot jaar tien; bij
// het scrollen blijft het beeld staan en wisselt het seizoen. AI-sfeerbeelden,
// geen eigen werk, dus er mag tekst over. Minder beweging: geen overvloeier, de
// seizoenen wisselen nog wel bij het scrollen, en alles staat ook als lijst in de
// kaart rechtsonder.

type Seizoen = { id: string; woord: L; jaar: L; zin: L; alt: L }

const SEIZOENEN: Seizoen[] = [
  { id: "lente", woord: { nl: "Lente", en: "Spring" }, jaar: { nl: "Jaar 0", en: "Year 0" }, zin: { nl: "Plantdag. Jonge planten, een laag mulch en veel geduld.", en: "Planting day. Young plants, a layer of mulch and a lot of patience." }, alt: { nl: "Een pas aangelegde tuin met vijver, grote keien en een zitmuur in het vroege voorjaar", en: "A newly built garden with a pond, large boulders and a seat wall in early spring" } },
  { id: "zomer", woord: { nl: "Zomer", en: "Summer" }, jaar: { nl: "Jaar 2", en: "Year 2" }, zin: { nl: "De borders sluiten zich en de vijver vindt zijn evenwicht.", en: "The borders close up and the pond finds its balance." }, alt: { nl: "Dezelfde tuin in de zomer, met volle borders en waterlelies", en: "The same garden in summer, with full borders and water lilies" } },
  { id: "herfst", woord: { nl: "Herfst", en: "Autumn" }, jaar: { nl: "Jaar 5", en: "Year 5" }, zin: { nl: "Zaadhoofden voor de vogels, helder water, kleur tot laat in het jaar.", en: "Seed heads for the birds, clear water, colour until late in the year." }, alt: { nl: "Dezelfde tuin in de herfst, met gouden grassen en zaadhoofden", en: "The same garden in autumn, with golden grasses and seed heads" } },
  { id: "winter", woord: { nl: "Winter", en: "Winter" }, jaar: { nl: "Jaar 10", en: "Year 10" }, zin: { nl: "In rust, maar met structuur. En elk jaar een beetje mooier.", en: "At rest, but with structure. And a little better every year." }, alt: { nl: "Dezelfde tuin in de winter, met berijpte grassen en stil water", en: "The same garden in winter, with frosted grasses and still water" } },
]

// Sectie 2 loopt door in hetzelfde beeld (Nick, 16 dec 2026: "kora hero naar sectie 2
// transite ... van zomer en dat beeld doortrekken en dan die 3 vragen ... in
// glassmorphism"; 21:34 "vanuit winter doorscrollt ... dezelfde transitie als kora"). Het
// winterbeeld blijft staan, gaat naar de volle breedte en vervaagt; daarna het vervolg erover.
const SEIZOEN_DEEL = 0.55

// Het vijfde beeld hoort ín de reeks, direct na winter (Nick, 17 dec 2026: "dat vijfde
// beeld moet dan na winter, niet eronder"): `slot` is de inhoud, `slotBeeld` het beeld.
// Sinds 17 dec 21:56 (Nick: "dezelfde rust maar wel met een groot woord") heeft die stap
// dezelfde opbouw als de seizoenen: groot woord, kop linksonder, klein blok rechtsonder.
// De kop zelf wisselt via data-slot (.sz-kop-slot in de `over`).
export type Slot = { woord: L; jaar: L; zin: L; beeld: string }
export function Seizoenen({ over, vervolg, slot, children }: { over: ReactNode; vervolg?: ReactNode; slot?: Slot; children?: ReactNode }) {
  // breedte zonder schuifbalk, zodat --kolom precies gelijk is aan het raster
  useEffect(() => {
    const zet = () => document.documentElement.style.setProperty("--vw", `${document.documentElement.clientWidth}px`)
    zet()
    addEventListener("resize", zet)
    return () => removeEventListener("resize", zet)
  }, [])
  const heeftVervolg = !!vervolg
  const heeftSlot = !!slot
  const ref = useRef<HTMLElement>(null)
  const [stap, setStap] = useState(0)
  const [verder, setVerder] = useState(-1)
  const taal = useTaal()

  useEffect(() => {
    const el = ref.current
    if (!el) return
    let frame = 0
    const zet = () => {
      frame = 0
      const r = el.getBoundingClientRect()
      // met vervolg schuift sectie 3 het laatste scherm over het beeld heen: daar staat alles al stil
      const weg = r.height - innerHeight * (heeftVervolg ? 2 : 1)
      const p = weg > 0 ? Math.min(1, Math.max(0, -r.top / weg)) : 0
      const deel = heeftVervolg ? SEIZOEN_DEEL : 1
      const ps = Math.min(1, p / deel)
      el.style.setProperty("--sz-p", ps.toFixed(3))
      const n = SEIZOENEN.length + (heeftSlot ? 1 : 0)
      setStap(Math.min(n - 1, Math.floor(ps * n)))
      const q = heeftVervolg && p > deel ? (p - deel) / (1 - deel) : -1
      // Kora (Nick, 16 dec 2026): de kaart gaat naar de volle breedte en het winterbeeld vervaagt
      el.style.setProperty("--sz-o", (q < 0 ? 0 : Math.min(1, q / 0.2)).toFixed(3))
      // het vervolg loopt helemaal op de scroll: eerst de zin, dan de kaarten (Nick 21:40)
      el.style.setProperty("--sz-q", Math.max(0, q).toFixed(4))
      setVerder(q < 0.1 ? -1 : 0)
      // het dock pas na de opening (Nick, 16 dec 2026: "dock zou ik pas bij sectie 2 laten tonen")
      document.documentElement.classList.toggle("dock-later", q < 0 && r.bottom > innerHeight * 0.6)
    }
    const vraag = () => { if (!frame) frame = requestAnimationFrame(zet) }
    zet()
    addEventListener("scroll", vraag, { passive: true })
    addEventListener("resize", vraag)
    return () => {
      cancelAnimationFrame(frame)
      document.documentElement.classList.remove("dock-later")
      removeEventListener("scroll", vraag)
      removeEventListener("resize", vraag)
    }
  }, [heeftVervolg, heeftSlot])

  const inSlot = heeftSlot && stap >= SEIZOENEN.length
  const alle: { id: string; woord: L; jaar: L; zin: L }[] = slot ? [...SEIZOENEN, { id: "samen", ...slot }] : SEIZOENEN
  const nu = alle[Math.min(stap, alle.length - 1)]
  return (
    <div className="ls-hero sz-hero">
      <section ref={ref} className={vervolg ? "sz sz-met-vervolg" : slot ? "sz sz-met-slot" : "sz"} aria-labelledby="ls-titel" data-stap={stap} data-slot={inSlot || undefined} data-verder={verder >= 0 ? verder : undefined}>
        <div className="sz-plak">
          {SEIZOENEN.map((s, i) => (
            <div key={s.id} className="sz-beeld" data-aan={i === stap || undefined} aria-hidden={i !== stap}>
              <Image src={`/seizoenen/${s.id}.jpg`} alt={taal === "en" ? s.alt.en : s.alt.nl} fill sizes="100vw" priority={i === 0} quality={80} />
            </div>
          ))}
          {slot && (
            <div className="sz-beeld" data-aan={inSlot || undefined} aria-hidden>
              <Image src={slot.beeld} alt="" fill sizes="100vw" quality={80} />
            </div>
          )}
          <div className="sz-waas" aria-hidden />
          <p className="sz-woord" aria-hidden><T t={nu.woord} /></p>
          <div className="sz-over">{over}</div>
          <div className="sz-kaart" aria-live="polite">
            <p className="sz-kaart-kop"><span><T t={nu.woord} /></span><span><T t={nu.jaar} /></span></p>
            <p className="sz-kaart-zin"><T t={nu.zin} /></p>
            <ul className="sz-balk" aria-label="Seizoenen" style={{ "--n": alle.length } as CSSProperties}>
              {alle.map((s, i) => (
                <li key={s.id} data-aan={i <= stap || undefined}><T t={s.jaar} /></li>
              ))}
            </ul>
          </div>
          {vervolg && <div className="sz-vervolg">{vervolg}</div>}
        </div>
      </section>
      {children && <div className="ls-hero-na">{children}</div>}
    </div>
  )
}

/** Een zin met elk woord apart, zodat de scroll ze één voor één laat inkleuren (Kora).
 *  Met `herschik` (Nick, 17 dec 2026) gaat de zin daarna van drie naar twee regels:
 *  elk woord schuift in willekeurige volgorde naar zijn nieuwe plek. De eindplek wordt
 *  gemeten door de zin even breed te zetten (klasse wvw-breed op de kop). */
export function WoordVoorWoord({ t, herschik = false }: { t: L; herschik?: boolean }) {
  const taal = useTaal()
  const woorden = (taal === "en" ? t.en : t.nl).split(" ")
  const ref = useRef<HTMLSpanElement>(null)
  // vaste "willekeurige" volgorde, gelijk op server en browser
  const volgorde = woorden.map((_, i) => ((i * 7 + 3) % woorden.length) / woorden.length)
  useLayoutEffect(() => {
    const el = ref.current
    const kop = el?.parentElement
    if (!herschik || !el || !kop) return
    const meet = () => {
      const spans = Array.from(el.children) as HTMLElement[]
      spans.forEach((w) => { w.style.removeProperty("--dx"); w.style.removeProperty("--dy") })
      if (innerWidth < 1024) return
      // in paginacoördinaten van de kop: zijn breedte en hoogte veranderen mee, en hij
      // staat gecentreerd (left) en met translate -50% (top), dus beide meetellen
      const plek = () => spans.map((w) => [kop.offsetLeft + w.offsetLeft, w.offsetTop - kop.offsetHeight / 2])
      const a = plek()
      kop.classList.add("wvw-breed")
      const b = plek()
      kop.classList.remove("wvw-breed")
      spans.forEach((w, i) => {
        w.style.setProperty("--dx", `${b[i][0] - a[i][0]}px`)
        w.style.setProperty("--dy", `${b[i][1] - a[i][1]}px`)
      })
    }
    meet()
    document.fonts?.ready.then(meet)
    addEventListener("resize", meet)
    return () => removeEventListener("resize", meet)
  }, [herschik, taal])
  return (
    <span ref={ref} className={herschik ? "wvw wvw-herschik" : "wvw"} style={{ "--nw": woorden.length } as CSSProperties}>
      {woorden.map((w, i) => <span key={i} style={{ "--w": i, "--r": volgorde[i] } as CSSProperties}>{w} </span>)}
    </span>
  )
}
