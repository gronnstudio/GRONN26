"use client"

import { useLayoutEffect, useRef, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import gsap from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import "lenis/dist/lenis.css"
import { BUSINESS } from "@/lib/business"
import { maakReis, type Overgang, type Scene } from "@/components/landschap/reis-gl"
import { geluidAan, geluidUit, meng, pauze, zetKlank, type Mix } from "@/components/landschap/klank"
import { NAMEN, PLAN } from "./plan"
import "./scroll-reis.css"

// Eén tuin, van verwaarloosd naar levend, in zes hoofdstukken (opzet van Nick, 22 dec 2026).
// GSAP ScrollTrigger zet het beeld vast en koppelt de tijdlijn aan het scrollen (ADR 0018); de
// beelden met diepte, het vollopen van de vijver en de waterlijn tekent reis-gl.ts. Beelden in
// /scroll-reis en /reis zijn AI-beelden van één tuin, dus daar mag tekst over. Nicks eigen
// werkfoto's staan los in hoofdstuk 03, zonder tekst eroverheen.

const TUIN = { midden: 0.6, doel: [0.572, 0.573] as [number, number], vlucht: 0.36 }
const SCENES: Scene[] = [
  { beeld: "zonsopgang", midden: 0.58, doel: [0.55, 0.5], vlucht: 0.3 },
  { beeld: "begin", ...TUIN },
  { beeld: 0, ...TUIN },
  { beeld: "graven", ...TUIN },
  { beeld: "water", ...TUIN },
  { beeld: 2, ...TUIN },
  { beeld: 4, midden: 0.63, doel: [0.5, 0.52], vlucht: 0.3 },
  { beeld: 7, midden: 0.6, doel: [0.62, 0.5], vlucht: 0.24 },
]
const OVERGANGEN: Overgang[] = ["zacht", "vijver", "vijver", "vult", "vijver", "stijgt", "zakt"]
/** scrollweg in schermen: de overgang van beeld i naar i + 1 */
const WEG: [number, number][] = [[0.7, 1.6], [2.8, 3.6], [5.6, 5.9], [8.3, 9.9], [10.5, 11.5], [12.5, 13.1], [13.9, 14.5]]
const EINDE = 15.9
/** vogels en wind, water, onder water, avond */
const KLANK: Mix[] = [[0.35, 0.2, 0, 0], [0.2, 0, 0, 0], [0.15, 0, 0, 0], [0.4, 0, 0, 0], [0.4, 0.7, 0, 0], [0.75, 0.4, 0, 0], [0, 0, 0.9, 0], [0, 0.3, 0, 0.8]]

type Hoofdstuk = { naam: string; kop: string; zin: string; van: number; tot: number; beeld: string }
const HOOFDSTUKKEN: Hoofdstuk[] = [
  { naam: "Het begin", kop: "Elke tuin heeft een verhaal dat nog niet verteld is.", zin: "Soms ligt het onder een laag blad. En wat bramen.", van: 1.5, tot: 2.95, beeld: "begin" },
  { naam: "Het ontwerp", kop: "Eerst op papier. Dan pas de schop.", zin: "Ik teken wat er al is, en wat er kan komen.", van: 3.3, tot: 5.75, beeld: "ontwerp" },
  { naam: "Graven", kop: "Werk met de handen, en met aandacht.", zin: "Grond, stenen, folie. En aan het eind van de dag modder tot achter je oren.", van: 6.05, tot: 8.3, beeld: "graven" },
  { naam: "Water", kop: "En dan komt het water.", zin: "Langzaam, van het diepste punt tot aan de rand. Hier wordt iedereen even stil van.", van: 8.5, tot: 10.6, beeld: "water" },
  { naam: "Leven", kop: "De rest komt vanzelf aanvliegen.", zin: "Planten, vissen, libellen. Die laatste hoef je niet te bestellen.", van: 11.1, tot: 14.0, beeld: "leven" },
  { naam: "Rust", kop: "Klaar om van te genieten.", zin: "Stoel erbij, schoenen uit.", van: 14.4, tot: 15.9, beeld: "rust" },
]
/** waar een klik op de hoofdstukbalk je neerzet */
const STIL = [2.1, 5.35, 7.4, 9.6, 11.9, 15.2]
const FOTOS = [
  { src: "/projecten/vijverrenovatie/F07-2.jpg", b: 1000, h: 1333, alt: "Een hand vol slib uit de filterbak, boven het troebele water." },
  { src: "/projecten/vijverrenovatie/F04-1.jpg", b: 1000, h: 1333, alt: "Een gegraven sleuf langs de haag met twee grijze leidingen naar het filter." },
  { src: "/projecten/vijverrenovatie/F11.jpg", b: 1000, h: 1333, alt: "Nick zit op de keien bij de beekloop in aanbouw, met vijverfolie en grind om hem heen." },
]
const OPTIES = [
  { kop: "Nieuwe vijver of tuin", zin: "Gratis kennismaking", href: "/kennismaken" },
  { kop: "Bestaande vijver laten opknappen", zin: "Kom maar op met dat groene water", href: "/vijvers/renoveren-en-onderhoud" },
  { kop: "Onderhoudsabonnement", zin: "Zodat het blijft leven", href: "/prijzen" },
]

const tussen = (x: number, a: number, b: number) => Math.min(1, Math.max(0, (x - a) / (b - a)))
const zacht = (x: number) => x * x * (3 - 2 * x)
const nr = (i: number) => String(i + 1).padStart(2, "0")

export function ScrollReis() {
  const ref = useRef<HTMLDivElement>(null)
  const naar = useRef<(i: number) => void>(() => {})
  const [poort, setPoort] = useState<"kies" | "laadt" | "open">("kies")
  const [procent, setProcent] = useState(0)
  const [geluid, setGeluid] = useState(false)

  const kies = (metGeluid: boolean) => {
    if (metGeluid) void geluidAan()
    setGeluid(metGeluid)
    setPoort("laadt")
  }
  const wissel = () => {
    if (geluid) geluidUit()
    else void geluidAan()
    setGeluid(!geluid)
  }

  // de poort: pas scrollen als hij open is, en open zodra alles geladen is
  useLayoutEffect(() => {
    if (poort === "open") return
    document.documentElement.classList.add("sr-dicht")
    return () => document.documentElement.classList.remove("sr-dicht")
  }, [poort])
  useLayoutEffect(() => {
    if (poort !== "laadt" || procent < 100) return
    const wacht = setTimeout(() => setPoort("open"), 500)
    return () => clearTimeout(wacht)
  }, [poort, procent])
  useLayoutEffect(() => {
    if (!geluid) return
    const kijk = () => pauze(document.hidden)
    document.addEventListener("visibilitychange", kijk)
    return () => document.removeEventListener("visibilitychange", kijk)
  }, [geluid])
  useLayoutEffect(() => () => { geluidUit(); zetKlank() }, [])

  useLayoutEffect(() => {
    const el = ref.current!
    const plak = el.querySelector<HTMLElement>(".sr-plak")!
    const vakken = [...el.querySelectorAll<HTMLElement>(".sr-balk button")]
    const slot = el.querySelector<HTMLElement>(".sr-slot")!
    gsap.registerPlugin(ScrollTrigger)
    ScrollTrigger.config({ ignoreMobileResize: true })
    const mm = gsap.matchMedia()

    const zetBalk = (hier: number, voortgang: number) => {
      vakken.forEach((v, i) => { if (i === hier) v.setAttribute("aria-current", "step"); else v.removeAttribute("aria-current") })
      el.style.setProperty("--reis", voortgang.toFixed(4))
    }

    // minder beweging: stille beelden onder elkaar die zacht opkomen
    mm.add("(prefers-reduced-motion: reduce)", () => {
      setProcent(100)
      const delen = [...el.querySelectorAll<HTMLElement>(".sr-deel")]
      naar.current = (i) => (delen[i + 1] ?? slot).scrollIntoView({ block: "start" })
      const kijk = new IntersectionObserver((r) => r.forEach((e) => {
        if (!e.isIntersecting) return
        e.target.setAttribute("data-gezien", "")
        const i = delen.indexOf(e.target as HTMLElement)
        zetBalk(i < 0 ? 6 : i - 1, i < 0 ? 1 : i / 7)
      }), { threshold: 0.4 })
      for (const d of [...delen, slot]) kijk.observe(d)
      return () => kijk.disconnect()
    })

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const telefoon = innerWidth < 768 && innerHeight > innerWidth
      const doek = document.createElement("canvas")
      doek.className = "sr-doek"
      doek.setAttribute("aria-hidden", "true")
      const reis = maakReis(doek, SCENES, OVERGANGEN, telefoon)
      if (!reis) { setProcent(100); return }
      plak.prepend(doek)
      el.dataset.aan = ""

      let weg = false, frame = 0, vorige = 0, scherpte = 1, traag = 0, zichtbaar = true
      const stand = { p: 0 }
      const maat = () => {
        const b = doek.clientWidth, h = doek.clientHeight
        const d = Math.min(devicePixelRatio || 1, 2, Math.sqrt(1.7e6 / Math.max(1, b * h))) * scherpte
        reis.maat(Math.round(b * d), Math.round(h * d))
      }
      maat()
      const maatKijker = new ResizeObserver(maat)
      maatKijker.observe(doek)

      // de tijdlijn: 1 seconde is hier 1 scherm scrollen
      const q = gsap.utils.selector(el)
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: { trigger: plak, pin: true, start: "top top", end: () => `+=${EINDE * innerHeight}`, scrub: 0.6, invalidateOnRefresh: true },
      })
      tl.to(stand, { p: EINDE, duration: EINDE }, 0)
      tl.to(q(".sr-opening"), { autoAlpha: 0, y: -60, duration: 0.5 }, 0.25)
      HOOFDSTUKKEN.forEach((h, i) => {
        const deel = q(".sr-hoofdstuk")[i]
        tl.fromTo(deel, { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.35, ease: "power2.out" }, h.van)
        if (i < HOOFDSTUKKEN.length - 1) tl.to(deel, { autoAlpha: 0, y: -40, duration: 0.3, ease: "power2.in" }, h.tot - 0.3)
      })
      // 02: het papier komt over de schets, de lijnen tekenen zichzelf
      tl.fromTo(q(".sr-papier"), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.4 }, 3.7)
      tl.fromTo(q(".sr-plan path"), { strokeDashoffset: 1, fillOpacity: 0 }, { strokeDashoffset: 0, fillOpacity: 1, duration: 0.45, stagger: { amount: 1.05 } }, 3.75)
      tl.fromTo(q(".sr-plan text"), { opacity: 0 }, { opacity: 1, duration: 0.15, stagger: 0.05 }, 4.6)
      tl.to(q(".sr-papier"), { autoAlpha: 0, duration: 0.4 }, 5.75)
      // 03: eigen werkfoto's schuiven in lagen voorbij
      q(".sr-foto").forEach((f, i) => {
        tl.fromTo(f, { yPercent: 60 + i * 25, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.55, ease: "power2.out" }, 6.15 + i * 0.22)
        tl.to(f, { yPercent: -(18 + i * 14), autoAlpha: 0, duration: 0.45, ease: "power1.in" }, 7.85)
      })
      // 05: libellen boven het water, vissen eronder
      q(".sr-libel").forEach((l, i) => {
        tl.fromTo(l, { x: "-12vw", y: "6vh", autoAlpha: 0 }, { autoAlpha: 1, duration: 0.15 }, 11.3 + i * 0.25)
        tl.to(l, { keyframes: [{ x: "10vw", y: "-5vh" }, { x: "16vw", y: "2vh" }, { x: "38vw", y: "-14vh" }], duration: 1.1, ease: "sine.inOut" }, 11.3 + i * 0.25)
        tl.to(l, { autoAlpha: 0, duration: 0.15 }, 12.4 + i * 0.05)
      })
      tl.fromTo(q(".sr-school"), { x: "-30vw", autoAlpha: 0 }, { x: "34vw", duration: 1.5 }, 12.8)
      tl.to(q(".sr-school"), { autoAlpha: 1, duration: 0.25 }, 13.0)
      tl.to(q(".sr-school"), { autoAlpha: 0, duration: 0.2 }, 13.85)
      tl.set({}, {}, EINDE)

      const zet = (nu: number) => {
        frame = 0
        if (weg || !zichtbaar) return
        const duur = nu - vorige
        vorige = nu
        // heel trage beelden (boven 60 ms) tellen zwaarder; de scherpte stapt dan terug
        if (duur > 26 && duur < 1500) traag += duur > 60 ? 6 : 1
        else traag = Math.max(0, traag - 1)
        if (traag > 24 && scherpte > (duur > 60 ? 0.35 : 0.6)) { scherpte *= 0.8; traag = 0; maat() }
        const p = stand.p
        let i = 0
        while (i < WEG.length && p >= WEG[i][1]) i++
        while (i > 0 && !reis.klaar(i)) i--
        const m = i < WEG.length ? zacht(tussen(p, WEG[i][0], WEG[i][1])) : 0
        // begin tot en met leven is één standpunt: de camera loopt daar in één keer door
        const vaart = (s: number) => (s === 0 ? tussen(p, 0, 1.6) : s < 6 ? tussen(p, 0.7, 13.1) : s === 6 ? tussen(p, 12.5, 14.5) : tussen(p, 13.9, EINDE))
        const tijd = (nu / 1000) % 600
        // achter het papier hoeft er niets getekend te worden
        if (p < 4.15 || p > 5.7) reis.teken(i, m, vaart(i), vaart(Math.min(i + 1, SCENES.length - 1)), tijd, [Math.sin(tijd * 0.35) * 0.007, Math.cos(tijd * 0.27) * 0.004])
        zetKlank(meng(KLANK[i], KLANK[Math.min(i + 1, KLANK.length - 1)], m))
        frame = requestAnimationFrame(zet)
      }
      const wek = () => { if (!frame && !weg) { vorige = performance.now(); frame = requestAnimationFrame(zet) } }
      const kijk = new IntersectionObserver(([e]) => { zichtbaar = e.isIntersecting; if (zichtbaar) wek() })
      kijk.observe(plak)

      // de balk volgt de hele pagina: het slot is nummer 07
      const st = tl.scrollTrigger!
      const volg = () => {
        const p = ((scrollY - st.start) / Math.max(1, st.end - st.start)) * EINDE
        const inSlot = slot.getBoundingClientRect().top < innerHeight * 0.5
        const hier = inSlot ? 6 : HOOFDSTUKKEN.findLastIndex((h) => p >= h.van - 0.1)
        // elk hoofdstuk is een even breed vak; binnen het vak loopt de lijn mee
        const h = HOOFDSTUKKEN[hier]
        const volgende = HOOFDSTUKKEN[hier + 1]?.van ?? EINDE
        zetBalk(hier, inSlot ? 1 : h ? (hier + tussen(p, h.van, volgende)) / 7 : 0)
        el.toggleAttribute("data-begonnen", p > 0.4)
        el.toggleAttribute("data-voet", el.querySelector(".sr-voet")!.getBoundingClientRect().top < innerHeight - 40)
      }
      addEventListener("scroll", volg, { passive: true })

      // Lenis alleen met muis of trackpad; op de telefoon blijft scrollen van de telefoon zelf (ADR 0015)
      let lenis: import("lenis").default | undefined
      let tik: ((t: number) => void) | undefined
      if (matchMedia("(min-width: 1024px) and (pointer: fine)").matches) void import("lenis").then(({ default: Lenis }) => {
        if (weg) return
        lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.8, smoothWheel: true })
        lenis.on("scroll", ScrollTrigger.update)
        tik = (t) => lenis?.raf(t * 1000)
        gsap.ticker.add(tik)
        gsap.ticker.lagSmoothing(0)
      })
      naar.current = (i) => {
        const top = i > 5 ? slot.getBoundingClientRect().top + scrollY : st.start + (STIL[i] / EINDE) * (st.end - st.start)
        if (lenis) lenis.scrollTo(top, { duration: 2.2 })
        else scrollTo({ top, behavior: "smooth" })
      }
      // met Tab bij een vak of link: de browser scrolt zelf, de balk volgt

      void (async () => {
        let klaar = 0
        await Promise.all(SCENES.map(async (_, i) => {
          await reis.laad(i).catch(() => {})
          klaar++
          if (!weg) setProcent(Math.round((klaar / SCENES.length) * 100))
          if (i === 0) wek()
        }))
      })()
      wek()

      return () => {
        weg = true
        cancelAnimationFrame(frame)
        kijk.disconnect()
        maatKijker.disconnect()
        removeEventListener("scroll", volg)
        if (tik) gsap.ticker.remove(tik)
        lenis?.destroy()
        reis.stop()
        doek.remove()
        delete el.dataset.aan
      }
    })
    return () => mm.revert()
  }, [])

  return (
    <div ref={ref} className="sr" data-poort={poort}>
      <noscript><style>{".sr-poort{display:none!important}"}</style></noscript>
      <div className="sr-poort" role="dialog" aria-modal="true" aria-labelledby="sr-poort-tekst" inert={poort === "open"}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/woordmerk-primair.svg" alt="GRØNN" className="sr-poort-logo" />
        {poort === "kies" ? (
          <>
            <p id="sr-poort-tekst">Deze reis klinkt het best met geluid.</p>
            <div className="sr-poort-keuze">
              <button type="button" className="sr-knop" onClick={() => kies(true)}>Zet geluid aan <small>water, vogels, wind</small></button>
              <button type="button" className="sr-knop" onClick={() => kies(false)}>Zonder geluid</button>
            </div>
          </>
        ) : (
          <div className="sr-laad">
            <p id="sr-poort-tekst" role="status">De tuin laadt… {procent} %</p>
            <span aria-hidden><i style={{ scale: `${procent / 100} 1` }} /></span>
          </div>
        )}
      </div>

      <div className="sr-inhoud" inert={poort !== "open"}>
        <button type="button" className="sr-geluid" aria-pressed={geluid} onClick={wissel}>
          <span className="sr-golf" aria-hidden><i /><i /><i /></span> Geluid {geluid ? "uit" : "aan"}
        </button>

        <div className="sr-plak">
          <section className="sr-deel sr-opening" data-beeld="zonsopgang">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <h1><img src="/brand/woordmerk-primair.svg" alt="GRØNN" /><span className="sr-only">: vijveraanleg en tuinontwerp in Stein en omgeving</span></h1>
            <p>Scroll en loop de tuin in</p>
          </section>

          <div className="sr-papier" aria-hidden>
            <svg className="sr-plan" viewBox="40 40 1120 770" preserveAspectRatio="xMidYMid meet">
              {PLAN.map((l, i) => <path key={i} d={l.d} pathLength={1} className={l.soort} suppressHydrationWarning />)}
              {NAMEN.map((t) => <text key={t.tekst} x={t.x} y={t.y}>{t.tekst}</text>)}
            </svg>
          </div>

          <div className="sr-dieren" aria-hidden>
            {[0, 1].map((i) => (
              <svg key={i} className="sr-libel" viewBox="0 0 100 90">
                <g className="vleugel"><path d="M49 21C36 10 16 3 4 7C1 12 16 21 49 25Z" /><path d="M51 21C64 10 84 3 96 7C99 12 84 21 51 25Z" /></g>
                <g className="vleugel twee"><path d="M49 26C34 24 14 26 6 33C5 39 24 40 49 31Z" /><path d="M51 26C66 24 86 26 94 33C95 39 76 40 51 31Z" /></g>
                <path className="lijf" d="M48.4 28L49.2 84Q50 87 50.8 84L51.6 28Z" /><ellipse className="lijf" cx="50" cy="24" rx="4" ry="7" /><ellipse className="kop" cx="50" cy="14" rx="4.6" ry="3.2" />
              </svg>
            ))}
            <div className="sr-school">
              {Array.from({ length: 9 }, (_, i) => (
                <svg key={i} viewBox="0 0 60 24" style={{ "--i": i } as React.CSSProperties}><path d="M58 12C50 4 34 2 20 9L4 2C8 9 8 15 4 22L20 15C34 22 50 20 58 12Z" /></svg>
              ))}
            </div>
          </div>

          {HOOFDSTUKKEN.map((h, i) => (
            <section key={h.naam} className="sr-deel sr-hoofdstuk" data-beeld={h.beeld} aria-labelledby={`sr-kop-${i}`}>
              <div className="sr-tekst">
                <p className="sr-label"><b>{nr(i)}</b> {h.naam}</p>
                <h2 id={`sr-kop-${i}`}>{h.kop}</h2>
                <p>{h.zin}</p>
              </div>
              {i === 2 ? (
                <div className="sr-fotos">
                  {FOTOS.map((f) => <Image key={f.src} className="sr-foto" src={f.src} width={f.b} height={f.h} alt={f.alt} sizes="(min-width: 768px) 22vw, 34vw" />)}
                </div>
              ) : null}
            </section>
          ))}
        </div>

        <section className="sr-slot" aria-labelledby="sr-slot-kop">
          <p className="sr-label"><b>07</b> Zullen we beginnen?</p>
          <h2 id="sr-slot-kop">Alles wat je net zag, maken we graag samen met jou.</h2>
          <ol>
            {OPTIES.map((o, i) => (
              <li key={o.kop}><Link href={o.href}><b aria-hidden>{i + 1}</b><span>{o.kop}<small>{o.zin}</small></span></Link></li>
            ))}
          </ol>
          <div className="sr-knoppen">
            <Link href="/kennismaken" className="sr-knop vol">Plan een gesprek</Link>
            <a href={BUSINESS.whatsapp} className="sr-knop">Stuur een WhatsApp</a>
          </div>
        </section>

        <footer className="sr-voet">
          <p className="sr-voet-zin">Vijvers en tuinen die blijven leven</p>
          <div>
            <p>{BUSINESS.address.area}</p>
            <a href={BUSINESS.phoneHref}>{BUSINESS.phone}</a>
            <a href={BUSINESS.emailHref}>{BUSINESS.email}</a>
          </div>
          <div>
            <a href={BUSINESS.instagram}>Instagram</a>
            <a href={BUSINESS.linkedin}>LinkedIn</a>
          </div>
          <div>
            <Link href="/privacy">Privacy</Link>
            <Link href="/voorwaarden">Voorwaarden</Link>
          </div>
          <p className="sr-voet-klein">© 2026 {BUSINESS.name} · KVK {BUSINESS.kvk} · Geen cookies, dus ook geen cookiemelding</p>
        </footer>
      </div>

      <nav className="sr-balk" aria-label="Hoofdstukken" inert={poort !== "open"}>
        <ol>
          {[...HOOFDSTUKKEN, { naam: "Uitnodiging", beeld: "uitnodiging" }].map((h, i) => (
            <li key={h.naam}>
              <button type="button" onClick={() => naar.current(i)} aria-label={`${nr(i)} ${h.naam}`} title={h.naam}>
                {/* eslint-disable-next-line @next/next/no-img-element -- klein, al op maat */}
                <img src={`/scroll-reis/balk-${h.beeld}.webp`} alt="" width={64} height={40} decoding="async" />
                <span aria-hidden>{nr(i)}</span>
              </button>
            </li>
          ))}
        </ol>
        <i aria-hidden />
      </nav>
    </div>
  )
}
