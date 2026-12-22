"use client"

import { useCallback, useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type PointerEvent as Wijzer } from "react"
import Link from "next/link"
import { T, kies } from "@/components/taal"
import { useTaal } from "@/components/taal-klant"
import { BUSINESS } from "@/lib/business"
import type { L } from "@/lib/i18n"
import { omvang, tekenBord, verklein } from "./beeld"
import { bewaarFilm, leesBord, leesLaatste, ruimFilmsOp, schrijfBord, wordtOnline, type Foto, type Link as OnlineLink, type Stuk, type Video } from "./bewaar"
import { isPdf, MAX_PAGINAS, pdfPaginas } from "./pdf"
import type { Antwoorden } from "@/lib/data/moodboard-vragen"
import { AANTAL, ALLE_VRAGEN, eersteOpen, ingevuld, kaartVak, Vragen } from "./vragen"
import { DEEL, isVideo, MAX_MINUTEN, MAX_VIDEOS, maakVideo, NietGelukt } from "./video"
import { adresVan, haalFilm, haalOp, sleutelUitAdres, zetOnline } from "./online"
import "./moodboard.css"

const MAX_STUKKEN = 60
const MIN_B = 80
const klem = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))
const nieuw = () => crypto.randomUUID()

const VIDEO_MELDING: Record<"formaat" | "groot" | "veel" | "ingekort", L> = {
  formaat: { nl: "Deze video kan je browser niet omzetten. Mp4, mov, webm, mkv en 3gp werken meestal wel, avi en wmv niet. Lukt het niet, stuur hem dan via WhatsApp.", en: "Your browser can't convert this video. Mp4, mov, webm, mkv and 3gp usually work, avi and wmv don't. If it won't work, send it via WhatsApp." },
  groot: { nl: "Deze video is te groot. Kort hem in en probeer het opnieuw.", en: "This video is too large. Trim it and try again." },
  veel: { nl: `Er passen ${MAX_VIDEOS} video's op een moodboard.`, en: `A moodboard holds ${MAX_VIDEOS} videos.` },
  ingekort: { nl: `Van een lange video komen de eerste ${MAX_MINUTEN} minuten op het bord.`, en: `The first ${MAX_MINUTEN} minutes of a long video are placed on the board.` },
}

type Zicht = { x: number; y: number; z: number }
type Greep =
  | { soort: "schuif"; id: string; px: number; py: number; x: number; y: number }
  | { soort: "schaal"; id: string; px: number; b: number; h: number; foto: boolean }
  | { soort: "zicht"; px: number; py: number; x: number; y: number }
  | { soort: "knijp"; afstand: number; mx: number; my: number; zicht: Zicht }

