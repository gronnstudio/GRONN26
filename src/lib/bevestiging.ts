import type { Bestelling, Bon } from "./beheer/stand"
import { BUSINESS } from "./business"
import { BORDERPAKKETTEN } from "./data/borderpakketten"
import { DOOSJE_PRIJS, datumLang } from "./data/cadeaubon"
import { priceLabel } from "./format"

// De mail die een koper krijgt zodra Mollie de betaling meldt (Nick, 28 dec 2026:
// "maak het werkend met die mail na betalen"). De voorwaarden beloven deze mail,
// met de voorwaarden en het modelformulier voor herroeping erbij (artikel
// "Bestellen via de website"). Alleen tekst en opmaak; versturen doet mail.ts.

const SITE = "https://gronn.studio"
const LETTER = "font-family:Montserrat,Arial,Helvetica,sans-serif;"

export type Mail = { aan: string; onderwerp: string; html: string; tekst: string }

/** Wat een koper typt, komt in HTML terecht: nooit als opmaak. */
const veilig = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
/** Geen regeleinden in onderwerp of aanhef. */
const regel = (s: string) => s.replace(/\s+/g, " ").trim()
const voornaam = (naam: string) => regel(naam).split(" ")[0]

type Inhoud = { aan: string; onderwerp: string; kop: string; alineas: string[]; knop?: { href: string; tekst: string }; rijen?: [string, string][]; slot: string[] }

