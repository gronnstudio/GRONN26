import Anthropic from "@anthropic-ai/sdk"
import { zonderContact } from "@/lib/crm/agenda"
import { leesJson, wijzigJson } from "@/lib/crm/opslag"
import { LESSEN, keerTekst, uitschieters, type Soort } from "./instagram-cijfers"
import { MAX_BEELDEN, STIL, schoonBeelden, type Beeld, type Bestand, type Kijk, type Montage } from "./montage"

// De Studio (eigenaar, 30 dec 2026: "Graag wil ik een dashboard zoals" een content hub): van idee
// tot geplaatste post op één plek. Claude schrijft hooks, script en tekst; Nick kiest, filmt en
// plaatst zelf. Alles in één JSON-document, naast de rest van het dashboard.

export const VORMEN: Soort[] = ["Reel", "Carrousel", "Foto"]
export const FASEN = ["Idee", "Script", "Filmen", "Monteren", "Ingepland", "Geplaatst"] as const
export type Fase = (typeof FASEN)[number]

type Tekst = { hook: string; hooks: string[]; script: string; opnames: string; caption: string }
export type StudioPost = Tekst & {
  id: string
  vorm: Soort
  fase: Fase
  idee: string
  /** de dag waarop hij online komt, JJJJ-MM-DD */
  datum: string
  /** wat er stond voordat Claude opnieuw schreef */
  vorige?: Tekst
  montage?: Montage
}

export const BREIN = [
  {
    sleutel: "verhaal",
    naam: "Jouw verhaal",
    uitleg: "Waar je begon, waarom je dit doet, wat je hebt meegemaakt.",
    begin: "Ik ben Nick van GRØNN Studio. Een half jaar voor eind november 2026 had ik geen bedrijf, geen klanten, geen machine en geen rijbewijs. Wel een idee dat niet wegging: tuinen maken die leven, in plaats van tuinen vol grind en worteldoek. Ik begon met een schep en een kruiwagen, en een taxichauffeur reed me naar de klussen. Van elk eerste geld kocht ik gereedschap: een steenzaagtafel, een trilplaat. Ik ben vader; dat leerde me aandacht geven en verantwoordelijkheid nemen.",
  },
  {
    sleutel: "publiek",
    naam: "Voor wie je het maakt",
    uitleg: "Wie kijkt er, en waar zit die persoon mee.",
    begin: "Huiseigenaren in Stein en omgeving met een vijver die groen wordt, een tuin die te veel werk is of bestrating die verzakt. Ze willen vooraf weten wat het kost en met één persoon te maken hebben. Ik maak en onderhoud vijvers en natuurlijke tuinen, met een vaste prijs vooraf.",
  },
  {
    sleutel: "stem",
    naam: "Hoe je praat",
    uitleg: "Woorden en toon die van jou zijn.",
    begin: "Nederlands, je en jij, warm en direct. Korte zinnen. Eerst een verhaal of een fout, dan pas de uitleg. De eerste regel moet hard binnenkomen, zoals: Een vijver met groen water heeft een hartstilstand.",
  },
  {
    sleutel: "bewijs",
    naam: "Bewijs",
    uitleg: "Echte projecten en cijfers die Claude mag noemen.",
    begin: "Vijverrenovatie: twee vijvers, een waterval en een beekloop, 44 planten van 7 soorten, zo'n 5.000 liter water, zo'n 120 uur werk.\nGazon: 90 m² graszoden in één dag.\nParkeerplaatsen in Beek: 77 m² klinkers op korrelmix en zandbed.",
  },
  {
    sleutel: "nooit",
    naam: "Wat je nooit wilt",
    uitleg: "Hier houdt Claude zich altijd aan.",
    begin: "Geen hashtags. Geen algemene verkooppraat. Geen verzonnen verhalen, klanten of cijfers. Geen adres. Niet vragen om te bellen, wel om een foto of een DM. Geen kinderen in beeld. Geen emoji twee keer in dezelfde tekst.",
  },
  {
    sleutel: "geleerd",
    naam: "Onthouden",
    uitleg: "Opmerkingen die je bij een post liet onthouden. Eén per regel, haal weg wat niet meer klopt.",
    begin: "",
  },
] as const
export type BreinVak = (typeof BREIN)[number]["sleutel"]
export type Brein = Record<BreinVak, string>

type Studio = { posts: StudioPost[]; brein?: Partial<Brein> }
const PAD = "dashboard/studio.json"
const start = (): Studio => ({ posts: [] })

