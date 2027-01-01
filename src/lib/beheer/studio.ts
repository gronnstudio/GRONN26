import Anthropic from "@anthropic-ai/sdk"
import { zonderContact } from "@/lib/crm/agenda"
import { leesJson, wijzigJson } from "@/lib/crm/opslag"
import { deelLink } from "@/lib/crm/deel-link"
import { plusDagen, vandaagNL } from "@/lib/crm/overzicht"
import { VRAAG, heeftVraag, nuNL, zonderVragen, type Plan } from "./inplannen"
import { inArchief, type Fase } from "./fasen"
import { FILMEN, LESSEN, keerTekst, uitschieters, type Soort } from "./instagram-cijfers"
import { MAX_BEELDEN, STIL, passend, schoonBeelden, type Beeld, type Bestand, type Kijk, type Montage, type Gezicht } from "./montage"

// De Studio (eigenaar, 30 dec 2026: "Graag wil ik een dashboard zoals" een content hub): van idee
// tot geplaatste post op één plek. Claude schrijft hooks, script en tekst; Nick kiest, filmt en
// plaatst zelf. Alles in één JSON-document, naast de rest van het dashboard.

export const VORMEN: Soort[] = ["Reel", "Carrousel", "Foto"]
export { FASEN, FASE_KLEUR, type Fase } from "./fasen"

type Tekst = { hook: string; hooks: string[]; script: string; opnames: string; caption: string }
export type StudioPost = Tekst & {
  id: string
  vorm: Soort
  fase: Fase
  idee: string
  /** de dag waarop hij online komt, JJJJ-MM-DD */
  datum: string
  /** sinds welke dag het een idee is; na tien dagen gaat het naar het archief */
  sinds?: string
  /** zelf in het archief gelegd */
  archief?: boolean
  /** wat er stond voordat Claude opnieuw schreef; na een andere vorm ook die vorm en de montage */
  vorige?: Tekst & { vorm?: Soort; montage?: Montage }
  montage?: Montage
  /** de vorm waarvoor de tekst nog geschreven is, zolang Claude hem niet omschreef */
  oudeVorm?: Soort
  /** dezelfde post voor LinkedIn en als story */
  elders?: { linkedin: string; story: string }
  /** wanneer Metricool hem plaatst */
  plan?: Plan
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

type Studio = {
  posts: StudioPost[]
  brein?: Partial<Brein>
  /** de dag waarop Claude de ideeën voor het laatst zelf aanvulde */
  aangevuld?: string
}
const PAD = "dashboard/studio.json"
const start = (): Studio => ({ posts: [] })

export async function leesStudio(): Promise<Studio> {
  const s = await leesJson<Studio>(PAD, start)
  return { ...s, posts: s.posts.map((p) => ({ ...p, ...passend(p.vorm, p) })) }
}
export const wijzigStudio = (f: (s: Studio) => void) => wijzigJson<Studio>(PAD, start, f)

/** Waar Nick nu mee werkt: alles buiten het archief. */
export const actief = (posts: StudioPost[], nu: string) => posts.filter((p) => !inArchief(p, nu))

/** De stappen heten naar wat je echt doet: een foto film je niet. */
export const faseNaam = (vorm: Soort, f: Fase) =>
  vorm === "Reel" ? f : f === "Script" ? "Tekst" : f === "Filmen" ? (vorm === "Foto" ? "Foto maken" : "Foto's maken") : f === "Monteren" ? "Opmaken" : f

/** Wat er op de tegel van een post te zien is: het gemaakte beeld, anders de eerste opname, anders alleen de tekst. */
export function omslagVan(p: StudioPost): { pad: string; tekst: string } {
  const klaar = p.montage?.klaar[0]
  if (klaar) return { pad: klaar, tekst: "" }
  return { pad: p.montage?.beelden.find((b) => b.pad)?.pad ?? "", tekst: (p.montage?.beelden[0]?.tekst || p.hook || p.idee).replace(VRAAG, "…") }
}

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
  // Wat in Metricool staat of nog wacht op zijn beurt vraagt niets, tot zijn tijd voorbij is.
  const klaar = posts.filter((p) => p.fase === "Ingepland" && !(p.plan && p.plan.stand !== "fout" && p.plan.om > nuNL())).sort((a, b) => (a.datum || "9").localeCompare(b.datum || "9"))[0]
  if (klaar?.plan?.stand === "klaar") return { wat: "Staat hij online?", waarom: "Metricool heeft hem geplaatst. Kijk even op Instagram en zet hem op Geplaatst.", post: klaar }
  if (klaar?.plan) return { wat: "Plan hem opnieuw in", waarom: "Hij is niet in Metricool gekomen. Kies een nieuwe tijd.", post: klaar }
  if (klaar?.datum && klaar.datum <= nu) return { wat: klaar.datum === nu ? "Plaats vandaag" : "Is deze al geplaatst?", waarom: "Plan hem in, of plaats hem zelf en zet hem op Geplaatst.", post: klaar }
  const monteren = in_("Monteren")
  if (monteren?.montage?.klaar.length) return { wat: "Plan hem in", waarom: "Het beeld is klaar. Kies een dag en tijd, dan plaatst Metricool hem voor je.", post: monteren }
  if (monteren) return { wat: monteren.vorm === "Reel" ? "Maak de montage af" : "Zet de tekst op je foto", waarom: "Het beeld is er al. Dit is de kortste weg naar een nieuwe post.", post: monteren }
  const filmen = in_("Filmen")
  if (filmen) return { wat: filmen.vorm === "Reel" ? "Ga filmen" : filmen.vorm === "Foto" ? "Maak je foto" : "Maak je foto's", waarom: "De tekst staat klaar, met wat je in beeld nodig hebt.", post: filmen }
  const script = in_("Script")
  if (script) return { wat: "Kies je opening", waarom: script.vorm === "Reel" ? "Kies de eerste zin, lees het script na en ga filmen." : "Kies de eerste zin en lees de tekst na.", post: script }
  const idee = in_("Idee")
  if (idee) return { wat: "Laat Claude hem schrijven", waarom: "Het idee staat er al. Eén tik en je hebt de hele tekst.", post: idee }
  return { wat: "Begin met een idee", waarom: "Er staat niets klaar. Laat Claude je week bedenken, of typ zelf een idee." }
}