export function Moodboard() {
  const taal = useTaal()
  const t = (l: L) => kies(l, taal)
  const [stukken, setStukken] = useState<Stuk[]>([])
  const [geladen, setGeladen] = useState(false)
  const [gekozen, setGekozen] = useState<string | null>(null)
  const [typt, setTypt] = useState<string | null>(null)
  const [zicht, setZicht] = useState<Zicht>({ x: 0, y: 0, z: 1 })
  const [melding, setMelding] = useState<L | null>(null)
  const [weg, setWeg] = useState<{ stuk: Stuk; plek: number } | null>(null)
  const [bezig, setBezig] = useState(false)
  const [link, setLink] = useState<OnlineLink | null>(null)
  const [antwoorden, setAntwoorden] = useState<Antwoorden>({})
  const [vraag, setVraag] = useState<number | "alle" | null>(null) // null: je bent bij de foto's
  const [vliegt, setVliegt] = useState(false)
  const [schoon, setSchoon] = useState<{ stukken: Stuk[]; antwoorden: Antwoorden } | null>(null) // zoals het online staat
  const [online, setOnline] = useState<"rust" | "bezig" | "gekopieerd" | "botst">("rust")
  const [botst, setBotst] = useState(0)
  const [voortgang, setVoortgang] = useState<number | null>(null) // van de video die nu wordt omgezet
  const [sleept, setSleept] = useState(false)
  const bord = useRef<HTMLDivElement>(null)
  const vak = useRef<HTMLDivElement>(null)
  const linkVak = useRef<HTMLDivElement>(null)
  const kiezer = useRef<HTMLInputElement>(null)
  const wijzers = useRef(new Map<number, { x: number; y: number }>())
  const tik = useRef<number | null>(null) // de vraagkaart onder een tik, tot er gesleept wordt
  const greep = useRef<Greep | null>(null)
  const nu = useRef({ stukken, zicht, geladen })
  useEffect(() => {
    nu.current = { stukken, zicht, geladen }
  })

  const wijzig = useCallback((id: string, f: (s: Stuk) => Stuk) => setStukken((l) => l.map((s) => (s.id === id ? f(s) : s))), [])

  /* ---------- zicht ---------- */
  const pasIn = useCallback((o: { x: number; y: number; b: number; h: number }, rand: number, balk: number, max: number): Zicht | null => {
    const el = bord.current
    if (!el) return null
    const z = klem(Math.min((el.clientWidth - rand * 2) / o.b, (el.clientHeight - balk * 2) / o.h), 0.1, max)
    return { z, x: (el.clientWidth - o.b * z) / 2 - o.x * z, y: (el.clientHeight - o.h * z) / 2 - o.y * z }
  }, [])

  const allesTonen = useCallback((lijst: Stuk[]) => {
    // boven en onder ruimte voor de knoppen die op het canvas liggen
    const v = lijst.length ? pasIn(omvang(lijst), 24, 64, 1.2) : { x: 0, y: 0, z: 1 }
    if (v) setZicht(v)
    setVraag(null)
  }, [pasIn])

  /** Vliegt over het canvas naar de foto's, naar alle vragen of naar één vraag. */
  function ga(naar: number | "alle" | "bord") {
    setVliegt(true)
    setGekozen(null)
    if (naar === "bord") {
      allesTonen(stukken)
      bord.current?.focus({ preventScroll: true })
      return
    }
    const v = naar === "alle" ? pasIn(ALLE_VRAGEN, 24, 64, 1) : pasIn(kaartVak(naar), 8, 58, 1.25)
    if (v) setZicht(v)
    setVraag(naar)
    if (naar !== "alle") bord.current?.querySelector<HTMLElement>(`[data-vraag="${naar}"] textarea`)?.focus({ preventScroll: true })
  }
  useEffect(() => {
    if (!vliegt) return
    const w = setTimeout(() => setVliegt(false), 700)
    return () => clearTimeout(w)
  }, [vliegt, zicht])

  const zoom = useCallback((factor: number, px?: number, py?: number) => {
    const el = bord.current
    if (!el) return
    const mx = px ?? el.clientWidth / 2
    const my = py ?? el.clientHeight / 2
    setZicht((v) => {
      const z = klem(v.z * factor, 0.1, 4)
      return { z, x: mx - ((mx - v.x) / v.z) * z, y: my - ((my - v.y) / v.z) * z }
    })
  }, [])

  /* ---------- bewaren in de browser ---------- */
  useEffect(() => {
    async function begin() {
      const uitAdres = sleutelUitAdres()
      const los = await leesBord("los").catch(() => undefined)
      const sleutel = uitAdres ?? (los?.stukken.length || Object.values(los?.antwoorden ?? {}).some(Boolean) ? null : await leesLaatste().catch(() => undefined))
      const hier = sleutel ? await leesBord(sleutel).catch(() => undefined) : undefined
      const toon = (l: Stuk[], a: Antwoorden = {}, bij: OnlineLink | null, vuil: boolean) => {
        setAntwoorden(a)
        setStukken(l) // tot hier is het bord nog niet te bewerken, dus er gaat niets verloren
        setLink(bij)
        setSchoon(vuil ? null : { stukken: l, antwoorden: a })
        if (bij) history.replaceState(history.state, "", `#${bij.sleutel}`)
        requestAnimationFrame(() => allesTonen(l))
      }
      if (!sleutel) return toon(los?.stukken ?? [], los?.antwoorden, null, false)
      if (hier?.vuil) return toon(hier.stukken, hier.antwoorden, hier.link, true)
      const daar = await haalOp(sleutel, hier?.stukken ?? []).catch(() => null)
      if (daar && daar !== "weg") return toon(daar.stukken, daar.antwoorden, daar.link, false)
      if (hier) toon(hier.stukken, hier.antwoorden, hier.link, daar === "weg")
      else toon(los?.stukken ?? [], los?.antwoorden, null, false)
      if (daar === "weg") setMelding({ nl: "Dit moodboard staat niet meer online, of de link klopt niet.", en: "This moodboard is no longer online, or the link is wrong." })
      else setMelding({ nl: "Het moodboard kon niet worden opgehaald. Controleer je verbinding en laad de pagina opnieuw.", en: "The moodboard could not be loaded. Check your connection and reload the page." })
    }
    void begin().finally(() => {
      setGeladen(true)
      ruimFilmsOp().catch(() => {})
    })
    // een andere link in hetzelfde tabblad plakken
    const anders = () => sleutelUitAdres() && location.reload()
    window.addEventListener("hashchange", anders)
    return () => window.removeEventListener("hashchange", anders)
  }, [allesTonen])

  const vuil = link !== null && (stukken !== schoon?.stukken || antwoorden !== schoon.antwoorden)

  useEffect(() => {
    if (!geladen) return
    const w = setTimeout(() => {
      schrijfBord({ stukken, antwoorden, link, vuil }).catch(() =>
        setMelding({ nl: "Deze browser bewaart je moodboard niet. Bewaar het online of als afbeelding voordat je de pagina sluit.", en: "This browser can't keep your moodboard. Save it online or as an image before you close the page." }),
      )
    }, 400)
    return () => clearTimeout(w)
  }, [stukken, antwoorden, geladen, link, vuil])

  /* ---------- online bewaren met een persoonlijke link ---------- */
  async function bewaarOnline(overVersie?: number): Promise<string | null> {
    const lijst = stukken
    setOnline("bezig")
    setMelding(null)
    setWeg(null)
    try {
      const r = await zetOnline(
        lijst.filter((s) => s.soort !== "notitie" || s.tekst.trim()),
        antwoorden,
        link && overVersie !== undefined ? { ...link, versie: overVersie } : link,
      )
      if ("botst" in r) {
        setBotst(r.botst)
        setOnline("botst")
        return null
      }
      if (!link) await wordtOnline({ stukken: lijst, antwoorden, link: r.link, vuil: false }).catch(() => {})
      setLink(r.link)
      setSchoon({ stukken: lijst, antwoorden })
      history.replaceState(history.state, "", `#${r.link.sleutel}`)
      setOnline("rust")
      // de eerste keer de link laten zien, die staat onder het canvas
      if (link?.sleutel !== r.link.sleutel)
        requestAnimationFrame(() => linkVak.current?.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }))
      return r.link.sleutel
    } catch {
      setOnline("rust")
      setMelding({ nl: "Online bewaren lukte niet. Probeer het zo nog eens. In deze browser blijft je moodboard gewoon staan.", en: "Saving online didn't work. Try again in a moment. Your moodboard is still here in this browser." })
      return null
    }
  }

  async function openNieuwste() {
    if (!link) return
    setOnline("bezig")
    const daar = await haalOp(link.sleutel, stukken).catch(() => null)
    if (!daar || daar === "weg") return setOnline("botst")
    setStukken(daar.stukken)
    setAntwoorden(daar.antwoorden)
    setSchoon(daar)
    setLink(daar.link)
    setGekozen(null)
    setOnline("rust")
    allesTonen(daar.stukken)
  }

  async function kopieer() {
    if (!link) return
    try {
      await navigator.clipboard.writeText(adresVan(link.sleutel))
      setOnline("gekopieerd")
    } catch {
      // het adres staat ernaast en is te selecteren
    }
  }

  /* ---------- toevoegen ---------- */
  const voegFotosToe = useCallback(
    async (bestanden: File[]) => {
      const el = bord.current
      if (!el || !bestanden.length || !nu.current.geladen) return
      const ruimte = MAX_STUKKEN - nu.current.stukken.length
      setBezig(true)
      setMelding(null)
      const klaar: { naam: string; beeld: Blob; b: number; h: number; film?: Blob }[] = []
      let videos = nu.current.stukken.filter((s) => s.soort === "video").length
      let video: "formaat" | "groot" | "veel" | "ingekort" | null = null
      let mis = 0
      let vol = false
      let langePdf = false
      for (const f of bestanden) {
        if (klaar.length >= ruimte) {
          vol = true
          break
        }
        try {
          if (isPdf(f)) {
            const plek = ruimte - klaar.length
            const { paginas, rest } = await pdfPaginas(f, plek)
            paginas.forEach((p, i) => klaar.push({ naam: `${f.name}, pagina ${i + 1}`, ...p }))
            if (rest && plek < MAX_PAGINAS) vol = true
            else if (rest) langePdf = true
          } else if (isVideo(f)) {
            if (videos >= MAX_VIDEOS) {
              video = "veel"
              continue
            }
            setVoortgang(0)
            const { ingekort, ...v } = await maakVideo(f, (deel) => setVoortgang(Math.round(deel * 100)))
            klaar.push({ naam: f.name, ...v })
            videos++
            if (ingekort) video = "ingekort"
          } else klaar.push({ naam: f.name, ...(await verklein(f)) })
        } catch (fout) {
          if (isVideo(f)) video = fout instanceof NietGelukt ? fout.reden : "formaat"
          else mis++
        }
        setVoortgang(null)
      }
      setBezig(false)
      if (klaar.length) {
        // in rijen van gelijke hoogte, onder wat er al ligt
        const hoogte = 240
        const tussen = 20
        const oud = nu.current.stukken
        const o = oud.length ? omvang(oud) : null
        const rij = Math.max(el.clientWidth < 700 ? 520 : 1100, o?.b ?? 0)
        const x0 = o?.x ?? 0
        let x = x0
        let y = o ? o.y + o.h + tussen : 0
        const erbij: (Foto | Video)[] = klaar.map((k) => {
          const b = Math.round((k.b / k.h) * hoogte)
          if (x > x0 && x + b > x0 + rij) {
            x = x0
            y += hoogte + tussen
          }
          const gelijk = { id: nieuw(), x, y, b, h: hoogte, naam: k.naam, beeld: k.beeld }
          const s: Foto | Video = k.film ? { ...gelijk, soort: "video", delen: Math.ceil(k.film.size / DEEL) } : { ...gelijk, soort: "foto" }
          if (k.film) void bewaarFilm(s.id, k.film)
          x += b + tussen
          return s
        })
        const samen = [...oud, ...erbij]
        setStukken((l) => [...l, ...erbij])
        setGekozen(null)
        allesTonen(samen)
      }
      if (vol) setMelding({ nl: `Er passen ${MAX_STUKKEN} foto's, video's en notities op een moodboard. De rest is niet toegevoegd.`, en: `A moodboard holds ${MAX_STUKKEN} photos, videos and notes. The rest was not added.` })
      else if (video) setMelding(VIDEO_MELDING[video])
      else if (mis) setMelding({ nl: "Niet elk bestand kon worden geopend. Gebruik een foto, schermafbeelding, video of pdf zonder wachtwoord.", en: "Not every file could be opened. Use a photo, a screenshot, a video or a PDF without a password." })
      else if (langePdf) setMelding({ nl: `Van een pdf komen de eerste ${MAX_PAGINAS} pagina's op het bord. Heb je een latere pagina nodig, maak daar dan een schermafbeelding van.`, en: `The first ${MAX_PAGINAS} pages of a PDF are placed on the board. If you need a later page, take a screenshot of it.` })
    },
    [allesTonen],
  )

  function voegNotitieToe() {
    const el = bord.current
    if (!el) return
    if (stukken.length >= MAX_STUKKEN) return setMelding({ nl: `Er passen ${MAX_STUKKEN} foto's, video's en notities op een moodboard.`, en: `A moodboard holds ${MAX_STUKKEN} photos, videos and notes.` })
    const v = !stukken.length ? { x: 0, y: 0, z: 1 } : vraag === null ? zicht : (pasIn(omvang(stukken), 24, 64, 1.2) ?? zicht)
    const z = v.z
    const id = nieuw()
    const b = 240
    const s: Stuk = { id, soort: "notitie", x: (el.clientWidth / 2 - v.x) / z - b / 2, y: (el.clientHeight / 2 - v.y) / z - 60, b, h: 58, tekst: "" }
    setZicht(v)
    setVraag(null)
    setStukken((l) => [...l, s])
    setGekozen(id)
    setTypt(id)
  }

  // plakken: een schermafbeelding komt zo van het klembord op het bord
  useEffect(() => {
    const plak = (e: ClipboardEvent) => {
      if ((e.target as Element | null)?.closest?.("input, textarea")) return
      const f = [...(e.clipboardData?.files ?? [])].filter((x) => x.type.startsWith("image/") || isPdf(x) || isVideo(x))
      if (!f.length) return
      e.preventDefault()
      void voegFotosToe(f)
    }
    document.addEventListener("paste", plak)
    return () => document.removeEventListener("paste", plak)
  }, [voegFotosToe])

  // Ctrl of ⌘ met het wiel (en knijpen op een trackpad) zoomt; gewoon scrollen blijft van de pagina
  useEffect(() => {
    const el = bord.current
    if (!el) return
    const wiel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return
      e.preventDefault()
      const r = el.getBoundingClientRect()
      zoom(Math.exp(-klem(e.deltaY, -60, 60) * 0.008), e.clientX - r.left, e.clientY - r.top)
    }
    el.addEventListener("wheel", wiel, { passive: false })
    return () => el.removeEventListener("wheel", wiel)
  }, [zoom])

  /* ---------- slepen, schalen, knijpen ---------- */
  function pak(e: Wijzer<HTMLDivElement>) {
    const doel = e.target as HTMLElement
    if (doel.closest("textarea, button")) return
    if (e.pointerType === "mouse" && e.button !== 0) return
    const el = bord.current!
    setVliegt(false)
    tik.current = null
    el.setPointerCapture(e.pointerId)
    wijzers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (wijzers.current.size === 2) {
      const [a, b] = [...wijzers.current.values()]
      const r = el.getBoundingClientRect()
      greep.current = { soort: "knijp", afstand: Math.hypot(a.x - b.x, a.y - b.y) || 1, mx: (a.x + b.x) / 2 - r.left, my: (a.y + b.y) / 2 - r.top, zicht: nu.current.zicht }
      return
    }
    if (wijzers.current.size > 2) return
    const id = doel.closest<HTMLElement>("[data-stuk]")?.dataset.stuk
    const s = id ? stukken.find((x) => x.id === id) : undefined
    if (typt && typt !== id) stopTypen()
    if (!s) {
      const kaart = doel.closest<HTMLElement>("[data-vraag]")?.dataset.vraag
      if (kaart) tik.current = Number(kaart)
      setGekozen(null)
      greep.current = { soort: "zicht", px: e.clientX, py: e.clientY, x: zicht.x, y: zicht.y }
      return
    }
    if (doel.closest("[data-schaal]")) {
      greep.current = { soort: "schaal", id: s.id, px: e.clientX, b: s.b, h: s.h, foto: s.soort !== "notitie" }
      return
    }
    setGekozen(s.id)
    greep.current = { soort: "schuif", id: s.id, px: e.clientX, py: e.clientY, x: s.x, y: s.y }
  }

  function beweeg(e: Wijzer<HTMLDivElement>) {
    if (!wijzers.current.has(e.pointerId)) return
    wijzers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    const g = greep.current
    if (!g) return
    if (g.soort === "knijp") {
      const [a, b] = [...wijzers.current.values()]
      if (!a || !b) return
      const r = bord.current!.getBoundingClientRect()
      const z = klem((g.zicht.z * Math.hypot(a.x - b.x, a.y - b.y)) / g.afstand, 0.1, 4)
      const mx = (a.x + b.x) / 2 - r.left
      const my = (a.y + b.y) / 2 - r.top
      setZicht({ z, x: mx - ((g.mx - g.zicht.x) / g.zicht.z) * z, y: my - ((g.my - g.zicht.y) / g.zicht.z) * z })
    } else if (g.soort === "zicht") {
      if (Math.hypot(e.clientX - g.px, e.clientY - g.py) > 6) tik.current = null
      setZicht((v) => ({ ...v, x: g.x + e.clientX - g.px, y: g.y + e.clientY - g.py }))
    } else if (g.soort === "schuif") {
      const z = zicht.z
      wijzig(g.id, (s) => ({ ...s, x: g.x + (e.clientX - g.px) / z, y: g.y + (e.clientY - g.py) / z }))
    } else {
      const b = klem(g.b + (e.clientX - g.px) / zicht.z, MIN_B, 2400)
      wijzig(g.id, (s) => ({ ...s, b, h: g.foto ? (g.h / g.b) * b : s.h }))
    }
  }

  function laatLos(e: Wijzer<HTMLDivElement>) {
    wijzers.current.delete(e.pointerId)
    greep.current = null
  }

  /* ---------- het canvas zelf groter slepen ---------- */
  // De breedte loopt van het raster tot de rand van het venster; dat begrenst de css.
  function zetMaat(b: number, h: number) {
    const el = vak.current
    if (!el) return
    el.style.width = `${Math.round(b)}px`
    bord.current!.style.height = `${Math.round(klem(h, 320, 3000))}px`
  }
  function bewaarMaat() {
    try {
      localStorage.setItem("gronn-moodboard-maat", JSON.stringify([vak.current!.offsetWidth, bord.current!.offsetHeight]))
    } catch {
      // zonder opslag begint het canvas volgende keer weer op de gewone maat
    }
  }
  useEffect(() => {
    try {
      const m = JSON.parse(localStorage.getItem("gronn-moodboard-maat") ?? "null") as unknown
      if (Array.isArray(m) && m.length === 2 && m.every((v) => Number.isFinite(v))) zetMaat(m[0], m[1])
    } catch {
      // idem
    }
  }, [])

  function sleepHoek(e: Wijzer<HTMLButtonElement>) {
    if (e.pointerType === "mouse" && e.button !== 0) return
    const knop = e.currentTarget
    const id = e.pointerId
    knop.setPointerCapture(id)
    const begin = { x: e.clientX, y: e.clientY + scrollY, b: vak.current!.offsetWidth, h: bord.current!.offsetHeight }
    let px = e.clientX
    let py = e.clientY
    let beeldje = 0
    const stap = () => {
      // onderaan het venster schuift de pagina mee, zodat je door kunt slepen
      if (py > innerHeight - 100 && py > e.clientY) scrollBy({ top: 10, behavior: "instant" })
      zetMaat(begin.b + px - begin.x, begin.h + py + scrollY - begin.y)
      beeldje = requestAnimationFrame(stap)
    }
    const beweegt = (w: PointerEvent) => {
      if (w.pointerId !== id) return
      px = w.clientX
      py = w.clientY
      if (!beeldje) beeldje = requestAnimationFrame(stap)
    }
    const los = (w: PointerEvent) => {
      if (w.pointerId !== id) return
      cancelAnimationFrame(beeldje)
      if (beeldje) {
        zetMaat(begin.b + px - begin.x, begin.h + py + scrollY - begin.y)
        bewaarMaat()
      }
      knop.removeEventListener("pointermove", beweegt)
      knop.removeEventListener("pointerup", los)
      knop.removeEventListener("pointercancel", los)
    }
    knop.addEventListener("pointermove", beweegt)
    knop.addEventListener("pointerup", los)
    knop.addEventListener("pointercancel", los)
  }

  function toetsHoek(e: KeyboardEvent<HTMLButtonElement>) {
    const r = ({ ArrowLeft: [-40, 0], ArrowRight: [40, 0], ArrowUp: [0, -40], ArrowDown: [0, 40] } as Record<string, [number, number]>)[e.key]
    if (!r) return
    e.preventDefault()
    zetMaat(vak.current!.offsetWidth + r[0], bord.current!.offsetHeight + r[1])
    bewaarMaat()
  }

  /* ---------- een gekozen stuk ---------- */
  const stuk = stukken.find((s) => s.id === gekozen)

  function schaal(id: string, f: number) {
    wijzig(id, (s) => {
      const b = klem(s.b * f, MIN_B, 2400)
      return { ...s, b, h: s.soort !== "notitie" ? (s.h / s.b) * b : s.h }
    })
  }
  const naarVoren = (id: string) => setStukken((l) => [...l.filter((s) => s.id !== id), ...l.filter((s) => s.id === id)])
  function haalWeg(id: string) {
    const plek = stukken.findIndex((s) => s.id === id)
    if (plek < 0) return
    setWeg({ stuk: stukken[plek], plek })
    setStukken((l) => l.filter((s) => s.id !== id))
    setGekozen(null)
    setTypt(null)
    bord.current?.focus({ preventScroll: true })
  }
  function zetTerug() {
    if (!weg) return
    setStukken((l) => [...l.slice(0, weg.plek), weg.stuk, ...l.slice(weg.plek)])
    setGekozen(weg.stuk.id)
    setWeg(null)
  }
  function stopTypen() {
    // een lege notitie laat niets achter
    setStukken((l) => (l.some((s) => s.id === typt && s.soort === "notitie" && !s.tekst.trim()) ? l.filter((s) => s.id !== typt) : l))
    setTypt(null)
  }

  function toets(e: KeyboardEvent<HTMLElement>, s: Stuk) {
    if (typt === s.id) {
      if (e.key === "Escape") {
        e.stopPropagation()
        stopTypen()
        bord.current?.focus({ preventScroll: true })
      }
      return
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return
    const stap = e.shiftKey ? 60 : 12
    const richting: Record<string, [number, number]> = { ArrowLeft: [-stap, 0], ArrowRight: [stap, 0], ArrowUp: [0, -stap], ArrowDown: [0, stap] }
    const r = richting[e.key]
    if (r) wijzig(s.id, (x) => ({ ...x, x: x.x + r[0], y: x.y + r[1] }))
    else if (e.key === "+" || e.key === "=") schaal(s.id, 1.1)
    else if (e.key === "-") schaal(s.id, 1 / 1.1)
    else if (e.key === "Delete" || e.key === "Backspace") haalWeg(s.id)
    else if (e.key === "Enter" && s.soort === "notitie") setTypt(s.id)
    else return
    e.preventDefault()
    e.stopPropagation()
  }

  const maakBeeld = useCallback(() => {
    // de notitie op het scherm bepaalt haar hoogte, dus die lezen we daar
    const lijst = nu.current.stukken
      .filter((s) => s.soort !== "notitie" || s.tekst.trim())
      .map((s) => (s.soort === "notitie" ? { ...s, h: bord.current?.querySelector<HTMLElement>(`[data-stuk="${s.id}"]`)?.offsetHeight ?? s.h } : s))
    return tekenBord(lijst, getComputedStyle(bord.current!).fontFamily)
  }, [])

  const leeg = geladen && !stukken.length && vraag === null
  const beantwoord = ingevuld(antwoorden)

  return (
    <div className="ls-raster mb">
      <header className="mb-kop">
        <h1 className="ls-h1">
          <T t={{ nl: "Jouw moodboard", en: "Your moodboard" }} />
        </h1>
        <p className="ls-body mb-zin">
          <T
            t={{
              nl: "Leg hier alles neer wat je gezien en bedacht hebt. Schuif het tot het klopt en stuur het naar mij.",
              en: "Put down everything you've seen and thought of. Move it around until it feels right, then send it to me.",
            }}
          />
        </p>
      </header>

      <div className="mb-balk" role="toolbar" aria-label={t({ nl: "Moodboard maken", en: "Make a moodboard" })}>
        <button type="button" className="ls-knop ls-knop-actie" onClick={() => kiezer.current?.click()} disabled={bezig || !geladen}>
          <T t={bezig ? { nl: "Laden", en: "Loading" } : { nl: "Foto, video of pdf", en: "Photo, video or PDF" }} />
        </button>
        <button type="button" className="ls-knop ls-knop-lijn" onClick={voegNotitieToe} disabled={!geladen}>
          <T t={{ nl: "Notitie", en: "Note" }} />
        </button>
        <button type="button" className="ls-knop ls-knop-lijn mb-online" onClick={() => void bewaarOnline()} disabled={online === "bezig" || !geladen || (!stukken.length && !beantwoord)}>
          <span>
            <T t={online === "bezig" ? { nl: "Bewaren", en: "Saving" } : { nl: "Bewaar", en: "Save" }} />
            {online === "bezig" ? null : <span className="mb-woord"> online</span>}
          </span>
        </button>
        <input
          ref={kiezer}
          type="file"
          accept="image/*,video/*,application/pdf,.pdf,.mkv,.mts,.m2ts"
          multiple
          hidden
          aria-label={t({ nl: "Foto's, video's of pdf kiezen", en: "Choose photos, videos or a PDF" })}
          onChange={(e) => {
            const f = [...(e.currentTarget.files ?? [])]
            e.currentTarget.value = ""
            void voegFotosToe(f)
          }}
        />
      </div>

      <div className="mb-wissel" role="group" aria-label={t({ nl: "Ga op het canvas naar", en: "On the canvas, go to" })}>
        <button type="button" aria-pressed={vraag === null} onClick={() => ga("bord")} disabled={!geladen}>
          <T t={{ nl: "Mijn beelden", en: "My images" }} />
        </button>
        {/* op een telefoon is het overzicht te klein om te lezen, dus daar meteen naar de eerste open vraag */}
        <button type="button" aria-pressed={vraag !== null} onClick={() => ga(bord.current!.clientWidth < 700 ? eersteOpen(antwoorden) : "alle")} disabled={!geladen}>
          {t({ nl: `Vragen, ${beantwoord} van ${AANTAL}`, en: `Questions, ${beantwoord} of ${AANTAL}` })}
        </button>
      </div>

      <div className="mb-vak" ref={vak}>
        <div
          ref={bord}
          className="mb-bord"
          role="group"
          tabIndex={-1}
          aria-label={t({ nl: "Moodboard. Kies een foto of notitie met Tab, verschuif met de pijltjes, groter en kleiner met plus en min.", en: "Moodboard. Choose a photo or note with Tab, move it with the arrow keys, resize with plus and minus." })}
          data-sleept={sleept || undefined}
          style={{ backgroundPosition: `${zicht.x}px ${zicht.y}px`, backgroundSize: `${40 * zicht.z}px ${40 * zicht.z}px` }}
          onPointerDown={pak}
          onPointerMove={beweeg}
          onPointerUp={laatLos}
          onPointerCancel={laatLos}
          onClick={(e) => {
            // focus moet in de tik zelf gebeuren, anders komt op een iPhone het toetsenbord niet
            if (tik.current !== null) ga(tik.current)
            else if (leeg && !(e.target as HTMLElement).closest(".mb-kaart")) kiezer.current?.click()
            tik.current = null
          }}
          onScroll={(e) => e.currentTarget.scrollTo(0, 0)}
          data-vliegt={vliegt || undefined}
          data-leeg={leeg || undefined}
          onDragOver={(e) => {
            if (!e.dataTransfer.types.includes("Files")) return
            e.preventDefault()
            setSleept(true)
          }}
          onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node | null) && setSleept(false)}
          onDrop={(e) => {
            e.preventDefault()
            setSleept(false)
            void voegFotosToe([...e.dataTransfer.files])
          }}
        >
          {leeg ? (
            <div className="mb-leeg">
              <picture>
                <source media="(max-width: 767px)" srcSet="/moodboard/tafel-smal.webp" />
                <img src="/moodboard/tafel.webp" alt="" draggable={false} />
              </picture>
              <div className="mb-leeg-tekst">
                <p className="ls-h3">
                  <T t={{ nl: "Begin met een paar foto's", en: "Start with a few photos" }} />
                </p>
                <p>
                  <span className="mb-muis"><T t={{ nl: "Sleep ze hierheen, of plak een schermafbeelding. Een video of pdf mag ook.", en: "Drag them here, or paste a screenshot. A video or PDF works too." }} /></span>
                  <span className="mb-duim"><T t={{ nl: "Een schermafbeelding, video of pdf mag ook.", en: "A screenshot, video or PDF works too." }} /></span>
                </p>
              </div>
            </div>
          ) : null}
          <div className="mb-wereld" style={{ transform: `translate(${zicht.x}px, ${zicht.y}px) scale(${zicht.z})`, ["--z" as string]: zicht.z }}>
            {stukken.map((s, i) => (
              <div
                key={s.id}
                data-stuk={s.id}
                data-gekozen={s.id === gekozen || undefined}
                className={`mb-stuk mb-${s.soort}`}
                style={{ transform: `translate(${s.x}px, ${s.y}px)`, width: s.b, height: s.soort !== "notitie" ? s.h : undefined }}
                tabIndex={0}
                role="group"
                aria-label={s.soort !== "notitie" ? `${t(s.soort === "video" ? { nl: "Video", en: "Video" } : { nl: "Foto", en: "Photo" })} ${i + 1}: ${s.naam}` : `${t({ nl: "Notitie", en: "Note" })}: ${s.tekst}`}
                onFocus={(e) => e.target === e.currentTarget && setGekozen(s.id)}
                onKeyDown={(e) => toets(e, s)}
                onDoubleClick={() => s.soort === "notitie" && setTypt(s.id)}
              >
                {s.soort === "video" ? (
                  <Film video={s} sleutel={link?.sleutel} mis={() => setMelding({ nl: "Deze video kon niet worden afgespeeld. Controleer je verbinding en probeer het opnieuw.", en: "This video could not be played. Check your connection and try again." })} />
                ) : s.soort === "foto" ? (
                  <Beeld beeld={s.beeld} />
                ) : typt === s.id ? (
                  <span className="mb-groei" data-tekst={`${s.tekst} `}>
                    <textarea
                      autoFocus
                      rows={1}
                      maxLength={600}
                      value={s.tekst}
                      aria-label={t({ nl: "Tekst van de notitie", en: "Note text" })}
                      placeholder={t({ nl: "Typ je notitie", en: "Type your note" })}
                      onChange={(e) => {
                        const tekst = e.currentTarget.value
                        wijzig(s.id, (x) => (x.soort === "notitie" ? { ...x, tekst } : x))
                      }}
                      onBlur={stopTypen}
                    />
                  </span>
                ) : (
                  <span className="mb-groei" data-tekst={s.tekst} />
                )}
                {s.id === gekozen && typt !== s.id ? <span className="mb-greep" data-schaal aria-hidden /> : null}
              </div>
            ))}
            <Vragen antwoorden={antwoorden} zet={(id, a) => setAntwoorden((v) => ({ ...v, [id]: a }))} open={typeof vraag === "number" ? vraag : null} ga={ga} uit={!geladen} />
          </div>
        </div>

        <button type="button" className="mb-hoek" onPointerDown={sleepHoek} onKeyDown={toetsHoek} aria-label={t({ nl: "Canvas groter of kleiner maken: sleep, of gebruik de pijltjestoetsen", en: "Resize the canvas: drag, or use the arrow keys" })}>
          <Lijn d="M18 8 8 18M18 14l-4 4" />
        </button>

        {stukken.length || vraag !== null ? (
          <div className="mb-zoom">
            <button type="button" className="mb-rond" onClick={() => zoom(1 / 1.25)} aria-label={t({ nl: "Uitzoomen", en: "Zoom out" })}>
              <Lijn d="M5 11h12" />
            </button>
            <button type="button" className="mb-rond" onClick={() => zoom(1.25)} aria-label={t({ nl: "Inzoomen", en: "Zoom in" })}>
              <Lijn d="M5 11h12M11 5v12" />
            </button>
            <button type="button" className="mb-tekstknop" onClick={() => ga(vraag === null ? "bord" : "alle")}>
              <T t={{ nl: "Alles tonen", en: "Show all" }} />
            </button>
          </div>
        ) : null}

        {stuk && typt !== stuk.id ? (
          <div className="mb-doe" role="toolbar" aria-label={t({ nl: "Gekozen stuk", en: "Selected piece" })}>
            {stuk.soort === "notitie" ? (
              <button type="button" onClick={() => setTypt(stuk.id)}><T t={{ nl: "Tekst", en: "Text" }} /></button>
            ) : null}
            <button type="button" onClick={() => schaal(stuk.id, 1 / 1.2)}><T t={{ nl: "Kleiner", en: "Smaller" }} /></button>
            <button type="button" onClick={() => schaal(stuk.id, 1.2)}><T t={{ nl: "Groter", en: "Larger" }} /></button>
            <button type="button" onClick={() => naarVoren(stuk.id)}><T t={{ nl: "Bovenop", en: "On top" }} /></button>
            <button type="button" onClick={() => haalWeg(stuk.id)}><T t={{ nl: "Weghalen", en: "Remove" }} /></button>
          </div>
        ) : null}
      </div>

      <div className="mb-stand" role="status">
        {voortgang !== null ? (
          <T t={{ nl: `Video klaarmaken, ${voortgang}%`, en: `Preparing video, ${voortgang}%` }} />
        ) : online === "bezig" ? (
          <T t={stukken.some((s) => s.soort === "video") ? { nl: "Bewaren. Met een video duurt dat wat langer.", en: "Saving. With a video this takes a little longer." } : { nl: "Bewaren", en: "Saving" }} />
        ) : online === "botst" ? (
          <>
            <T t={{ nl: "Iemand anders heeft dit moodboard intussen ook bewaard.", en: "Someone else has saved this moodboard in the meantime." }} />{" "}
            <button type="button" onClick={() => void openNieuwste()}><T t={{ nl: "Open die versie", en: "Open that version" }} /></button>
            <button type="button" onClick={() => void bewaarOnline(botst)}><T t={{ nl: "Bewaar de mijne eroverheen", en: "Save mine over it" }} /></button>
          </>
        ) : melding ? (
          <T t={melding} />
        ) : weg ? (
          <>
            <T t={weg.stuk.soort === "video" ? { nl: "Video weggehaald.", en: "Video removed." } : weg.stuk.soort === "foto" ? { nl: "Foto weggehaald.", en: "Photo removed." } : { nl: "Notitie weggehaald.", en: "Note removed." }} />{" "}
            <button type="button" onClick={zetTerug}><T t={{ nl: "Zet terug", en: "Put back" }} /></button>
          </>
        ) : vraag !== null && !link ? (
          <T t={{ nl: "Hoe meer ik vooraf weet, hoe beter ik kan meedenken. Laat open wat niet van toepassing is.", en: "The more I know in advance, the better I can think along. Leave open what doesn't apply." }} />
        ) : !geladen ? (
          <T t={{ nl: "Moodboard openen", en: "Opening moodboard" }} />
        ) : !link ? (
          <T t={{ nl: "Je moodboard blijft in deze browser bewaard. Bewaar het online om op een ander apparaat of samen verder te gaan.", en: "Your moodboard is kept in this browser. Save it online to continue on another device or together." }} />
        ) : vuil ? (
          <T t={{ nl: "Je laatste wijzigingen staan nog niet online.", en: "Your latest changes are not online yet." }} />
        ) : (
          <T t={{ nl: "Je moodboard staat online.", en: "Your moodboard is online." }} />
        )}
      </div>
      {link ? (
        <div className="mb-link" ref={linkVak}>
          <p>
            <T t={{ nl: "Jouw link. Bewaar hem goed: wie hem heeft, kan het moodboard bekijken en aanpassen.", en: "Your link. Keep it safe: anyone who has it can view and change the moodboard." }} />
          </p>
          <code>{adresVan(link.sleutel)}</code>
          <button type="button" className="ls-knop ls-knop-lijn" onClick={() => void kopieer()}>
            <T t={online === "gekopieerd" ? { nl: "Link gekopieerd", en: "Link copied" } : { nl: "Kopieer link", en: "Copy link" }} />
          </button>
        </div>
      ) : null}

      <Versturen antwoorden={antwoorden} leeg={!stukken.some((s) => s.soort !== "notitie" || s.tekst.trim())} metVideo={stukken.some((s) => s.soort === "video")} maakBeeld={maakBeeld} zetOnline={() => (link && !vuil ? Promise.resolve(link.sleutel) : bewaarOnline())} />
    </div>
  )
}