function bouw(m: Inhoud): Mail {
  const { slot, rijen = [] } = m
  const wie = `${BUSINESS.name} · ${BUSINESS.address.area} · KVK ${BUSINESS.kvk} · btw ${BUSINESS.btw}`
  const p = (t: string, stijl = "") => `<p style="${LETTER}margin:0 0 16px;font-size:16px;line-height:25px;color:#141412;${stijl}">${veilig(t)}</p>`
  const html = `<!doctype html><html lang="nl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${veilig(m.onderwerp)}</title></head>
<body style="margin:0;padding:0;background:#F5F0E6;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#F5F0E6;"><tr><td align="center" style="padding:40px 24px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;"><tr><td>
<img src="${SITE}/brand/mail/woordmerk.png" width="120" height="25" alt="GRØNN" style="display:block;border:0;margin:0 0 40px;">
<h1 style="font-family:Syne,Montserrat,Arial,sans-serif;margin:0 0 20px;font-size:30px;line-height:36px;font-weight:700;color:#141412;">${veilig(m.kop)}<span style="color:#FF5B04;">.</span></h1>
${m.alineas.map((a) => p(a)).join("\n")}
${m.knop ? `<p style="margin:28px 0 36px;"><a href="${veilig(m.knop.href)}" style="${LETTER}display:inline-block;padding:15px 28px;border-radius:999px;background:#FF5B04;color:#141412;font-size:16px;line-height:20px;font-weight:600;text-decoration:none;">${veilig(m.knop.tekst)}</a></p>` : ""}
${rijen.length ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 32px;border-collapse:collapse;">
${rijen.map(([k, w]) => `<tr><td style="${LETTER}padding:12px 16px 12px 0;border-top:1px solid #D8D2C4;font-size:15px;line-height:22px;color:#5C5A54;vertical-align:top;">${veilig(k)}</td><td align="right" style="${LETTER}padding:12px 0;border-top:1px solid #D8D2C4;font-size:15px;line-height:22px;color:#141412;font-weight:600;vertical-align:top;">${veilig(w)}</td></tr>`).join("\n")}
</table>` : ""}
${p("Vragen? Antwoord gewoon op deze mail, dan lees ik hem zelf.")}
${p("Groet, Nick", "margin-bottom:36px;")}
${slot.map((s) => p(s, "font-size:13px;line-height:20px;margin-bottom:8px;color:#5C5A54;")).join("\n")}
${p(wie, "font-size:13px;line-height:20px;margin:0;color:#5C5A54;")}
</td></tr></table></td></tr></table></body></html>`
  const tekst = [
    `${m.kop}.`,
    ...m.alineas,
    ...(m.knop ? [`${m.knop.tekst}: ${m.knop.href}`] : []),
    ...(rijen.length ? [rijen.map(([k, w]) => `${k}: ${w}`).join("\n")] : []),
    "Vragen? Antwoord gewoon op deze mail, dan lees ik hem zelf.",
    "Groet, Nick",
    slot.join("\n"),
    wie,
  ].join("\n\n")
  return { aan: m.aan, onderwerp: regel(m.onderwerp), html, tekst }
}

const BIJLAGEN = "De voorwaarden en het herroepingsformulier zitten als pdf bij deze mail."

export function bonMail(b: Bon): Mail {
  const voor = regel(b.voor)
  return bouw({
    aan: b.email,
    onderwerp: `Je cadeaubon voor ${voor} staat klaar`,
    kop: "Je bon is klaar",
    alineas: [
      `Hoi ${voornaam(b.naam)}, dank je wel! Je cadeaubon voor ${voor} staat klaar. Open hem met de knop, print hem of stuur de link door. Bewaar deze mail: wie de link heeft, heeft de bon.`,
      ...(b.adres ? ["De kaart in het doosje gaat binnen drie werkdagen op de post."] : []),
    ],
    knop: { href: `${SITE}/tuinen/cadeaubon/bon?b=${encodeURIComponent(b.id)}`, tekst: "Open je cadeaubon" },
    rijen: [
      ["Bonnummer", b.nummer],
      ["Tegoed", priceLabel(b.bedrag)],
      ...(b.adres ? ([["Doosje per post", priceLabel(DOOSJE_PRIJS)], ["Bezorgadres", b.adres]] as [string, string][]) : []),
      ["Betaald", priceLabel(b.bedrag + (b.adres ? DOOSJE_PRIJS : 0))],
      ["Geldig tot en met", datumLang(b.geldigTot)],
    ],
    slot: ["Je kunt de bon binnen veertien dagen na aankoop teruggeven, zolang hij niet is ingewisseld.", BIJLAGEN],
  })
}

export function bestelMail(b: Bestelling): Mail {
  const pakket = BORDERPAKKETTEN.find((p) => p.slug === b.pakket)?.naam.nl ?? "Borderpakket"
  const geplant = b.soort === "aangeplant"
  return bouw({
    aan: b.email,
    onderwerp: "Je bestelling is binnen",
    kop: "Je bestelling is binnen",
    alineas: [`Hoi ${voornaam(b.naam)}, dank je wel! Je betaling is binnen. Ik neem binnen twee werkdagen contact met je op over de ${geplant ? "plantdag" : "levering"}.`],
    rijen: [
      ["Pakket", pakket],
      ["Maat", `${b.maat} m²`],
      ["Manier", geplant ? "Aangeplant door GRØNN" : "Opgestuurd"],
      [geplant ? "Adres" : "Bezorgadres", b.adres],
      ["Betaald, incl. btw", priceLabel(b.bedrag)],
    ],
    slot: [
      geplant
        ? "Je hebt veertien dagen bedenktijd. Hoe dat werkt, staat in de voorwaarden."
        : "Je hebt veertien dagen bedenktijd vanaf de dag nadat je het pakket hebt ontvangen. Hoe dat werkt, staat in de voorwaarden.",
      BIJLAGEN,
    ],
  })
}

/** Aanmelden voor de mailinglijst: pas na een klik in deze mail staat iemand erop. */
export const lijstMail = (aan: string, sleutel: string): Mail =>
  bouw({
    aan,
    onderwerp: "Bevestig je aanmelding",
    kop: "Nog één klik",
    alineas: ["Je hebt dit adres opgegeven om af en toe een bericht uit de tuin te krijgen. Klik op de knop om dat te bevestigen."],
    knop: { href: `${SITE}/api/mailinglijst?s=${encodeURIComponent(sleutel)}`, tekst: "Ja, meld me aan" },
    slot: ["De link werkt zeven dagen. Heb je je niet aangemeld? Dan hoef je niets te doen en hoor je verder niets."],
  })
