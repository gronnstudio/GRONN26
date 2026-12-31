"use server"

import { cookies } from "next/headers"
import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { KOEKJE, isEigenaar } from "@/lib/eigenaar"
import { leesStand, nieuweId, schrijfStand, type Aanvraag, type Stand } from "@/lib/beheer/stand"
import { AFMELDEN_LOS, lezersMail } from "@/lib/bevestiging"
import { zetLinks } from "@/lib/crm/telefoon-agenda"
import { BUSINESS } from "@/lib/business"
import { MAILS, WELKOM } from "@/lib/data/mailing"
import { ruimLijstOp } from "@/lib/maandmail"
import { AFZENDER, stuurMail } from "@/lib/mail"
import { maakConcept } from "@/lib/mailinglijst"
import { gebeurtenis, normaliseer, wijzigKlanten, zoekDubbel } from "@/lib/beheer/klanten"

// Alleen de eigenaar mag schrijven; de proxy houdt /dashboard al dicht, dit is de tweede deur.
async function wijzig(f: (s: Stand) => void) {
  if (!(await isEigenaar((await cookies()).get(KOEKJE)?.value))) throw new Error("Niet ingelogd")
  const s = await leesStand()
  f(s)
  await schrijfStand(s)
  revalidatePath("/dashboard", "layout")
}

// Mailing: een proef naar Nick zelf, of een concept in Resend. Versturen aan de lijst doet Nick daar.
async function lezersmail(id: string) {
  if (!(await isEigenaar((await cookies()).get(KOEKJE)?.value))) throw new Error("Niet ingelogd")
  const m = MAILS.find((x) => x.id === id)
  if (!m) throw new Error("Onbekende mail")
  return m
}

export async function mailProef(id: string) {
  const m = lezersMail(await lezersmail(id), BUSINESS.email, AFMELDEN_LOS)
  await stuurMail({ ...m, onderwerp: `Proef: ${m.onderwerp}` }, `proef-${id}-${Date.now()}`)
}

export async function mailKlaarzetten(id: string) {
  const m = await lezersmail(id)
  if (m.id === WELKOM.id) throw new Error("Deze gaat vanzelf")
  if (m.lijst === "Maandmail") await ruimLijstOp()
  await maakConcept(m.lijst, lezersMail(m), AFZENDER, BUSINESS.email)
}

const tekst = (d: FormData, k: string, n = 300) => String(d.get(k) ?? "").trim().slice(0, n)

export async function zetGepost(map: string, aan: boolean) {
  await wijzig((s) => {
    if (aan) s.gepost[map] = new Date().toISOString().slice(0, 10)
    else delete s.gepost[map]
  })
}

export async function nieuweAanvraag(d: FormData) {
  const naam = tekst(d, "naam", 80)
  if (!naam) return
  await wijzig((s) =>
    s.aanvragen.unshift({
      id: nieuweId(),
      datum: new Date().toISOString(),
      naam,
      contact: tekst(d, "contact", 160),
      wat: tekst(d, "wat", 1200),
      bron: (tekst(d, "bron", 20) || "WhatsApp") as Aanvraag["bron"],
    }),
  )
}

export async function aanvraagKlaar(id: string, klaar: boolean) {
  await wijzig((s) => {
    const a = s.aanvragen.find((x) => x.id === id)
    if (a) a.klaar = klaar
  })
}

export const nieuwPlan = async (d: FormData) => zetPlan("", d)

/** Een afspraak erbij, of met een id een bestaande wijzigen. */
export async function zetPlan(id: string, d: FormData): Promise<string | void> {
  const tijd = (n: string) => (/^([01]\d|2[0-3]):[0-5]\d$/.test(tekst(d, n, 5)) ? tekst(d, n, 5) : "")
  const [datum, wat, van, tot] = [tekst(d, "datum", 10), tekst(d, "wat", 160), tijd("van"), tijd("tot")]
  if (!/^\d{4}-\d{2}-\d{2}$/.test(datum) || !wat) return "Vul in wat het is en op welke dag."
  if (tot && !van) return "Vul ook in hoe laat het begint."
  if (tot && tot <= van) return "De eindtijd moet na de begintijd liggen."
  const plan = { id: id || nieuweId(), datum, wat, ...(van && { van }), ...(tot && { tot }) }
  await wijzig((s) => {
    s.planning = [...s.planning.filter((p) => p.id !== id), plan]
  })
}

