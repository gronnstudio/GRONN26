import { SOORTEN, reken } from "./calculatie"
import { toonDecimaal, toonEuro } from "./geld"
import { STANDAARD, alleVragen, type Vragenlijst } from "./vragenlijst"
import { geld, isOpen, laatsteCalculatie, type Klant } from "./klant"
import { faseTotalen } from "./werkomschrijving"
import type { Stand } from "@/lib/beheer/stand"
import { zonderContact } from "./agenda"
import { geldOverzicht, plusDagen, type Openstaand } from "./overzicht"
import { agendaVan, dagtaken } from "./werkdag"

// Wat Greun (de assistent) uit het CRM te zien krijgt. Zo weinig als nodig:
// geen telefoonnummers, e-mail of adressen, want die heeft hij voor advies
// niet nodig en ze horen niet in een prompt. Alleen voor de ingelogde
// eigenaar; de route controleert dat voordat dit wordt aangeroepen.

const vandaag = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Amsterdam" })

/** Eén regel per lopende klant: fase, volgende stap, opvolgdatum, geld. */
export function crmOverzicht(klanten: Klant[]) {
  const nu = vandaag()
  const regels = klanten
    .filter((k) => isOpen(k.fase))
    .map((k) => {
      const g = geld(k)
      const c = laatsteCalculatie(k)
      return [
        `- ${k.naam}${k.plaats ? ` (${k.plaats})` : ""}: ${k.wat || "geen omschrijving"}. Fase ${k.fase}.`,
        k.volgende && `Volgende: ${k.volgende}.`,
        k.opvolgen && `Opvolgen ${k.opvolgen}${k.opvolgen <= nu ? " (vandaag of te laat)" : ""}.`,
        c && `Calculatie "${c.c.titel}" v${c.v.nr}: ${toonEuro(c.v.totaal)} incl. btw, overhouden ${toonEuro(c.v.winst)}.${c.v.fasen?.length ? ` Fasen: ${faseTotalen(c.v).map((f) => `${f.naam} ${toonEuro(f.totaal)}`).join(", ")}.` : ""}`,
        g.open > 0 && `Nog te ontvangen € ${g.open.toFixed(2)}.`,
      ]
        .filter(Boolean)
        .join(" ")
    })
  return `# Klanten in het CRM (lopend, ${regels.length})\n${regels.join("\n") || "Geen."}`
}

/** Vandaag, de agenda, het geld en de uren, plus de namen van alle klanten. Telefoon, mail en adres blijven eruit. */
export function dagOverzicht(klanten: Klant[], stand: Pick<Stand, "aanvragen" | "planning">, uren: { datum: string; uren: number }[]) {
  const nu = vandaag()
  const g = geldOverzicht(klanten, nu)
  const taken = dagtaken(klanten, stand, nu).map((t) => `- ${t.kop}: ${zonderContact(t.wat)}${t.laat > 0 ? ` (${t.laat} dagen te laat)` : ""}`)
  const agenda = agendaVan(klanten, stand, nu, plusDagen(nu, 60)).map((a) => `- ${a.datum}: ${zonderContact(a.wat)}`)
  const stuk = (s: Openstaand) => `- ${s.klant.naam}: ${s.soort.toLowerCase()} ${s.nummer} van € ${s.bedrag.toFixed(2)}, ${s.datum}${g.teLaat.includes(s) ? ", te laat" : ""}${s.herinnerd ? `, herinnerd op ${s.herinnerd}` : ""}`
  const som = (van: string) => toonDecimaal(Math.round(uren.filter((r) => r.datum >= van && r.datum <= nu).reduce((t, r) => t + r.uren, 0) * 1000), 2)
  const maandag = plusDagen(nu, -((new Date(`${nu}T12:00:00Z`).getUTCDay() + 6) % 7))
  return [
    `# Vandaag te doen\n${taken.join("\n") || "Niets."}`,
    `# Agenda, komende 60 dagen\n${agenda.join("\n") || "Leeg."}`,
    `# Geld\nDeze maand gefactureerd € ${g.dezeMaand.toFixed(2)}.\nNog te ontvangen, samen € ${g.teOntvangenSom.toFixed(2)}:\n${g.teOntvangen.map(stuk).join("\n") || "Niets."}\nOffertes zonder akkoord, samen € ${g.offertesOpenSom.toFixed(2)}:\n${g.offertesOpen.map(stuk).join("\n") || "Geen."}`,
    `# Uren\nDeze week ${som(maandag)} uur, dit jaar ingevuld ${som(`${nu.slice(0, 4)}-01-01`)} uur.`,
    `# Alle klanten\n${klanten.map((k) => `${k.naam} (${k.fase})`).join("; ") || "Geen."}`,
  ].join("\n\n")
}

