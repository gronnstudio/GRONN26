// Single source of truth for legal/business identity (name, place, KVK,
// contact). Referenced by the footer, menu, contact page and legal pages.
//
// GEEN straat, huisnummer of postcode in deze repo (eigenaar, 11 nov 2026:
// "haal openlijke adresgegevens van de website, ivm stalking"). De repo is
// openbaar en dit bestand gaat naar elke browser. Alleen documenten die het
// wettelijk nodig hebben (factuur, offerte, werkbon) tonen het postadres, uit
// de omgevingsvariabele FACTUUR_ADRES via src/lib/postadres.ts.
export const BUSINESS = {
  name: "GRØNN Studio",
  /** De eigenaar, voor het visitekaartje en de vCard (eigenaar, 25 sep 2026). */
  owner: { given: "Nick", family: "Peters" },
  tagline: "Designing Living Ecosystems",
  address: {
    city: "Stein",
    /** Wat de site toont waar vroeger het adres stond. */
    area: "Stein en omgeving",
    province: "Limburg",
    country: "Nederland",
  },
  phone: "06 181 180 14",
  phoneHref: "tel:+31618118014",
  email: "hello@gronn.studio",
  emailHref: "mailto:hello@gronn.studio",
  // NOTE: the IBAN deliberately does NOT live here. It is in
  // src/lib/business-private.ts, server-side only — this module is
  // imported by client components on every page. See that file.
  kvk: "42072154",
  btw: "NL005473265B04",
  /** Zzp'er: bij de KVK ingeschreven als eenmanszaak (eigenaar, 24 sep 2026). */
  legalForm: "eenmanszaak",
  instagram: "https://instagram.com/gronn.studio",
  whatsapp: "https://wa.me/31618118014",
  /** Gelijk aan WhatsApp Business en het Google Bedrijfsprofiel (eigenaar, 7 dec 2026). */
  openingstijden: {
    nl: "Di t/m vr op afspraak · za t/m ma gesloten",
    en: "Tue to Fri by appointment · Sat to Mon closed",
  },
  linkedin: "https://www.linkedin.com/in/nick-peters-58678a431",
} as const