export const leesStudio = () => leesJson<Studio>(PAD, start)
export const wijzigStudio = (f: (s: Studio) => void) => wijzigJson<Studio>(PAD, start, f)

/** Wat Nick bewaarde, en anders wat we al van hem weten. */
export const breinVan = (s: Studio) => Object.fromEntries(BREIN.map((b) => [b.sleutel, s.brein?.[b.sleutel] ?? b.begin])) as Brein
/** Onthouden telt niet mee: dat vult zich vanzelf. */
export const gevuld = (b: Brein) => {
  const vakken = BREIN.filter((x) => x.begin)
  return Math.round((100 * vakken.filter((x) => b[x.sleutel].trim().length >= 40).length) / vakken.length)
}

/** Wat nu het meeste oplevert: eerst wat vandaag online moet, dan wat het verst gevorderd is. */
export function volgendeStap(posts: StudioPost[], nu: string): { wat: string; waarom: string; post?: StudioPost } {
  const in_ = (f: Fase) => posts.filter((p) => p.fase === f).sort((a, b) => (a.datum || "9").localeCompare(b.datum || "9"))[0]
  const klaar = in_("Ingepland")
  if (klaar?.datum && klaar.datum <= nu) return { wat: klaar.datum === nu ? "Plaats vandaag" : "Is deze al geplaatst?", waarom: "Kopieer de tekst, plaats hem in Instagram en zet hem op Geplaatst.", post: klaar }
  const monteren = in_("Monteren")
  if (monteren?.montage?.klaar.length) return { wat: "Kies een dag", waarom: "De montage is klaar. Kies wanneer hij online komt en zet hem op Ingepland.", post: monteren }
  if (monteren) return { wat: "Maak de montage af", waarom: "Het beeld is er al. Dit is de kortste weg naar een nieuwe post.", post: monteren }
  const filmen = in_("Filmen")
  if (filmen) return { wat: "Ga filmen", waarom: "Het script staat klaar, met wat je in beeld nodig hebt.", post: filmen }
  const script = in_("Script")
  if (script) return { wat: "Kies je opening", waarom: "Kies de eerste zin, lees het script na en ga filmen.", post: script }
  const idee = in_("Idee")
  if (idee) return { wat: "Laat er een script van maken", waarom: "Het idee staat er al.", post: idee }
  return { wat: "Begin met een idee", waarom: "Er staat niets klaar. Typ hierboven wat je vandaag meemaakt, of maak een vervolg op een post die goed liep." }
}

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["hooks", "script", "opnames", "caption"],
  properties: {
    hooks: { type: "array", items: { type: "string" }, description: "Precies drie verschillende openingszinnen." },
    script: { type: "string", description: "Wat Nick zegt of wat er op de beelden staat, zonder de openingszin." },
    opnames: { type: "array", items: { type: "string" }, description: "Wat er in beeld moet, één shot of beeld per regel." },
    caption: { type: "string", description: "De tekst onder de post." },
  },
}

const ALLEEN_HOOKS = { ...SCHEMA, required: ["hooks"], properties: { hooks: SCHEMA.properties.hooks } }

const VORMREGEL: Record<Soort, string> = {
  Reel: "Een reel van 20 tot 35 seconden. Het script is wat Nick zegt, hooguit 80 woorden. In de eerste twee seconden is de fout of het resultaat al in beeld.",
  Carrousel: "Een carrousel van 5 tot 7 beelden om te bewaren. Het script is de tekst per beeld, elk beeld op een eigen regel, hooguit 15 woorden per beeld.",
  Foto: "Eén foto. Het script is de korte tekst op de foto, of leeg als de foto zonder tekst sterker is.",
}

const REGELS = `Je schrijft Instagram-posts voor Nick, in zijn stem en in de ik-vorm. Nick leest alles na en plaatst zelf.
Gebruik alleen feiten uit het idee en uit het Brein. Ontbreekt er iets, zoals een maat, een plaats of wat er precies gebeurde, zet dan [vul in: …] op die plek. Verzin nooit een gebeurtenis, uitspraak, klant of getal.
Drie openingszinnen die echt van elkaar verschillen: een fout of misverstand, iets persoonlijks, en een resultaat of vraag. Hooguit twaalf woorden, hard en concreet. Elke opening is een hele zin die je snapt zonder het beeld of de rest te kennen, en noemt waar het over gaat (vijver, border, oprit). Een getal maakt hem sterker, maar alleen een getal uit het idee of het Brein.
De caption begint met een sterke eerste regel, vertelt daarna een verhaal en eindigt met één vraag of één verzoek. Noem dienst en streek waar dat vanzelf past. Een paar emoji's, elke hooguit één keer.
Platte tekst: geen markdown, geen hashtags, geen gedachtestreepjes.`

