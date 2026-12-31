import type { Bestelling, Bon, Gidsbestelling, Lid } from "./beheer/stand"
import { BUSINESS } from "./business"
import { BORDERPAKKETTEN } from "./data/borderpakketten"
import { DOOSJE_PRIJS, datumLang } from "./data/cadeaubon"
import { GIDS_DOWNLOADS, gids } from "./data/gidsen"
import { MAANDMAIL_PRIJS } from "./data/maandmail"
import type { Lezersmail, Mailfoto } from "./data/mailing"
import { priceLabel } from "./format"

// De mail die een koper krijgt zodra Mollie de betaling meldt (Nick, 28 dec 2026:
// "maak het werkend met die mail na betalen"). De voorwaarden beloven deze mail,
// met de voorwaarden en het modelformulier voor herroeping erbij (artikel
// "Bestellen via de website"). Alleen tekst en opmaak; versturen doet mail.ts.

const SITE = "https://gronn.studio"
const vandaag = () => new Date().toISOString().slice(0, 10)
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

/** Na betalen van een of meer digitale gidsen: de knop gaat naar de downloadpagina. */
export function gidsMail(b: Gidsbestelling): Mail {
  const titels = b.gidsen.map((s) => gids(s)?.titel).filter((x): x is string => Boolean(x))
  return bouw({
    aan: b.email,
    onderwerp: b.bundel ? "Je acht gidsen staan klaar" : `Je gids ${titels[0] ?? ""} staat klaar`,
    kop: b.bundel ? "Je gidsen staan klaar" : "Je gids staat klaar",
    alineas: [
      `Hoi ${voornaam(b.naam)}, dank je wel! Met de knop download je ${b.bundel ? "alle acht gidsen" : "je gids"} als PDF. Je exemplaar draagt je naam onderaan elke pagina; deel hem dus liever niet. Elke link werkt ${GIDS_DOWNLOADS} keer.`,
    ],
    knop: { href: `${SITE}/tuinen/gidsen/klaar?b=${encodeURIComponent(b.id)}`, tekst: b.bundel ? "Download je gidsen" : "Download je gids" },
    rijen: [...titels.map((t) => ["Gids", t] as [string, string]), ["Betaald, incl. btw", priceLabel(b.bedrag)]],
    slot: ["Je koos ervoor de gids meteen te downloaden; daarmee vervalt het herroepingsrecht voor digitale inhoud.", BIJLAGEN],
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

const lidPagina = (l: Lid) => `${SITE}/maandmail/lid?l=${encodeURIComponent(l.id)}`

/** Na de eerste betaling van de maandmail; noemt meteen de datum van de volgende incasso. */
export const lidMail = (l: Lid): Mail =>
  bouw({
    aan: l.email,
    onderwerp: "Je krijgt de maandmail",
    kop: "Welkom bij de maandmail",
    alineas: [
      `Hoi ${voornaam(l.naam)}, dank je wel! Vanaf nu krijg je elke maand een mail over wat er die maand te doen is in je vijver en tuin.`,
      "Heb je een vraag over je eigen vijver of tuin? Antwoord op een maandmail, dan kijk ik ernaar. De gratis mail krijg je niet meer, want alles daaruit staat ook in de maandmail.",
    ],
    knop: { href: lidPagina(l), tekst: "Je abonnement bekijken" },
    rijen: [
      ["Betaald, incl. btw", priceLabel(MAANDMAIL_PRIJS)],
      ["Volgende incasso", `${datumLang(l.tot!)}, ${priceLabel(MAANDMAIL_PRIJS)}`],
    ],
    slot: [
      "Opzeggen doe je met de knop hierboven, wanneer je wilt. Binnen veertien dagen na aankoop kun je herroepen en krijg je alles terug.",
      BIJLAGEN,
    ],
  })

export const lidGestoptMail = (l: Lid): Mail =>
  bouw({
    aan: l.email,
    onderwerp: "Je maandmail is opgezegd",
    kop: "Je hebt opgezegd",
    alineas: [
      `Hoi ${voornaam(l.naam)}, je abonnement op de maandmail is gestopt op ${datumLang(vandaag())}. Er wordt niets meer afgeschreven.`,
      l.terug ? `Je krijgt ${priceLabel(l.terug)} terug, binnen veertien dagen, op de rekening waarmee je betaalde.` : `Je krijgt de mails nog tot en met ${datumLang(l.tot!)}, want tot dan heb je betaald.`,
    ],
    slot: ["Bewaar deze mail als bewijs van je opzegging."],
  })

// Een mail aan de lezers (src/lib/data/mailing.ts). `af` is de afmeldlink: Resend vult hem
// in bij een mail aan een hele lijst.
export const AFMELDEN = "{{{RESEND_UNSUBSCRIBE_URL}}}"
/** Bij een losse mail (welkom, proef) vult Resend niets in: dan afmelden met een antwoord. */
export const AFMELDEN_LOS = `mailto:${BUSINESS.email}?subject=Afmelden`

export function lezersMail(m: Lezersmail, aan = "", af = AFMELDEN): Mail {
  const gratis = m.lijst === "Mailinglijst"
  const verkoop: { kop: string; tekst: string[]; foto?: Mailfoto; link: { tekst: string; href: string } }[] = gratis
    ? [
        { kop: "Elke maand zo'n mail", tekst: [`Met de maandmail weet je elke maand wat er te doen is, en mag je mij vragen stellen over je eigen vijver of tuin. ${priceLabel(MAANDMAIL_PRIJS)} per jaar.`], link: { tekst: "Bekijk de maandmail", href: `${SITE}/maandmail` } },
        { kop: "Uit de shop", tekst: ["Borderpakketten, schors en cadeaubonnen."], foto: { naam: "borderpakket", alt: "Lavendel, zonnehoed en gele bloemen in een border" }, link: { tekst: "Naar de shop", href: `${SITE}/shop` } },
      ]
    : []
  const voet = gratis
    ? "Je krijgt deze mail omdat je je hebt aangemeld op gronn.studio."
    : "Je krijgt deze mail omdat je een abonnement hebt op de maandmail. Opzeggen doe je met de knop in je welkomstmail; alleen afmelden stopt de mails, niet de incasso."
  const wie = `${BUSINESS.name} · ${BUSINESS.address.area} · KVK ${BUSINESS.kvk}`
  const p = (t: string, stijl = "") => `<p style="${LETTER}margin:0 0 14px;font-size:16px;line-height:25px;color:#141412;${stijl}">${veilig(t)}</p>`
  const kop = (t: string) => `<h2 style="${LETTER}margin:28px 0 8px;font-size:18px;line-height:25px;font-weight:700;color:#141412;">${veilig(t)}</h2>`
  const klein = "font-size:13px;line-height:20px;margin-bottom:8px;color:#5C5A54;"
  const link = (l: { tekst: string; href: string }) => `<p style="margin:0 0 14px;"><a href="${l.href}" style="${LETTER}font-size:16px;line-height:25px;font-weight:600;color:#141412;text-decoration:underline;">${veilig(l.tekst)}</a></p>`
  const foto = (f: Mailfoto | undefined, stijl = "margin:0 0 14px;") => (f ? `<img src="${SITE}/brand/mail/foto/${f.naam}.jpg" width="560" alt="${veilig(f.alt)}" style="${LETTER}display:block;width:100%;max-width:560px;height:auto;border:0;border-radius:12px;font-size:14px;line-height:20px;color:#5C5A54;${stijl}">` : "")
  const lees = m.lees && { tekst: m.lees.tekst, href: SITE + m.lees.pad }
  const html = `<!doctype html><html lang="nl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${veilig(m.onderwerp)}</title></head>
<body style="margin:0;padding:0;background:#F5F0E6;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#F5F0E6;"><tr><td align="center" style="padding:40px 24px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;"><tr><td>
<img src="${SITE}/brand/mail/woordmerk.png" width="120" height="25" alt="GRØNN" style="display:block;border:0;margin:0 0 40px;">
<h1 style="font-family:Syne,Montserrat,Arial,sans-serif;margin:0 0 20px;font-size:30px;line-height:36px;font-weight:700;color:#141412;">${veilig(m.kop)}<span style="color:#FF5B04;">.</span></h1>
${foto(m.foto, "margin:0 0 24px;")}
${p(m.intro)}
${m.delen.map((d) => kop(d.kop) + foto(d.foto) + d.tekst.map((t) => p(t)).join("")).join("\n")}
${lees ? link(lees) : ""}
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin-top:28px;"><tr><td style="padding-right:14px;"><img src="${SITE}/brand/mail/portret.png" width="56" height="56" alt="" style="display:block;border:0;"></td><td>${p("Groet, Nick", "margin:0;")}</td></tr></table>
${verkoop.map((v) => `<div style="border-top:1px solid #D8D2C4;margin-top:28px;">${kop(v.kop)}${foto(v.foto)}${v.tekst.map((t) => p(t)).join("")}${link(v.link)}</div>`).join("\n")}
<div style="border-top:1px solid #D8D2C4;margin-top:28px;padding-top:20px;">${p(voet, klein)}${p(wie, klein)}<p style="${LETTER}margin:0;${klein}"><a href="${af}" style="color:#5C5A54;text-decoration:underline;">Afmelden</a></p></div>
</td></tr></table></td></tr></table></body></html>`
  const tekst = [
    `${m.kop}.`,
    m.intro,
    ...m.delen.map((d) => [d.kop, ...d.tekst].join("\n")),
    ...(lees ? [`${lees.tekst}: ${lees.href}`] : []),
    "Groet, Nick",
    ...verkoop.map((v) => [v.kop, ...v.tekst, `${v.link.tekst}: ${v.link.href}`].join("\n")),
    [voet, wie, `Afmelden: ${af}`].join("\n"),
  ].join("\n\n")
  return { aan, onderwerp: m.onderwerp, html, tekst }
}
