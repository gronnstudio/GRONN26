// Een klare post in Metricool zetten (eigenaar, 30 dec 2026: "bewaar of deel, daarvoor hebben we
// toch metricool aangekoppeld?"). Metricool laat een website alleen toe op een duurder abonnement;
// de koppeling met Claude zit wel in het gratis abonnement. Daarom tikt Nick hier op Inplannen en
// zet Claude de post op vaste momenten van de dag in Metricool, dat hem op tijd plaatst.
// Tijden zijn Nederlandse kloktijd, "JJJJ-MM-DDTUU:MM", en laten zich als tekst vergelijken.

export type Plan = {
  om: string
  linkedin: boolean
  /** wacht: Claude moet hem nog in Metricool zetten. klaar: hij staat erin. */
  stand: "wacht" | "klaar" | "fout"
  melding?: string
  link?: string
}

/** Wanneer Claude kijkt of er iets in te plannen is. Gelijk houden met de geplande taak. */
export const RONDES = ["07:20", "11:20", "16:20", "20:20"]
/** Zo lang na een ronde mag de vroegste post online: Metricool moet het beeld nog ophalen. */
const SPELING = 25

export const nuNL = (d = new Date()) => d.toLocaleString("sv-SE", { timeZone: "Europe/Amsterdam" }).slice(0, 16).replace(" ", "T")
const plusMinuten = (t: string, n: number) => new Date(Date.parse(`${t}:00Z`) + n * 60000).toISOString().slice(0, 16)

export function volgendeRonde(nu: string) {
  const dag = nu.slice(0, 10)
  const later = RONDES.find((r) => `${dag}T${r}` > nu)
  return later ? `${dag}T${later}` : `${plusMinuten(`${dag}T12:00`, 1440).slice(0, 10)}T${RONDES[0]}`
}
/** De vroegste tijd waarop een post die je nu inplant online kan. */
export const vroegst = (nu: string) => plusMinuten(volgendeRonde(nu), SPELING)

/** Staat hij in de wacht terwijl zijn tijd al voorbij is, dan is hij niet meer op tijd in Metricool gekomen. */
export const gemist = (p: Plan | undefined, nu: string) => p?.stand === "wacht" && p.om <= nu

const DAGEN = ["Zo", "Ma", "Di", "Wo", "Do", "Vr", "Za"]
/** Een goed moment om voor te stellen: op de gekozen dag, en anders de eerstvolgende vaste posttijd die nog haalbaar is. */
export function voorstel(datum: string, nu: string, tijden: { dag: string; tijd: string }[]) {
  const vast = (d: string) => tijden.find((t) => t.dag === DAGEN[new Date(d).getUTCDay()])?.tijd
  const eerst = vroegst(nu)
  if (datum && `${datum}T${vast(datum) ?? "19:30"}` >= eerst) return `${datum}T${vast(datum) ?? "19:30"}`
  const komend = Array.from({ length: 9 }, (_, i) => plusMinuten(`${nu.slice(0, 10)}T12:00`, i * 1440).slice(0, 10))
  return komend.map((d) => `${d}T${vast(d)}`).find((t) => !t.endsWith("undefined") && t >= eerst) ?? eerst
}

/** Een open vraag van Claude aan Nick in de tekst: [vul in: hoeveel jaar]. */
export const VRAAG = /\[vul in:?\s*([^\]]*)\]/gi
export const heeftVraag = (t: string) => t.search(VRAAG) >= 0
/** De tekst zonder de zinnen waar nog een open vraag in staat (Nick, 30 dec 2026: inplannen moet ook dan lukken). */
export function zonderVragen(t: string): string {
  if (!heeftVraag(t)) return t
  return t
    .replace(VRAAG, "\uE000")
    .split("\n")
    .map((r) => (r.includes("\uE000") ? r.split(/(?<=[.!?])\s+/).filter((z) => !z.includes("\uE000")).join(" ") : r))
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
}