/** Laat Claude hooks, script, opnames en caption schrijven, of alleen drie andere openingen. Geeft een zin terug als het niet lukte. */
export async function schrijfPost(p: Pick<StudioPost, "vorm" | "idee" | "hook" | "hooks" | "script" | "opnames" | "caption">, brein: Brein, opmerking: string, alleenOpening: boolean): Promise<Omit<Tekst, "hook"> | string> {
  const beste = uitschieters().slice(0, 6).map((u) => `- ${u.post.soort}, ${keerTekst(u.keer)} zijn gemiddelde: ${u.post.hook}`)
  const opdracht = [
    `Idee: ${p.idee}`,
    VORMREGEL[p.vorm],
    `Zijn best bekeken posts:\n${beste.join("\n")}`,
    `Wat zijn cijfers leren:\n${LESSEN.map((l) => `- ${l}`).join("\n")}`,
    (opmerking || alleenOpening) && p.caption && `Dit stond er al. Opening: ${p.hook}\nScript: ${p.script}\nCaption: ${p.caption}`,
    alleenOpening && `Schrijf alleen drie nieuwe openingen die bij dit script passen, anders dan deze:\n${[p.hook, ...p.hooks].filter(Boolean).join("\n")}`,
    opmerking && `Wat Nick anders wil: ${opmerking}`,
  ]
  const d = await vraagClaude(`${REGELS}\n\n${breinTekst(brein)}`, [{ type: "text", text: zonderContact(opdracht.filter(Boolean).join("\n\n")) }], alleenOpening ? ALLEEN_HOOKS : SCHEMA)
  if (typeof d === "string") return d
  const regels = (x: unknown) => (Array.isArray(x) ? x.map((y) => String(y).trim()).filter(Boolean) : [])
  const hooks = regels(d.hooks).slice(0, 3).map((h) => h.slice(0, 200))
  if (alleenOpening && hooks.length) return { hooks, script: p.script, opnames: p.opnames, caption: p.caption }
  if (!hooks.length || !String(d.caption ?? "").trim()) return "Er kwam geen bruikbare tekst terug. Probeer het nog eens."
  return { hooks, script: String(d.script ?? "").trim().slice(0, 5000), opnames: regels(d.opnames).join("\n").slice(0, 3000), caption: String(d.caption).trim().slice(0, 2200) }
}

const MONTAGE = {
  type: "object",
  additionalProperties: false,
  required: ["stukken"],
  properties: {
    stukken: {
      type: "array",
      description: "De montage op volgorde.",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["nr", "van", "tot", "tekst"],
        properties: {
          nr: { type: "integer", description: "Het nummer van het bestand, of 0 voor een beeld met alleen tekst." },
          van: { type: "number", description: "Begin in seconden. 0 bij een foto of tekst." },
          tot: { type: "number", description: "Einde in seconden. Bij een foto of tekst hoe lang hij blijft staan." },
          tekst: { type: "string", description: "De tekst in beeld, of leeg." },
        },
      },
    },
  },
}

const MONTEER: Record<Soort, string> = {
  Reel: `Maak een reel van 15 tot 35 seconden. Begin met het sterkste beeld en zet de openingszin als tekst op het eerste stuk. Knip strak: een stuk duurt meestal 1,5 tot 5 seconden en je mag hetzelfde bestand vaker gebruiken. Praat hij in beeld, laat dat stuk dan heel en knip alleen in de stiltes. Verdeel daarna het script in korte zinnen over de stukken, in volgorde, hooguit 12 woorden per stuk. Past er geen zin bij een stuk, laat de tekst dan leeg.`,
  Carrousel: `Maak een carrousel van 5 tot 7 beelden. Elk beeld krijgt één foto, of één moment uit een video (van), met de tekst uit het script eronder, hooguit 15 woorden. Beeld één draagt de openingszin. Zijn er te weinig goede foto's, gebruik dan nr 0 voor een beeld met alleen tekst. Gebruik dezelfde foto niet twee keer.`,
  Foto: `Kies de ene beste foto, of het beste moment uit een video (van), met de openingszin als tekst. Geef precies één stuk terug.`,
}