function Lijn({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 22 22" width="20" height="20" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
      <path d={d} />
    </svg>
  )
}

function Beeld({ beeld }: { beeld: Blob }) {
  const ref = useRef<HTMLImageElement>(null)
  useEffect(() => {
    const url = URL.createObjectURL(beeld)
    if (ref.current) ref.current.src = url
    return () => URL.revokeObjectURL(url)
  }, [beeld])
  // eslint-disable-next-line @next/next/no-img-element -- een blob: uit de browser, geen bestand op de server
  return <img ref={ref} alt="" draggable={false} />
}

/** Het stilstaande beeld met een speelknop. De film zelf wordt pas gehaald als iemand hem afspeelt. */
function Film({ video, sleutel, mis }: { video: Video; sleutel: string | undefined; mis: () => void }) {
  const taal = useTaal()
  const ref = useRef<HTMLVideoElement>(null)
  const [url, setUrl] = useState<string | null>(null)
  const [stand, setStand] = useState<"stil" | "haalt" | "speelt">("stil")

  useEffect(() => () => void (url && URL.revokeObjectURL(url)), [url])
  useEffect(() => {
    // na het ophalen meteen spelen; houdt de browser dat tegen, dan staat de knop er nog
    if (url) ref.current?.play().catch(() => setStand("stil"))
  }, [url])

  async function klik() {
    if (stand === "speelt") return ref.current?.pause()
    if (url) return void ref.current?.play().catch(mis)
    setStand("haalt")
    try {
      setUrl(URL.createObjectURL(await haalFilm(video, sleutel)))
    } catch {
      setStand("stil")
      mis()
    }
  }

  return (
    <>
      <Beeld beeld={video.beeld} />
      {url ? <video ref={ref} src={url} playsInline onPlay={() => setStand("speelt")} onPause={() => setStand("stil")} onEnded={() => setStand("stil")} onError={mis} /> : null}
      <button type="button" className="mb-speel" data-stand={stand} onClick={() => void klik()} disabled={stand === "haalt"} aria-label={kies(stand === "speelt" ? { nl: "Pauzeer video", en: "Pause video" } : stand === "haalt" ? { nl: "Video laden", en: "Loading video" } : { nl: "Speel video af", en: "Play video" }, taal)}>
        <svg viewBox="0 0 22 22" width="22" height="22" aria-hidden fill="currentColor">
          <path d={stand === "speelt" ? "M6 5h4v12H6zM12 5h4v12h-4z" : "M7 4.5v13L17.5 11z"} />
        </svg>
      </button>
    </>
  )
}