export async function telefoonLinks(d: FormData): Promise<string | void> {
  if (!(await isEigenaar((await cookies()).get(KOEKJE)?.value))) throw new Error("Niet ingelogd")
  const mis = await zetLinks(tekst(d, "links", 3000))
  if (mis) return mis
  revalidatePath("/dashboard", "layout")
}

export async function planWeg(id: string) {
  await wijzig((s) => {
    s.planning = s.planning.filter((p) => p.id !== id)
  })
}

export async function bonIngewisseld(id: string, ingewisseld: boolean) {
  await wijzig((s) => {
    const b = s.bonnen.find((x) => x.id === id)
    if (b) b.ingewisseld = ingewisseld
  })
}

/** Een koper die de downloadgrens haalde, krijgt weer volle links (src/app/api/gids). */
export async function gidsLinksOpnieuw(id: string) {
  await wijzig((s) => {
    const g = s.gidsen.find((x) => x.id === id)
    if (g) g.downloads = {}
  })
}

export async function lidTerugbetaald(id: string) {
  await wijzig((s) => {
    const l = s.leden.find((x) => x.id === id)
    if (l) l.terugbetaald = true
  })
}

export async function bonVerstuurd(id: string, verstuurd: boolean) {
  await wijzig((s) => {
    const b = s.bonnen.find((x) => x.id === id)
    if (b) b.verstuurd = verstuurd
  })
}

export async function bestellingKlaar(id: string, klaar: boolean) {
  await wijzig((s) => {
    const b = s.bestellingen.find((x) => x.id === id)
    if (b) b.klaar = klaar
  })
}

/**
 * Een aanvraag wordt een klant (lead in fase Aanvraag), met de vraag op de
 * tijdlijn. Bestaat de persoon al (zelfde mail, nummer of naam), dan komt de
 * aanvraag bij die klant en komt er geen tweede kaart. De aanvraag zelf gaat
 * na 30 dagen weg (privacyverklaring); de klantkaart is daarna de administratie.
 */
export async function aanvraagNaarKlant(id: string) {
  if (!(await isEigenaar((await cookies()).get(KOEKJE)?.value))) throw new Error("Niet ingelogd")
  const s = await leesStand()
  const a = s.aanvragen.find((x) => x.id === id)
  if (!a) return
  const isMail = a.contact.includes("@")
  let doel = ""
  await wijzigKlanten((lijst) => {
    const bestaand = zoekDubbel(lijst, { naam: a.naam, contact: a.contact })[0]
    const notitie = gebeurtenis("Klant", `Aanvraag via ${a.bron.toLowerCase()} (${a.datum.slice(0, 10)}): ${a.wat || "geen bericht"}`, a.bron === "Formulier" ? "Formulier" : "Nick")
    if (bestaand) {
      doel = bestaand.id
      return lijst.map((k) => (k.id === bestaand.id ? { ...k, activiteit: [notitie, ...k.activiteit] } : k))
    }
    doel = crypto.randomUUID()
    const morgen = new Date(Date.now() + 86_400_000).toLocaleDateString("sv-SE", { timeZone: "Europe/Amsterdam" })
    const klant = normaliseer({
      id: doel,
      naam: a.naam,
      email: isMail ? a.contact : "",
      telefoon: isMail ? "" : a.contact,
      wat: a.wat.split("\n")[0].slice(0, 200),
      bron: a.bron,
      fase: "Aanvraag",
      opvolgen: morgen,
      volgende: "Terugbellen en een opname plannen.",
      aangemaakt: new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Amsterdam" }),
      activiteit: [notitie],
    })
    return [klant, ...lijst]
  })
  await wijzig((st) => {
    const x = st.aanvragen.find((y) => y.id === id)
    if (x) x.klaar = true
  })
  redirect(`/dashboard/klanten/${doel}`)
}
