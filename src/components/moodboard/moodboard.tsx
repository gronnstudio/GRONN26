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
import { Vragen } from "./vragen"
import { groepVlak, hartLetter, heeftHart, isGroep, isHart, lijnen, schik } from "./hart"
import { isHoop, isRaster } from "./raster"
import { DEEL, isVideo, MAX_MINUTEN, MAX_VIDEOS, maakVideo, NietGelukt } from "./video"
import { adresVan, haalFilm, haalOp, sleutelUitAdres, zetOnline } from "./online"
import "./moodboard.css"

const STAPPEN = [
  { naam: { nl: "Naar links", en: "Move left" }, draai: 180, x: -40, y: 0 },
  { naam: { nl: "Omhoog", en: "Move up" }, draai: 270, x: 0, y: -40 },
  { naam: { nl: "Omlaag", en: "Move down" }, draai: 90, x: 0, y: 40 },
  { naam: { nl: "Naar rechts", en: "Move right" }, draai: 0, x: 40, y: 0 },
]

const MAX_STUKKEN = 60
const MIN_B = 80
/** Rand om het canvas, en boven en onder ruimte voor de knoppen die erop liggen. */
const RAND = 24
const BALK = 64
const vlakVan = (el: HTMLElement) => ({ b: el.clientWidth - RAND * 2, h: el.clientHeight - BALK * 2 })
const klem = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))
const nieuw = () => crypto.randomUUID()

const VIDEO_MELDING: Record<"formaat" | "groot" | "veel" | "ingekort", L> = {
  formaat: { nl: "Deze video kan je browser niet omzetten. Mp4, mov, webm, mkv en 3gp werken meestal wel, avi en wmv niet. Lukt het niet, stuur hem dan via WhatsApp.", en: "Your browser can't convert this video. Mp4, mov, webm, mkv and 3gp usually work, avi and wmv don't. If it won't work, send it via WhatsApp." },
  groot: { nl: "Deze video is te groot. Kort hem in en probeer het opnieuw.", en: "This video is too large. Trim it and try again." },
  veel: { nl: `Er passen ${MAX_VIDEOS} video's op een moodboard.`, en: `A moodboard holds ${MAX_VIDEOS} videos.` },
  ingekort: { nl: `Van een lange video komen de eerste ${MAX_MINUTEN} minuten op het bord.`, en: `The first ${MAX_MINUTEN} minutes of a long video are placed on the board.` },
}

const rolVan = (s: Stuk) => (s.soort === "notitie" ? s.rol : undefined)
const ROL: Record<"notitie" | "hart" | "groep", { naam: L; veld: L; typ: L }> = {
  notitie: { naam: { nl: "Notitie", en: "Note" }, veld: { nl: "Tekst van de notitie", en: "Note text" }, typ: { nl: "Typ je notitie", en: "Type your note" } },
  hart: { naam: { nl: "Kernwoord", en: "Key word" }, veld: { nl: "Kernwoord", en: "Key word" }, typ: { nl: "Jouw woord", en: "Your word" } },
  groep: { naam: { nl: "Groep", en: "Group" }, veld: { nl: "Naam van de groep", en: "Group name" }, typ: { nl: "Naam van de groep", en: "Group name" } },
}