/** Laat Claude de opnames bekijken en een montage voorstellen. Geeft een zin terug als het niet lukte. */
export async function monteerPost(p: StudioPost, brein: Brein, bestanden: Bestand[], kijk: Kijk[], opmerking: string): Promise<Beeld[] | string> {
  const lijst = bestanden.map((b) => `Bestand ${b.nr}: ${b.soort}${b.soort === "video" ? `, ${b.duur.toFixed(1)} s, geluid te horen op ${b.geluid.map(([a, z]) => `${a.toFixed(1)}-${z.toFixed(1)}`).join(", ") || "geen moment"}` : ""}`)
  const tekst = zonderContact([`Idee: ${p.idee}`, `Openingszin: ${p.hook || "nog geen, bedenk er zelf een uit het idee"}`, `Script:\n${p.script || "nog geen, gebruik het idee"}`, lijst.join("\n"), MONTEER[p.vorm], opmerking && `Wat Nick wil: ${opmerking}`].filter(Boolean).join("\n\n"))
  const d = await vraagClaude(
    `Je monteert Instagram-posts voor Nick, hovenier. Je ziet stilstaande beelden uit zijn opnames, met het bestandsnummer en de seconde erbij. Je hoort het geluid niet.
Gebruik alleen tekst die in het idee of het script staat, je mag hem inkorten. Verzin niets. Sla tekst met [vul in: …] over.
Gebruik nooit een stuk waarop een kind te zien is. Kies scherpe beelden. Platte tekst, geen emoji's, geen hashtags.

${breinTekst(brein)}`,
    [...kijk.flatMap((k) => [{ type: "text" as const, text: `Bestand ${k.nr}, seconde ${k.tijd.toFixed(1)}` }, { type: "image" as const, source: { type: "base64" as const, media_type: "image/jpeg" as const, data: k.jpg } }]), { type: "text", text: tekst }],
    MONTAGE,
  )
  if (typeof d === "string") return d
  const stukken = (Array.isArray(d.stukken) ? d.stukken : []) as { nr: number; van: number; tot: number; tekst: string }[]
  const beelden = schoonBeelden(
    stukken.slice(0, p.vorm === "Foto" ? 1 : MAX_BEELDEN).flatMap((x): Partial<Beeld>[] => {
      const b = bestanden.find((y) => y.nr === x.nr)
      if (!b) return x.nr === 0 && x.tekst ? [{ id: crypto.randomUUID(), soort: "tekst", van: 0, tot: x.tot || STIL, tekst: x.tekst }] : []
      // Claude mag nooit voorbij het einde van een opname knippen.
      const van = Math.min(Math.max(0, x.van), Math.max(0, b.duur - 0.3))
      return [{ id: crypto.randomUUID(), pad: b.pad, van, tot: b.soort === "video" ? Math.min(b.duur, Math.max(x.tot, van + 0.3)) : x.tot || STIL, tekst: x.tekst }]
    }),
  )
  return beelden.length ? beelden : "Claude kon hier geen montage van maken. Probeer andere opnames."
}

const breinTekst = (brein: Brein) => `Het Brein van Nick:\n${BREIN.filter((b) => brein[b.sleutel]).map((b) => `${b.naam}: ${brein[b.sleutel]}`).join("\n\n")}`

/** Eén vraag aan Claude met een vast antwoordschema. Geeft een zin voor Nick terug als het niet lukte. */
async function vraagClaude(systeem: string, inhoud: Anthropic.Beta.BetaContentBlockParam[], schema: Record<string, unknown>): Promise<Record<string, unknown> | string> {
  if (!process.env.ANTHROPIC_API_KEY) return "Claude is niet ingesteld."
  try {
    const r = await new Anthropic().beta.messages.create({
      model: "claude-opus-5-6",
      max_tokens: 8000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "low", format: { type: "json_schema", schema } },
      system: zonderContact(systeem),
      messages: [{ role: "user", content: inhoud }],
    })
    if (r.stop_reason === "refusal") return "Hier kan Claude niets van maken. Probeer het idee anders te zeggen."
    return JSON.parse(r.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("")) as Record<string, unknown>
  } catch (fout) {
    if (fout instanceof Anthropic.RateLimitError) return "Het is even te druk bij Claude. Probeer het zo nog eens."
    if (fout instanceof SyntaxError) return "Het antwoord kwam niet goed door. Probeer het nog eens."
    if (!(fout instanceof Anthropic.APIError)) throw fout
    // Alleen de status en het verzoeknummer, geen tekst van Nick in de logs.
    console.error("Studio: Claude gaf een fout", fout.status, fout.requestID)
    if (fout.status === 401 || fout.status === 403) return "De sleutel van Claude werkt niet meer. Zet een nieuwe in Vercel."
    return "Claude is nu niet bereikbaar. Probeer het zo nog eens."
  }
}