/** Wat Claude niet kan weten zette hij als [vul in: …] in de tekst. Hier als losse vragen, elke vraag één keer. */
const vraagUit = (t: string) => t.trim() || "Wat hoort hier?"
const VELDEN = ["hook", "script", "opnames", "caption"] as const
export const vragenVan = (p: StudioPost) => [...new Set([...p.hooks, ...VELDEN.map((v) => p[v])].flatMap((t) => [...t.matchAll(VRAAG)].map((m) => vraagUit(m[1]))))]
export function vulIn(p: StudioPost, antwoorden: Map<string, string>) {
  const f = (t: string) => t.replace(VRAAG, (heel, vraag: string) => antwoorden.get(vraagUit(vraag)) || heel)
  for (const v of VELDEN) p[v] = f(p[v])
  p.hooks = p.hooks.map(f)
  if (p.elders) p.elders = { linkedin: f(p.elders.linkedin), story: f(p.elders.story) }
  if (p.montage) {
    // Staat er een antwoord op het beeld zelf, dan moet dat opnieuw gemaakt worden.
    if (p.montage.beelden.some((b) => f(b.tekst) !== b.tekst)) p.montage.klaar = []
    p.montage.beelden = p.montage.beelden.map((b) => ({ ...b, tekst: f(b.tekst) }))
  }
}