type Zicht = { x: number; y: number; z: number }
type Greep =
  | { soort: "schuif"; id: string; px: number; py: number; x: number; y: number; mee: Map<string, { x: number; y: number }> }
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
  const [weg, setWeg] = useState<{ stuk: Stuk; plek: number; alles?: Stuk[] } | null>(null)
  const [verlegd, setVerlegd] = useState<Stuk[] | null>(null) // hoe het lag voor het raster
  const [bezig, setBezig] = useState(false)
  const [link, setLink] = useState<OnlineLink | null>(null)
  const [antwoorden, setAntwoorden] = useState<Antwoorden>({})
  const [schoon, setSchoon] = useState<{ stukken: Stuk[]; antwoorden: Antwoorden } | null>(null) // zoals het online staat
  const [online, setOnline] = useState<"rust" | "bezig" | "gekopieerd" | "botst">("rust")
  const [botst, setBotst] = useState(0)
  const [voortgang, setVoortgang] = useState<number | null>(null) // van de video die nu wordt omgezet
  const [sleept, setSleept] = useState(false)
  const bord = useRef<HTMLDivElement>(null)
  const vak = useRef<HTMLDivElement>(null)
  const werk = useRef<HTMLDivElement>(null)
  const [vol, setVol] = useState(false)
  const linkVak = useRef<HTMLDivElement>(null)
  const kiezer = useRef<HTMLInputElement>(null)
  const wijzers = useRef(new Map<number, { x: number; y: number }>())
  const greep = useRef<Greep | null>(null)
  const nu = useRef({ stukken, zicht, geladen })
  useEffect(() => {
    nu.current = { stukken, zicht, geladen }
  })

  const wijzig = useCallback((id: string, f: (s: Stuk) => Stuk) => setStukken((l) => l.map((s) => (s.id === id ? f(s) : s))), [])

  /* ---------- zicht ---------- */
  const allesTonen = useCallback((lijst: Stuk[]) => {
    const el = bord.current
    if (!el || !lijst.length) return
    const o = omvang(lijst)
    const v = vlakVan(el)
    const z = klem(Math.min(v.b / o.b, v.h / o.h), 0.1, 1.2)
    setZicht({ z, x: (el.clientWidth - o.b * z) / 2 - o.x * z, y: (el.clientHeight - o.h * z) / 2 - o.y * z })
  }, [])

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

  /** Een hoop komt vanzelf in het raster; wat iemand met zorg neerlegde blijft liggen. */
  const nietOpEenHoop = useCallback((l: Stuk[]) => {
    const v = vlakVan(bord.current!)
    const hoop = !heeftHart(l) && isHoop(l, v)
    setVerlegd(hoop ? l : null)
    return hoop ? schik(l, v) : l
  }, [])
  function ordenen() {
    const l = schik(stukken, vlakVan(bord.current!))
    setVerlegd(stukken)
    setMelding(null)
    setWeg(null)
    setStukken(l)
    setGekozen(null)
    allesTonen(l)
  }
  function legTerug() {
    const oud = new Map(verlegd?.map((s) => [s.id, s]))
    const l = stukken.map((s) => {
      const o = oud.get(s.id)
      return o ? { ...s, x: o.x, y: o.y, b: o.b, h: o.h } : s
    })
    setStukken(l)
    setVerlegd(null)
    allesTonen(l)
  }

  /* ---------- bewaren in de browser ---------- */
  useEffect(() => {
    async function begin() {
      const uitAdres = sleutelUitAdres()
      const los = await leesBord("los").catch(() => undefined)
      const sleutel = uitAdres ?? (los?.stukken.length || Object.values(los?.antwoorden ?? {}).some(Boolean) ? null : await leesLaatste().catch(() => undefined))
      const hier = sleutel ? await leesBord(sleutel).catch(() => undefined) : undefined
      const toon = (ruw: Stuk[], a: Antwoorden = {}, bij: OnlineLink | null, vuil: boolean) => {
        const l = nietOpEenHoop(ruw)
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
  }, [allesTonen, nietOpEenHoop])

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
    const l = nietOpEenHoop(daar.stukken)
    setStukken(l)
    setAntwoorden(daar.antwoorden)
    setSchoon({ stukken: l, antwoorden: daar.antwoorden })
    setLink(daar.link)
    setGekozen(null)
    setOnline("rust")
    allesTonen(l)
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
        // Heeft niemand iets verschoven, dan verdeelt het raster alles opnieuw.
        const los = [...oud, ...erbij]
        const net = heeftHart(oud) || !oud.some((s) => s.soort !== "notitie") || isRaster(oud)
        if (net) setVerlegd(null)
        const samen = net ? schik(los, vlakVan(el)) : nietOpEenHoop(los)
        const plek = new Map(samen.map((s) => [s.id, s]))
        // Wat er tijdens het laden bij kwam (een notitie) blijft staan.
        setStukken((l) => [...l.map((s) => ({ ...s, ...(({ x, y, b, h }) => ({ x, y, b, h }))(plek.get(s.id) ?? s) })), ...samen.slice(oud.length)])
        setGekozen(null)
        allesTonen(samen)
      }
      if (vol) setMelding({ nl: `Er passen ${MAX_STUKKEN} foto's, video's en notities op een moodboard. De rest is niet toegevoegd.`, en: `A moodboard holds ${MAX_STUKKEN} photos, videos and notes. The rest was not added.` })
      else if (video) setMelding(VIDEO_MELDING[video])
      else if (mis) setMelding({ nl: "Niet elk bestand kon worden geopend. Gebruik een foto, schermafbeelding, video of pdf zonder wachtwoord.", en: "Not every file could be opened. Use a photo, a screenshot, a video or a PDF without a password." })
      else if (langePdf) setMelding({ nl: `Van een pdf komen de eerste ${MAX_PAGINAS} pagina's op het bord. Heb je een latere pagina nodig, maak daar dan een schermafbeelding van.`, en: `The first ${MAX_PAGINAS} pages of a PDF are placed on the board. If you need a later page, take a screenshot of it.` })
    },
    [allesTonen, nietOpEenHoop],
  )

  /* ---------- één woord in het midden, groepjes eromheen ---------- */
  function rondWoord() {
    const naam = (nl: string, en: string): Stuk => ({ id: nieuw(), soort: "notitie", rol: "groep", x: 0, y: 0, b: 400, h: 48, tekst: t({ nl, en }) })
    const al = heeftHart(stukken)
    const erbij: Stuk[] = al
      ? [{ ...naam("", ""), y: 0 }]
      : [{ id: nieuw(), soort: "notitie", rol: "hart", x: 0, y: 0, b: 420, h: 420, tekst: "" }, naam("Sfeer", "Mood"), naam("Planten", "Plants"), naam("Materiaal", "Materials"), naam("Water", "Water")]
    if (stukken.length + erbij.length > MAX_STUKKEN) return setMelding({ nl: `Er passen ${MAX_STUKKEN} foto's, video's en notities op een moodboard.`, en: `A moodboard holds ${MAX_STUKKEN} photos, videos and notes.` })
    const l = schik([...stukken, ...erbij], vlakVan(bord.current!))
    setVerlegd(null)
    setWeg(null)
    setMelding(al ? null : { nl: "Welk woord past bij je tuin? Typ het in het midden. Sleep daarna elke foto naar een groep.", en: "Which word fits your garden? Type it in the middle. Then drag each photo to a group." })
    setStukken(l)
    allesTonen(l)
    setGekozen(erbij[0].id)
    setTypt(erbij[0].id)
  }
  function zetInGroep(id: string, groep: string | undefined) {
    const l = schik(nu.current.stukken.map((s) => (s.id === id && s.soort !== "notitie" ? { ...s, groep } : s)), vlakVan(bord.current!))
    setMelding(null)
    setStukken(l)
    allesTonen(l)
  }

  function voegNotitieToe() {
    const el = bord.current
    if (!el) return
    if (stukken.length >= MAX_STUKKEN) return setMelding({ nl: `Er passen ${MAX_STUKKEN} foto's, video's en notities op een moodboard.`, en: `A moodboard holds ${MAX_STUKKEN} photos, videos and notes.` })
    const z = stukken.length ? zicht.z : 1
    const v = stukken.length ? zicht : { x: 0, y: 0, z: 1 }
    const id = nieuw()
    const b = 240
    const s: Stuk = { id, soort: "notitie", x: (el.clientWidth / 2 - v.x) / z - b / 2, y: (el.clientHeight / 2 - v.y) / z - 60, b, h: 58, tekst: "" }
    if (!stukken.length) setZicht(v)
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
      setGekozen(null)
      greep.current = { soort: "zicht", px: e.clientX, py: e.clientY, x: zicht.x, y: zicht.y }
      return
    }
    if (doel.closest("[data-schaal]")) {
      greep.current = { soort: "schaal", id: s.id, px: e.clientX, b: s.b, h: s.h, foto: s.soort !== "notitie" }
      return
    }
    setGekozen(s.id)
    greep.current = { soort: "schuif", id: s.id, px: e.clientX, py: e.clientY, x: s.x, y: s.y, mee: new Map(isGroep(s) ? stukken.filter((f) => f.soort !== "notitie" && f.groep === s.id).map((f) => [f.id, { x: f.x, y: f.y }]) : []) }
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
      setZicht((v) => ({ ...v, x: g.x + e.clientX - g.px, y: g.y + e.clientY - g.py }))
    } else if (g.soort === "schuif") {
      const z = zicht.z
      const dx = (e.clientX - g.px) / z
      const dy = (e.clientY - g.py) / z
      setStukken((l) => l.map((s) => {
        const van = s.id === g.id ? g : g.mee.get(s.id) // een groep neemt haar foto's mee
        return van ? { ...s, x: van.x + dx, y: van.y + dy } : s
      }))
    } else {
      const b = klem(g.b + (e.clientX - g.px) / zicht.z, MIN_B, 2400)
      wijzig(g.id, (s) => ({ ...s, b, h: g.foto ? (g.h / g.b) * b : s.h }))
    }
  }

  function laatLos(e: Wijzer<HTMLDivElement>) {
    wijzers.current.delete(e.pointerId)
    const g = greep.current
    greep.current = null
    // losgelaten op een andere groep: dan hoort de foto daar voortaan bij
    if (g?.soort !== "schuif" || Math.hypot(e.clientX - g.px, e.clientY - g.py) < 6) return
    const l = nu.current.stukken
    const s = l.find((x) => x.id === g.id)
    if (!s || s.soort === "notitie") return
    const mx = s.x + s.b / 2
    const my = s.y + s.h / 2
    const op = l.filter(isGroep).find((k) => {
      const v = groepVlak(l.filter((x) => x.id !== s.id), k)
      return mx > v.x - 40 && mx < v.x + v.b + 40 && my > v.y - 40 && my < v.y + v.h + 40
    })
    if (op && op.id !== s.groep) zetInGroep(s.id, op.id)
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

  /* ---------- volledig scherm ---------- */
  // Het werkblad ligt over de hele pagina; waar het kan gaat ook de balk van de browser weg (niet op een iPhone).
  useEffect(() => {
    const el = werk.current
    if (!vol || !el) return
    const ernaast: HTMLElement[] = []
    for (let e: HTMLElement = el; e !== document.body && e.parentElement; e = e.parentElement)
      for (const b of e.parentElement.children) if (b !== e && b instanceof HTMLElement && !b.inert) ernaast.push(b)
    ernaast.forEach((b) => (b.inert = true))
    const root = document.documentElement
    const rol = root.style.overflow
    root.style.overflow = "hidden"
    const uit = () => !document.fullscreenElement && setVol(false)
    const esc = (e: globalThis.KeyboardEvent) => e.key === "Escape" && !(e.target as Element).closest?.("textarea") && setVol(false)
    void el.requestFullscreen?.().catch(() => {})
    document.addEventListener("fullscreenchange", uit)
    document.addEventListener("keydown", esc)
    return () => {
      document.removeEventListener("fullscreenchange", uit)
      document.removeEventListener("keydown", esc)
      ernaast.forEach((b) => (b.inert = false))
      root.style.overflow = rol
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => {})
    }
  }, [vol])
  // Bij openen en sluiten verandert het canvas van maat: dan weer alles in beeld.
  useEffect(() => {
    const el = bord.current
    if (!vol || !el) return
    const pas = () => allesTonen(nu.current.stukken)
    const kijk = new ResizeObserver(pas)
    kijk.observe(el)
    return () => {
      kijk.disconnect()
      requestAnimationFrame(pas)
    }
  }, [vol, allesTonen])

  /* ---------- een gekozen stuk ---------- */
  const stuk = stukken.find((s) => s.id === gekozen)

  const groepen = stukken.filter(isGroep)
  const draden = lijnen(stukken)
  const leegHart = t({ nl: "Jouw woord", en: "Your word" })
  /** Zoals in Prezi: naar één groep toe, en met Alles tonen weer terug. */
  function naarGroep(g: Stuk) {
    const o = groepVlak(stukken, g)
    allesTonen([{ ...g, ...o }])
    setGekozen(null)
  }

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
    if (isHart(stukken[plek])) {
      // zonder woord ook geen groepen: alles weer in het gewone raster
      const l = schik(stukken.filter((s) => s.soort !== "notitie" || !s.rol), vlakVan(bord.current!))
      setWeg({ stuk: stukken[plek], plek, alles: stukken })
      setStukken(l)
      allesTonen(l)
    } else {
      setWeg({ stuk: stukken[plek], plek })
      setStukken((l) => l.filter((s) => s.id !== id))
    }
    setGekozen(null)
    setTypt(null)
    bord.current?.focus({ preventScroll: true })
  }
  function zetTerug() {
    if (!weg) return
    if (weg.alles) allesTonen(weg.alles)
    setStukken((l) => weg.alles ?? [...l.slice(0, weg.plek), weg.stuk, ...l.slice(weg.plek)])
    setGekozen(weg.stuk.id)
    setWeg(null)
  }
  function stopTypen() {
    // een lege notitie laat niets achter
    setStukken((l) => (l.some((s) => s.id === typt && s.soort === "notitie" && s.rol !== "hart" && !s.tekst.trim()) ? l.filter((s) => s.id !== typt) : l))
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
    const el = bord.current!
    const lijst = nu.current.stukken
      .filter((s) => s.soort !== "notitie" || s.tekst.trim())
      .map((s) => (s.soort === "notitie" && !s.rol ? { ...s, h: el.querySelector<HTMLElement>(`[data-stuk="${s.id}"]`)?.offsetHeight ?? s.h } : s))
    const v = { b: 1500, h: 1000 }
    return tekenBord(!heeftHart(lijst) && isHoop(lijst, v) ? schik(lijst, v) : lijst, getComputedStyle(el).fontFamily, getComputedStyle(el).getPropertyValue("--font-syne") || "sans-serif")
  }, [])

  const leeg = geladen && !stukken.length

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

      <div className="mb-werk" ref={werk} data-vol={vol || undefined}>
      <div className="mb-balk" role="toolbar" aria-label={t({ nl: "Moodboard maken", en: "Make a moodboard" })}>
        <button type="button" className="ls-knop ls-knop-actie" onClick={() => kiezer.current?.click()} disabled={bezig || !geladen}>
          <T t={bezig ? { nl: "Laden", en: "Loading" } : { nl: "Foto, video of pdf", en: "Photo, video or PDF" }} />
        </button>
        <button type="button" className="ls-knop ls-knop-lijn" onClick={voegNotitieToe} disabled={!geladen}>
          <T t={{ nl: "Notitie", en: "Note" }} />
        </button>
        <button type="button" className="ls-knop ls-knop-lijn" onClick={rondWoord} disabled={!geladen || !stukken.length}>
          <T t={heeftHart(stukken) ? { nl: "Groep erbij", en: "Add group" } : { nl: "Kernwoord", en: "Key word" }} />
        </button>
        <button type="button" className="ls-knop ls-knop-lijn mb-volknop" onClick={() => setVol(!vol)}>
          <T t={vol ? { nl: "Sluiten", en: "Close" } : { nl: "Volledig scherm", en: "Full screen" }} />
        </button>
        <button type="button" className="ls-knop ls-knop-lijn mb-online" onClick={() => void bewaarOnline()} disabled={online === "bezig" || !geladen || (!stukken.length && !Object.values(antwoorden).some((a) => a.trim()))}>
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
          onClick={() => leeg && kiezer.current?.click()}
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
            {draden.length ? (
              <svg className="mb-draden" aria-hidden="true">
                {draden.map(({ id, d }) => <path key={id} d={d} />)}
              </svg>
            ) : null}
            {stukken.map((s, i) => (
              <div
                key={s.id}
                data-stuk={s.id}
                data-gekozen={s.id === gekozen || undefined}
                className={`mb-stuk mb-${isGroep(s) ? "kopje" : (rolVan(s) ?? s.soort)}`}
                data-rechts={draden.find((d) => d.id === s.id)?.links || undefined}
                style={{ transform: `translate(${s.x}px, ${s.y}px)`, width: s.b, height: s.soort !== "notitie" ? s.h : undefined, ...(isHart(s) ? { ["--letter" as string]: `${hartLetter(s.tekst || leegHart, s.b)}px` } : isGroep(s) ? { ["--letter" as string]: `${s.h * 0.75}px` } : {}) }}
                tabIndex={0}
                role="group"
                aria-label={s.soort !== "notitie" ? `${t(s.soort === "video" ? { nl: "Video", en: "Video" } : { nl: "Foto", en: "Photo" })} ${i + 1}: ${s.naam}` : `${t(ROL[rolVan(s) ?? "notitie"].naam)}: ${s.tekst}`}
                onFocus={(e) => e.target === e.currentTarget && setGekozen(s.id)}
                onKeyDown={(e) => toets(e, s)}
                onDoubleClick={() => s.soort === "notitie" && setTypt(s.id)}
              >
                {s.soort === "video" ? (
                  <Film video={s} sleutel={link?.sleutel} mis={() => setMelding({ nl: "Deze video kon niet worden afgespeeld. Controleer je verbinding en probeer het opnieuw.", en: "This video could not be played. Check your connection and try again." })} />
                ) : s.soort === "foto" ? (
                  <Beeld beeld={s.beeld} />
                ) : typt === s.id ? (
                  <span className="mb-groei" data-tekst={`${s.tekst || (isHart(s) ? leegHart : "")} `}>
                    <textarea
                      autoFocus
                      rows={1}
                      maxLength={s.rol ? 24 : 600}
                      value={s.tekst}
                      aria-label={t(ROL[s.rol ?? "notitie"].veld)}
                      placeholder={t(ROL[s.rol ?? "notitie"].typ)}
                      onKeyDown={(e) => {
                        if (!s.rol || e.key !== "Enter") return
                        e.preventDefault()
                        stopTypen()
                      }}
                      onChange={(e) => {
                        const tekst = e.currentTarget.value
                        wijzig(s.id, (x) => (x.soort === "notitie" ? { ...x, tekst } : x))
                      }}
                      onBlur={stopTypen}
                    />
                  </span>
                ) : (
                  <span className="mb-groei" data-tekst={s.tekst || (isHart(s) ? leegHart : "")} />
                )}
                {s.id === gekozen && typt !== s.id && !rolVan(s) ? <span className="mb-greep" data-schaal aria-hidden /> : null}
              </div>
            ))}
          </div>
        </div>

        <button type="button" className="mb-hoek" onPointerDown={sleepHoek} onKeyDown={toetsHoek} aria-label={t({ nl: "Canvas groter of kleiner maken: sleep, of gebruik de pijltjestoetsen", en: "Resize the canvas: drag, or use the arrow keys" })}>
          <Lijn d="M18 8 8 18M18 14l-4 4" />
        </button>

        {stukken.length ? (
          <div className="mb-zoom">
            <button type="button" className="mb-rond" onClick={() => zoom(1 / 1.25)} aria-label={t({ nl: "Uitzoomen", en: "Zoom out" })}>
              <Lijn d="M5 11h12" />
            </button>
            <button type="button" className="mb-rond" onClick={() => zoom(1.25)} aria-label={t({ nl: "Inzoomen", en: "Zoom in" })}>
              <Lijn d="M5 11h12M11 5v12" />
            </button>
            <button type="button" className="mb-tekstknop" onClick={() => allesTonen(stukken)}>
              <T t={{ nl: "Alles tonen", en: "Show all" }} />
            </button>
            <button type="button" className="mb-tekstknop" onClick={ordenen}>
              <T t={{ nl: "Ordenen", en: "Tidy up" }} />
            </button>
          </div>
        ) : null}

        {stuk && typt !== stuk.id ? (
          <div className="mb-doe" role="toolbar" aria-label={t({ nl: "Gekozen stuk", en: "Selected piece" })}>
            {stuk.soort === "notitie" ? (
              <button type="button" onClick={() => setTypt(stuk.id)}><T t={{ nl: "Tekst", en: "Text" }} /></button>
            ) : null}
            {isGroep(stuk) ? (
              <button type="button" onClick={() => naarGroep(stuk)}><T t={{ nl: "Dichterbij", en: "Zoom in" }} /></button>
            ) : null}
            {rolVan(stuk) ? null : (
              <>
                <button type="button" onClick={() => schaal(stuk.id, 1 / 1.2)}><T t={{ nl: "Kleiner", en: "Smaller" }} /></button>
                <button type="button" onClick={() => schaal(stuk.id, 1.2)}><T t={{ nl: "Groter", en: "Larger" }} /></button>
                <button type="button" onClick={() => naarVoren(stuk.id)}><T t={{ nl: "Bovenop", en: "On top" }} /></button>
              </>
            )}
            <button type="button" onClick={() => haalWeg(stuk.id)}><T t={{ nl: "Weghalen", en: "Remove" }} /></button>
            {/* Verplaatsen zonder slepen (WCAG 2.5.7) */}
            {STAPPEN.map(({ naam, draai, x, y }) => (
              <button key={draai} type="button" aria-label={t(naam)} onClick={() => wijzig(stuk.id, (s) => ({ ...s, x: s.x + x, y: s.y + y }))}>
                <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ rotate: `${draai}deg` }}><path d="M3 8h10M9 4l4 4-4 4" /></svg>
              </button>
            ))}
          </div>
        ) : null}
        {stuk && stuk.soort !== "notitie" && groepen.length ? (
          <div className="mb-doe mb-kies" role="group" aria-label={t({ nl: "Groep van deze foto", en: "Group of this photo" })}>
            {groepen.map((g) => (
              <button key={g.id} type="button" aria-pressed={stuk.groep === g.id} onClick={() => zetInGroep(stuk.id, stuk.groep === g.id ? undefined : g.id)}>{g.tekst || "…"}</button>
            ))}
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
        ) : verlegd ? (
          <>
            <T t={{ nl: "Alles ligt netjes naast elkaar.", en: "Everything is laid out side by side." }} />{" "}
            <button type="button" onClick={legTerug}><T t={{ nl: "Leg terug zoals het lag", en: "Put it back as it was" }} /></button>
          </>
        ) : !geladen ? (
          <T t={{ nl: "Moodboard openen", en: "Opening moodboard" }} />
        ) : !link ? (
          <T t={{ nl: "Je moodboard blijft in deze browser bewaard. Bewaar het online om op een ander apparaat of samen verder te gaan. Dan kan ik het ook bekijken.", en: "Your moodboard is kept in this browser. Save it online to continue on another device or together. I can then view it too." }} />
        ) : vuil ? (
          <T t={{ nl: "Je laatste wijzigingen staan nog niet online.", en: "Your latest changes are not online yet." }} />
        ) : (
          <T t={{ nl: "Je moodboard staat online.", en: "Your moodboard is online." }} />
        )}
      </div>
      </div>
      {link ? (
        <div className="mb-link" ref={linkVak}>
          <p>
            <T t={{ nl: "Jouw link. Bewaar hem goed: wie hem heeft, kan het moodboard bekijken en aanpassen. Wat je online bewaart, kan ik ook bekijken.", en: "Your link. Keep it safe: anyone who has it can view and change the moodboard. I can also view what you save online." }} />
          </p>
          <code>{adresVan(link.sleutel)}</code>
          <button type="button" className="ls-knop ls-knop-lijn" onClick={() => void kopieer()}>
            <T t={online === "gekopieerd" ? { nl: "Link gekopieerd", en: "Link copied" } : { nl: "Kopieer link", en: "Copy link" }} />
          </button>
        </div>
      ) : null}

      <Vragen antwoorden={antwoorden} zet={(id, a) => setAntwoorden((v) => ({ ...v, [id]: a }))} uit={!geladen} />

      <Versturen antwoorden={antwoorden} leeg={!stukken.some((s) => s.soort !== "notitie" || (s.rol !== "groep" && s.tekst.trim()))} metVideo={stukken.some((s) => s.soort === "video")} maakBeeld={maakBeeld} zetOnline={() => (link && !vuil ? Promise.resolve(link.sleutel) : bewaarOnline())} />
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
      // Nick krijgt ook de link naar het online bord, dan ziet hij hetzelfde canvas (23 dec 2026).
      // Op de afbeelding staat een video stil, dus dan kan het niet zonder.
      const sleutel = await zetOnline()
      if (sleutel) data.append("online", sleutel)
      else if (metVideo) throw new Error("online")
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
              <T t={{ nl: "Bij het versturen bewaar ik je moodboard ook online en krijg ik de link, zodat ik hetzelfde canvas zie als jij.", en: "Sending also saves your moodboard online and gives me the link, so I see the same canvas as you." }} />{" "}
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