/* ---------- versturen ---------- */

function Versturen({ antwoorden, leeg, metVideo, maakBeeld, zetOnline }: { antwoorden: Antwoorden; leeg: boolean; metVideo: boolean; maakBeeld: () => Promise<Blob>; zetOnline: () => Promise<string | null> }) {
  const taal = useTaal()
  const [stand, setStand] = useState<"invullen" | "bezig" | "klaar" | "mis">("invullen")
  const [fout, setFout] = useState<{ bord?: boolean; naam?: boolean; contact?: boolean }>({})
  const kop = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    if (stand === "klaar") kop.current?.focus()
  }, [stand])

  async function bewaar() {
    if (leeg) return setFout({ bord: true })
    try {
      const url = URL.createObjectURL(await maakBeeld())
      const a = document.createElement("a")
      a.href = url
      a.download = "moodboard.jpg"
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 10_000)
    } catch {
      setStand("mis")
    }
  }

  async function verstuur(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const data = new FormData(form)
    const naam = String(data.get("naam") ?? "").trim()
    const contact = String(data.get("contact") ?? "").trim()
    const mail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(contact)
    const mis = { bord: leeg, naam: !naam, contact: !mail && contact.replace(/\D/g, "").length < 9 }
    setFout(mis)
    if (mis.naam || mis.contact) return form.querySelector<HTMLInputElement>(`[name="${mis.naam ? "naam" : "contact"}"]`)?.focus()
    if (mis.bord) return
    setStand("bezig")
    try {
      if (metVideo) {
        // op de afbeelding staat een video stil, dus Nick krijgt ook de link naar het online bord
        const sleutel = await zetOnline()
        if (!sleutel) throw new Error("online")
        data.append("online", sleutel)
      }
      data.append("antwoorden", JSON.stringify(antwoorden))
      data.append("bord", await maakBeeld(), "moodboard.jpg")
      const r = await fetch("/api/moodboard", { method: "POST", body: data })
      if (!r.ok) throw new Error(String(r.status))
      const { id } = (await r.json()) as { id: string | null }
      // Bericht in Nicks mailbox. Het moodboard staat dan al in het dashboard,
      // dus een mislukte mail houdt niets tegen. Vanuit de browser, want
      // FormSubmit weigert servers.
      if (id)
        void fetch(`https://formsubmit.co/ajax/${BUSINESS.email}`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({
            _subject: `Moodboard van ${naam}`,
            _template: "box",
            _captcha: "false",
            name: naam,
            ...(mail ? { email: contact } : {}),
            message: [`Contact: ${contact}`, String(data.get("toelichting") ?? "").trim(), `Moodboard: https://gronn.studio/api/moodboard?id=${id} (alleen ingelogd te zien)`].filter(Boolean).join("\n\n"),
          }),
        }).catch(() => {})
      setStand("klaar")
    } catch {
      setStand("mis")
    }
  }

  if (stand === "klaar")
    return (
      <section className="mb-stuur" aria-labelledby="mb-stuur-kop">
        <h2 id="mb-stuur-kop" ref={kop} tabIndex={-1} className="ls-h2">
          <T t={{ nl: "Je moodboard is verstuurd", en: "Your moodboard is sent" }} />
        </h2>
        <div className="mb-form">
          <p className="ls-body">
            <T t={{ nl: "Dank je. Ik bekijk het voordat we elkaar spreken en reageer meestal binnen twee werkdagen.", en: "Thank you. I'll look at it before we talk, and I usually reply within two working days." }} />
          </p>
          <div className="ls-knoppen">
            <button type="button" className="ls-knop ls-knop-lijn" onClick={() => setStand("invullen")}>
              <T t={{ nl: "Nog een versie sturen", en: "Send another version" }} />
            </button>
          </div>
        </div>
      </section>
    )

  return (
    <section className="mb-stuur" aria-labelledby="mb-stuur-kop">
      <h2 id="mb-stuur-kop" className="ls-h2">
        <T t={{ nl: "Klaar? Stuur het naar mij", en: "Done? Send it to me" }} />
      </h2>
      <form className="mb-form" onSubmit={verstuur} noValidate>
        <label>
          <span><T t={{ nl: "Naam", en: "Name" }} /></span>
          <input name="naam" autoComplete="name" maxLength={80} required aria-invalid={fout.naam || undefined} aria-describedby={fout.naam ? "mb-f-naam" : undefined} />
          {fout.naam ? <em id="mb-f-naam"><T t={{ nl: "Vul je naam in.", en: "Enter your name." }} /></em> : null}
        </label>
        <label>
          <span><T t={{ nl: "E-mail of telefoon", en: "E-mail or phone" }} /></span>
          <input name="contact" maxLength={160} required aria-invalid={fout.contact || undefined} aria-describedby={fout.contact ? "mb-f-contact" : undefined} />
          {fout.contact ? <em id="mb-f-contact"><T t={{ nl: "Vul een e-mailadres of telefoonnummer in, zodat ik kan reageren.", en: "Enter an e-mail address or phone number so I can reply." }} /></em> : null}
        </label>
        <label className="mb-breed">
          <span><T t={{ nl: "Wat vind je er mooi aan? (mag leeg blijven)", en: "What do you like about it? (optional)" }} /></span>
          <textarea name="toelichting" rows={3} maxLength={1200} />
        </label>
        <div aria-hidden className="mb-val">
          <label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
        </div>
        <div className="ls-knoppen mb-breed">
          <button type="submit" className="ls-knop ls-knop-actie" disabled={stand === "bezig"}>
            <T t={stand === "bezig" ? { nl: "Moodboard versturen", en: "Sending moodboard" } : { nl: "Verstuur moodboard", en: "Send moodboard" }} />
          </button>
          <button type="button" className="ls-knop ls-knop-lijn" onClick={() => void bewaar()}>
            <T t={{ nl: "Bewaar als afbeelding", en: "Save as image" }} />
          </button>
        </div>
        <p className="mb-breed mb-klein" role="status">
          {fout.bord && leeg ? (
            <strong><T t={{ nl: "Je moodboard is nog leeg. Voeg eerst een foto of notitie toe.", en: "Your moodboard is still empty. Add a photo or note first." }} /></strong>
          ) : stand === "mis" ? (
            <strong>
              <T t={{ nl: "Dat lukte niet. Probeer het opnieuw, of bewaar je moodboard als afbeelding en stuur die via", en: "That didn't work. Try again, or save your moodboard as an image and send it via" }} />{" "}
              <a href={BUSINESS.whatsapp}>WhatsApp</a> <T t={{ nl: "of", en: "or" }} /> <a href={BUSINESS.emailHref}>e-mail</a>.
            </strong>
          ) : (
            <>
              {metVideo ? <><T t={{ nl: "Omdat er een video op staat, bewaar ik je moodboard bij het versturen ook online en krijg ik de link.", en: "Because it has a video, sending also saves your moodboard online and gives me the link." }} />{" "}</> : null}
              <T t={{ nl: "Alleen ik zie wat je stuurt. Lees in de", en: "Only I see what you send. Read in the" }} />{" "}
              <Link href="/privacy"><T t={{ nl: "privacyverklaring", en: "privacy statement" }} /></Link>{" "}
              <T t={{ nl: "hoe lang ik het bewaar.", en: "how long I keep it." }} />
            </>
          )}
        </p>
      </form>
    </section>
  )
}