/** De laatste controle voor het plaatsen: vaste regels van Nick, dus zonder Claude. */
export function controle(p: StudioPost): { goed: boolean; wat: string }[] {
  const tekst = `${p.hook}\n${p.caption}`
  // Alleen wat online komt telt: vragen in het script of bij het filmen houden niets tegen.
  const opBeeld = heeftVraag(p.hook) || Boolean(p.montage?.beelden.some((b) => heeftVraag(b.tekst)))
  const eronder = heeftVraag(p.caption)
  const emoji = tekst.match(/\p{Extended_Pictographic}/gu) ?? []
  return [
    { goed: Boolean(p.hook), wat: p.hook ? "Opening gekozen" : "Kies een opening" },
    { goed: Boolean(p.caption), wat: p.caption ? "Tekst onder de post staat er" : "Er is nog geen tekst onder de post" },
    { goed: !p.caption || Boolean(zonderVragen(p.caption)), wat: !eronder ? "Niets meer in te vullen" : zonderVragen(p.caption) ? "Zinnen met een open vraag laat ik weg" : "In elke zin staat nog een open vraag" },
    ...(opBeeld ? [{ goed: false, wat: "Op je beeld staat nog een open vraag" }] : []),
    { goed: !/(^|\s)#\p{L}/u.test(tekst), wat: /(^|\s)#\p{L}/u.test(tekst) ? "Haal de hashtags weg" : "Geen hashtags" },
    { goed: new Set(emoji).size === emoji.length, wat: new Set(emoji).size === emoji.length ? "Geen emoji dubbel" : "Er staat een emoji dubbel in" },
    { goed: Boolean(p.montage?.klaar.length), wat: p.montage?.klaar.length ? "Beeld is gemaakt" : p.vorm === "Reel" ? "Maak de video" : p.vorm === "Foto" ? "Maak de foto met tekst" : "Maak de beelden" },
  ]
}
export const kanInplannen = (p: StudioPost) => controle(p).every((c) => c.goed)

/** Wat Claude in Metricool moet zetten, met tijdelijke links naar het beeld. */
export async function inTePlannen(site: string) {
  const nu = nuNL()
  return (await leesStudio()).posts.flatMap((p) => {
    if (p.plan?.stand !== "wacht" || p.plan.om <= nu || !kanInplannen(p)) return []
    // Metricool mag het beeld ophalen tot twee dagen na het plaatsen.
    const tot = Date.parse(`${p.plan.om}:00Z`) + 2 * 86_400_000
    return [{ id: p.id, om: p.plan.om, tijdzone: "Europe/Amsterdam", soort: p.vorm === "Reel" ? "REEL" : "POST", instagram: zonderVragen(p.caption), linkedin: p.plan.linkedin ? zonderVragen(p.elders?.linkedin ?? "") : "", media: p.montage!.klaar.map((pad) => site + deelLink(pad, tot)) }]
  })
}

/** Hoe het ging in Metricool. `om` moet nog kloppen: intussen kan Nick hem eruit gehaald of verzet hebben. */
export async function zetGepland(id: string, om: string, stand: "klaar" | "fout", melding: string, link?: string) {
  let gelukt = false
  await wijzigStudio((s) => {
    const p = s.posts.find((x) => x.id === id)
    gelukt = p?.plan?.stand === "wacht" && p.plan.om === om
    if (gelukt) Object.assign(p!.plan!, { stand, melding: melding || undefined, link })
  })
  return gelukt
}

/** Het begin van een tekst, alleen letters en cijfers: zo herkennen we een post ook met een andere emoji of witregel. */
const herken = (t: string) => t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "").slice(0, 60)

/** Een Instagram-post zoals hij in Metricool staat. */
export type InMetricool = { tekst: string; om: string; online: boolean }

/** Zet de kaarten gelijk met Metricool, ook als een post daar buiten de Studio om is ingepland. Geeft de bijgewerkte id's terug. */
export async function gelijkMetMetricool(lijst: InMetricool[]) {
  const ids = new Set<string>()
  await wijzigStudio((s) => {
    ids.clear()
    // Wat online staat als laatste: dat wint als dezelfde tekst er twee keer in staat.
    for (const m of [...lijst].sort((a, b) => +a.online - +b.online)) {
      const begin = herken(m.tekst)
      const zelfde = s.posts.filter((p) => p.fase !== "Geplaatst" && begin.length >= 15 && herken(zonderVragen(p.caption)) === begin)
      // Twee kaarten met hetzelfde begin: dan weten we niet welke het is.
      if (zelfde.length !== 1) continue
      const p = zelfde[0]
      const fase = m.online ? "Geplaatst" : "Ingepland"
      if (p.fase === fase && p.plan?.stand === "klaar" && p.plan.om === m.om) continue
      p.plan = { om: m.om, linkedin: p.plan?.linkedin ?? false, stand: "klaar", link: p.plan?.link }
      p.datum = m.om.slice(0, 10)
      p.fase = fase
      p.archief = undefined
      ids.add(p.id)
    }
  })
  return [...ids]
}