/** De klant die Nick nu open heeft: opname, calculatie en tijdlijn, samengevat. */
export function klantContext(k: Klant, lijst: Vragenlijst = STANDAARD) {
  const vragen = alleVragen(lijst)
  const delen: string[] = [`# Nu open: ${k.naam}`, `Soort ${k.soort}, fase ${k.fase}${k.bron ? `, binnengekomen via ${k.bron}` : ""}. Wens: ${k.wat || "onbekend"}.`]
  if (k.volgende) delen.push(`Volgende stap: ${k.volgende}`)
  if (k.notities) delen.push(`Notities: ${zonderContact(k.notities.slice(0, 1500))}`)
  for (const t of k.tuinen) {
    const antwoorden = vragen
      .filter((v) => t.antwoorden[v.id])
      .map((v) => `${v.tekst}: ${t.antwoorden[v.id]}${v.eenheid ? ` ${v.eenheid}` : ""}${t.notities[v.id] ? ` (notitie: ${t.notities[v.id].slice(0, 300)})` : ""}${t.aandacht.includes(v.id) ? " [aandachtspunt]" : ""}`)
    const ids = new Set(vragen.map((v) => v.id))
    for (const [id, a] of Object.entries(t.antwoorden)) if (!ids.has(id) && t.vragen[id]) antwoorden.push(`${t.vragen[id]}: ${a}`)
    const zones = t.zones.map((z) => `${z.naam} (${z.soort})${[z.lengte && `${z.lengte} m lang`, z.breedte && `${z.breedte} m breed`, z.oppervlak && `${z.oppervlak} m²`, z.diepte && `diepte ${z.diepte}`].filter(Boolean).map((x) => ` ${x}`).join(",")}${z.notitie ? `: ${z.notitie.slice(0, 200)}` : ""}`)
    // Alleen wat Nick bevestigde; voorstellen van Claude tellen nog niet.
    const gezien = t.bevindingen.filter((b) => b.status === "bevestigd").map((b) => `${b.zone}: ${b.tekst}${b.meting ? ` (nog meten: ${b.meting})` : ""}`)
    delen.push(`## Tuin ${t.naam}\n${antwoorden.join("; ") || "Opname nog leeg."}${t.diensten.length ? `\nGewenst: ${t.diensten.join(", ")}` : ""}${zones.length ? `\nZones: ${zones.join("; ")}` : ""}${gezien.length ? `\nBevestigd op foto's: ${gezien.join("; ")}` : ""}`)
  }
  // Alle calculaties en hun versies, met per versie de fasen, zodat Greun alles kan meerekenen.
  for (const c of k.calculaties) {
    const v = c.versies.at(-1)
    if (!v) continue
    const u = reken(v)
    const regels = u.regels.map((r) => `${r.omschrijving || SOORTEN[r.soort].naam}${r.groep ? ` [${r.groep}]` : ""}: ${toonDecimaal(r.brutoHoeveelheid, 3)} ${r.eenheid}, inkoop ${toonEuro(r.kostprijs)}, verkoop ${toonEuro(r.verkoop)}`)
    const fasen = faseTotalen(v).map((f) => `${f.naam}: ${toonDecimaal(f.uren, 3)} uur, excl. btw ${toonEuro(f.verkoop)}, incl. btw ${toonEuro(f.totaal)}, overhouden ${toonEuro(f.winst)}`)
    const eerder = c.versies.slice(0, -1).map((x) => `v${x.nr} (${x.datum.slice(0, 10)}): ${toonEuro(x.totaal)} incl. btw${x.fasen?.length ? `; ${faseTotalen(x).map((f) => `${f.naam} ${toonEuro(f.totaal)}`).join(", ")}` : ""}`)
    delen.push(
      `## Calculatie "${c.titel}" versie ${v.nr}\nArbeid ${toonDecimaal(v.uren, 3)} uur à ${toonEuro(v.uurtarief)}. ${regels.join("; ")}.\nVerkoop excl. btw ${toonEuro(u.verkoop)}, totaal incl. btw ${toonEuro(u.totaal)}, overhouden ${toonEuro(u.winst)} (${toonEuro(u.perUur)} per uur, marge ${toonDecimaal(u.marge, 2)} %).${fasen.length ? `\nFasen: ${fasen.join("; ")}.` : ""}${eerder.length ? `\nEerdere versies: ${eerder.join("; ")}.` : ""}`,
    )
  }
  const g = geld(k)
  if (k.stukken.length) delen.push(`## Stukken\n${k.stukken.map((s) => `${s.soort} ${s.nummer} € ${s.bedrag.toFixed(2)} (${s.datum})${s.rond ? (s.soort === "Factuur" ? " betaald" : " akkoord") : ""}`).join("; ")}. Open: € ${g.open.toFixed(2)}.`)
  const recent = k.activiteit.slice(0, 10).map((a) => `${a.datum.slice(0, 10)} ${a.soort}: ${zonderContact(a.tekst)}`)
  if (recent.length) delen.push(`## Laatste op de tijdlijn\n${recent.join("\n")}`)
  return delen.join("\n\n")
}