/** De dagen waarop Claude een post zet: hooguit vier van de komende zeven, eerst di, do en za (POSTTIJDEN in social.ts). */
export function vrijeDagen(posts: StudioPost[], nu: string) {
  const VOORKEUR = [2, 4, 6, 3, 5, 0, 1]
  const vol = new Set(posts.map((p) => p.datum))
  const week = Array.from({ length: 7 }, (_, i) => plusDagen(nu, i + 1))
  const vrij = week.filter((d) => !vol.has(d)).sort((a, b) => VOORKEUR.indexOf(new Date(a).getUTCDay()) - VOORKEUR.indexOf(new Date(b).getUTCDay()))
  return vrij.slice(0, Math.max(0, 4 - (week.length - vrij.length))).sort()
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
  Carrousel: "Een carrousel van 5 tot 7 beelden om te bewaren. Het script is de tekst per beeld, elk beeld op een eigen regel, hooguit 15 woorden per beeld. Zet geen \"Beeld 1\" of een ander nummer voor de regel. Opnames zijn foto's, geen filmpjes.",
  Foto: "Eén foto, dus één beeld. De openingszin is de tekst die op de foto staat, hooguit acht woorden. Het script is leeg. Opnames is één regel: welke foto Nick maakt. De caption vertelt het hele verhaal zelf. Schrijf nergens over een video, filmen, swipen of een tweede beeld.",
}

const REGELS = `Je schrijft Instagram-posts voor Nick, in zijn stem en in de ik-vorm. Nick leest alles na en plaatst zelf.
Gebruik alleen feiten uit het idee en uit het Brein. Ontbreekt er iets, zoals een maat, een plaats of wat er precies gebeurde, zet dan [vul in: …] op die plek. Verzin nooit een gebeurtenis, uitspraak, klant of getal.
Drie openingszinnen die echt van elkaar verschillen: een fout of misverstand, iets persoonlijks, en een resultaat of vraag. Hooguit twaalf woorden, hard en concreet. Elke opening is een hele zin die je snapt zonder het beeld of de rest te kennen, en noemt waar het over gaat (vijver, border, oprit). Een getal maakt hem sterker, maar alleen een getal uit het idee of het Brein.
De caption begint met een sterke eerste regel, vertelt daarna een verhaal en eindigt met één vraag of één verzoek. Noem dienst en streek waar dat vanzelf past. Een paar emoji's, elke hooguit één keer.
Platte tekst: geen markdown, geen hashtags, geen gedachtestreepjes.`

/** Laat Claude hooks, script, opnames en caption schrijven, of alleen drie andere openingen. Geeft een zin terug als het niet lukte. */
export async function schrijfPost(p: Pick<StudioPost, "vorm" | "idee" | "hook" | "hooks" | "script" | "opnames" | "caption">, brein: Brein, opmerking: string, alleenOpening: boolean, was?: Soort): Promise<Omit<Tekst, "hook"> | string> {
  const opdracht = [
    `Idee: ${p.idee}`,
    VORMREGEL[p.vorm],
    watWerkt(),
    (opmerking || alleenOpening || was) && (p.caption || p.script) && `Dit stond er al. Opening: ${p.hook}\nScript: ${p.script}\nCaption: ${p.caption}`,
    p.hook && !p.caption && !p.script && `Deze opening koos Nick al, zet hem als eerste van de drie: ${p.hook}`,
    alleenOpening && `Schrijf alleen drie nieuwe openingen die bij dit script passen, anders dan deze:\n${[p.hook, ...p.hooks].filter(Boolean).join("\n")}`,
    was && `Dit was een ${was.toLowerCase()} en Nick maakt er nu een ${p.vorm.toLowerCase()} van. Houd het onderwerp, de feiten en de toon. Schrijf script, opnames en caption opnieuw voor deze vorm, zodat niets meer naar een ${was.toLowerCase()} verwijst.`,
    opmerking && `Wat Nick anders wil: ${opmerking}`,
  ]
  const d = await vraagClaude(`${REGELS}\n\n${breinTekst(brein)}`, [{ type: "text", text: zonderContact(opdracht.filter(Boolean).join("\n\n")) }], alleenOpening ? ALLEEN_HOOKS : SCHEMA)
  if (typeof d === "string") return d
  if (alleenOpening) {
    const hooks = regels(d.hooks).slice(0, 3).map((h) => h.slice(0, 200))
    return hooks.length ? { hooks, script: p.script, opnames: p.opnames, caption: p.caption } : LEEG
  }
  return alsTekst(d, p.vorm) ?? LEEG
}

const LEEG = "Er kwam geen bruikbare tekst terug. Probeer het nog eens."
const regels = (x: unknown) => (Array.isArray(x) ? x.map((y) => String(y).trim()).filter(Boolean) : [])
/** Het antwoord van Claude, op maat geknipt. Niets als de opening of de caption ontbreekt. */
function alsTekst(d: Record<string, unknown>, vorm: Soort): Omit<Tekst, "hook"> | undefined {
  const hooks = regels(d.hooks).slice(0, 3).map((h) => h.slice(0, 200))
  const caption = String(d.caption ?? "").trim().slice(0, 2200)
  if (hooks.length && caption) return { hooks, ...passend(vorm, { script: String(d.script ?? "").trim().slice(0, 5000), opnames: regels(d.opnames).join("\n").slice(0, 3000) }), caption }
}

const watWerkt = () => `Zijn best bekeken posts:
${uitschieters().slice(0, 6).map((u) => `- ${u.post.soort}, ${keerTekst(u.keer)} zijn gemiddelde: ${u.post.hook}`).join("\n")}

Wat zijn cijfers leren:
${LESSEN.map((l) => `- ${l}`).join("\n")}`

const WEEK = {
  type: "object",
  additionalProperties: false,
  required: ["posts"],
  properties: {
    posts: {
      type: "array",
      items: {
        ...SCHEMA,
        required: ["idee", "vorm", ...SCHEMA.required],
        properties: { idee: { type: "string", description: "Waar de post over gaat en waarom juist nu, in één of twee zinnen." }, vorm: { type: "string", enum: VORMEN }, ...SCHEMA.properties },
      },
    },
  },
}

/** Claude bedenkt een hele week: per dag een post met openingen, script, opnames en tekst. */
export async function bedenkWeek(posts: StudioPost[], brein: Brein, dagen: string[], speelt: string): Promise<Omit<StudioPost, "id">[] | string> {
  const datum = (d: string) => new Date(d).toLocaleDateString("nl-NL", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" })
  const opdracht = [
    `Bedenk ${dagen.length} posts, op volgorde voor: ${dagen.map(datum).join("; ")}.`,
    `Kies onderwerpen die passen bij de tijd van het jaar in Zuid-Limburg en die Nick alleen, met zijn telefoon, die week kan filmen. Hij heeft niet elke dag een klus: een post die thuis of recht in de camera kan is ook goed. Wissel af: minstens de helft reels, één carrousel om te bewaren, en in minstens één post vertelt Nick iets over zichzelf. Hooguit één post biedt iets aan.`,
    `Uitleg over het vak mag je geven als elke hovenier het erover eens is. Wat Nick zelf meemaakte haal je uit het Brein of laat je hem invullen met [vul in: …], hooguit twee per post.`,
    speelt && `Wat er deze week bij Nick speelt, begin daarmee: ${speelt}`,
    Object.values(VORMREGEL).join("\n"),
    watWerkt(),
    `Ideeën die al op de plank lagen, je mag er een van nemen:\n${FILMEN.items.map((f) => `- ${f.vorm}: ${f.wat}. ${f.hoe}`).join("\n")}`,
    posts.length > 0 && `Dit staat er al, kies iets anders:\n${posts.slice(0, 40).map((p) => `- ${p.hook || p.idee}`).join("\n")}`,
  ]
  const d = await vraagClaude(`${REGELS}\n\n${breinTekst(brein)}`, [{ type: "text", text: zonderContact(opdracht.filter(Boolean).join("\n\n")) }], WEEK, 16000)
  if (typeof d === "string") return d
  const uit = (Array.isArray(d.posts) ? (d.posts as Record<string, unknown>[]) : []).slice(0, dagen.length).flatMap((x, i) => {
    const vorm = VORMEN.find((v) => v === x.vorm) ?? "Reel"
    const t = alsTekst(x, vorm)
    const idee = String(x.idee ?? "").trim().slice(0, 1000)
    return t && idee ? [{ ...t, idee, hook: t.hooks[0], vorm, fase: "Script" as const, datum: dagen[i] }] : []
  })
  return uit.length ? uit : LEEG
}

const IDEEEN = {
  type: "object",
  additionalProperties: false,
  required: ["ideeen"],
  properties: {
    ideeen: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["opening", "idee", "vorm"],
        properties: {
          opening: { type: "string", description: "De eerste zin van de post, hooguit twaalf woorden." },
          idee: { type: "string", description: "Wat Nick laat zien of vertelt, en waarom dit nu past. Twee of drie korte zinnen." },
          vorm: { type: "string", enum: VORMEN },
        },
      },
    },
  },
}

/** Losse ideeën voor op de plank, zonder dag. De rest schrijft Claude pas als Nick er een kiest. */
export async function bedenkIdeeen(posts: StudioPost[], brein: Brein, aantal: number, nu: string): Promise<Omit<StudioPost, "id">[] | string> {
  const opdracht = [
    `Bedenk ${aantal} ideeën voor posts. Schrijf ze nog niet uit. Het is ${new Date(nu).toLocaleDateString("nl-NL", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}.`,
    "Kies wat past bij de tijd van het jaar in Zuid-Limburg en wat Nick alleen, met zijn telefoon, in een kwartier kan maken. Hij heeft niet elke dag een klus: iets dat thuis of recht in de camera kan is ook goed. Wissel af tussen vijvers, tuinen, bestrating en Nick zelf, en tussen reel, carrousel en foto. Minstens de helft reels.",
    "Elk idee is concreet: één fout, één vraag van een klant, één moment of één stap. Geen algemene tips. Geen [vul in: …] in de opening. Een gebeurtenis die niet in het Brein staat, verzin je niet.",
    watWerkt(),
    posts.length > 0 && `Dit was er al, ook wat Nick liet liggen. Kies iets anders:\n${posts.slice(0, 80).map((p) => `- ${p.hook || p.idee}`).join("\n")}`,
  ]
  const d = await vraagClaude(`${REGELS}\n\n${breinTekst(brein)}`, [{ type: "text", text: zonderContact(opdracht.filter(Boolean).join("\n\n")) }], IDEEEN)
  if (typeof d === "string") return d
  const uit = (Array.isArray(d.ideeen) ? (d.ideeen as Record<string, unknown>[]) : []).slice(0, aantal).flatMap((x) => {
    const [hook, idee] = [String(x.opening ?? "").trim().slice(0, 200), String(x.idee ?? "").trim().slice(0, 1000)]
    return hook && idee ? [{ idee, hook, hooks: [], script: "", opnames: "", caption: "", datum: "", vorm: VORMEN.find((v) => v === x.vorm) ?? "Reel", fase: "Idee" as const, sinds: nu }] : []
  })
  return uit.length ? uit : LEEG
}

/** Zoveel ideeën liggen er klaar; zakt het onder de ondergrens, dan vult Claude ze zelf aan, hooguit één keer per dag. */
const PLANK = { vol: 8, onder: 5 }
export async function vulIdeeenAan() {
  const nu = vandaagNL()
  const tekort = (s: Studio) => {
    const n = actief(s.posts, nu).filter((p) => p.fase === "Idee").length
    return n < PLANK.onder && s.aangevuld !== nu ? PLANK.vol - n : 0
  }
  if (!process.env.ANTHROPIC_API_KEY || !tekort(await leesStudio())) return
  // Eerst de dag opschrijven: twee rondes tegelijk vragen het dan niet allebei.
  let aantal = 0
  const s = await wijzigStudio((x) => {
    aantal = tekort(x)
    if (aantal) x.aangevuld = nu
  })
  if (!aantal) return
  const uit = await bedenkIdeeen(s.posts, breinVan(s), aantal, nu)
  if (typeof uit !== "string") await wijzigStudio((x) => void x.posts.unshift(...uit.map((p) => ({ ...p, id: crypto.randomUUID() }))))
}

const ELDERS = {
  type: "object",
  additionalProperties: false,
  required: ["linkedin", "story"],
  properties: {
    linkedin: { type: "string", description: "De LinkedIn-post." },
    story: { type: "string", description: "De tekst voor de story, elk beeld op een eigen regel." },
  },
}

/** Dezelfde post, herschreven voor LinkedIn en als story. */
export async function schrijfElders(p: StudioPost, brein: Brein): Promise<NonNullable<StudioPost["elders"]> | string> {
  const d = await vraagClaude(
    `${REGELS}\n\n${breinTekst(brein)}`,
    [{ type: "text", text: zonderContact(`Dit is de Instagram-post.\nOpening: ${p.hook}\nScript: ${p.script}\nTekst: ${p.caption}

Maak er twee dingen van, met alleen feiten die hierboven staan:
LinkedIn: zakelijker, voor mensen bij gemeenten, woningcorporaties en bedrijven met een terrein. Een eerste zin die een aanname omdraait, daarna korte alinea's, en één vraag aan het eind. Hooguit 150 woorden, hooguit één emoji.
Story: ${p.vorm === "Foto" ? "één beeld, dus één zin van hooguit twaalf woorden die om een reactie of een DM vraagt." : "drie beelden, elk hooguit tien woorden. Het eerste maakt nieuwsgierig, het laatste vraagt om een reactie of een DM. Zet geen nummers voor de regels."}`) }],
    ELDERS,
  )
  if (typeof d === "string") return d
  const uit = { linkedin: String(d.linkedin ?? "").trim().slice(0, 3000), story: String(d.story ?? "").trim().slice(0, 600) }
  return uit.linkedin && uit.story ? uit : LEEG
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
  Carrousel: `Maak een carrousel van 5 tot 7 beelden. Elk beeld krijgt één foto, of één moment uit een video (van), met de tekst uit het script erop, hooguit 15 woorden. Beeld één draagt de openingszin. Zijn er te weinig goede foto's, gebruik dan nr 0 voor een beeld met alleen tekst. Gebruik dezelfde foto niet twee keer.`,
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

const GEZICHTEN = {
  type: "object",
  additionalProperties: false,
  required: ["gezichten"],
  properties: {
    gezichten: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["nr", "x", "y"],
        properties: {
          nr: { type: "integer", description: "Het nummer van het beeld." },
          x: { type: "number", description: "Midden van het gezicht, van 0 (links) tot 1 (rechts)." },
          y: { type: "number", description: "Hoogte van de ogen, van 0 (boven) tot 1 (onder)." },
        },
      },
    },
  },
}

/** Zoekt op elk beeld het grootste gezicht. Geeft een zin terug als het niet lukte. */
export async function vindGezichten(beelden: string[]): Promise<(Gezicht | null)[] | string> {
  const d = await vraagClaude(
    "Je bepaalt de uitsnede van foto's. Geef per beeld precies waar het gezicht zit van de persoon die het grootst in beeld is, gemeten over het hele beeld. Het gaat alleen om de plek, niet om wie het is. Is er geen gezicht te zien, sla dat beeld dan over.",
    beelden.flatMap((data, i) => [{ type: "text" as const, text: `Beeld ${i + 1}` }, { type: "image" as const, source: { type: "base64" as const, media_type: "image/jpeg" as const, data } }]),
    GEZICHTEN,
  )
  if (typeof d === "string") return d
  const uit: (Gezicht | null)[] = beelden.map(() => null)
  for (const g of (Array.isArray(d.gezichten) ? d.gezichten : []) as (Gezicht & { nr: number })[])
    if (g.nr >= 1 && g.nr <= uit.length && g.x >= 0 && g.x <= 1 && g.y >= 0 && g.y <= 1) uit[g.nr - 1] = { x: g.x, y: g.y }
  return uit
}

const breinTekst = (brein: Brein) => `Het Brein van Nick:\n${BREIN.filter((b) => brein[b.sleutel]).map((b) => `${b.naam}: ${brein[b.sleutel]}`).join("\n\n")}`

/** Eén vraag aan Claude met een vast antwoordschema. Geeft een zin voor Nick terug als het niet lukte. */
async function vraagClaude(systeem: string, inhoud: Anthropic.Beta.BetaContentBlockParam[], schema: Record<string, unknown>, max = 8000): Promise<Record<string, unknown> | string> {
  if (!process.env.ANTHROPIC_API_KEY) return "Claude is niet ingesteld."
  try {
    const r = await new Anthropic().beta.messages.create({
      model: "claude-opus-5-6",
      max_tokens: max,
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
