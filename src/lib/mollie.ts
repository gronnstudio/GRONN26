// Betalen voor borderpakketten (eigenaar, 21 okt 2026: "iDEAL/Wero of creditcard
// Visa Master"). Mollie's eigen betaalpagina: de bezoeker kiest daar zelf iDEAL,
// Wero of een kaart, naar wat aanstaat in het Mollie-dashboard. Geen SDK, twee
// fetch-aanroepen. Zonder MOLLIE_API_KEY is er geen online bestellen en blijft
// de knop naar Kennismaken staan.

const API = "https://api.mollie.com/v2/payments"

export const mollieAan = () => Boolean(process.env.MOLLIE_API_KEY)

export type MollieStatus = "open" | "pending" | "authorized" | "paid" | "canceled" | "expired" | "failed"
export type MollieBetaling = { id: string; status: MollieStatus; metadata?: { bestelling?: string }; customerId?: string; subscriptionId?: string; amountRefunded?: { value: string }; amountChargedBack?: { value: string }; _links: { checkout?: { href: string } } }

const kop = () => ({ Authorization: `Bearer ${process.env.MOLLIE_API_KEY}`, "Content-Type": "application/json" })

export async function maakBetaling(b: { bedrag: number; omschrijving: string; terug: string; webhook?: string; bestelling: string; /** Eerste betaling van een abonnement: met deze klant mag Mollie daarna incasseren. */ klant?: string }) {
  const r = await fetch(API, {
    method: "POST",
    headers: kop(),
    body: JSON.stringify({
      amount: { currency: "EUR", value: b.bedrag.toFixed(2) },
      description: b.omschrijving,
      redirectUrl: b.terug,
      webhookUrl: b.webhook,
      locale: "nl_NL",
      metadata: { bestelling: b.bestelling },
      ...(b.klant && { customerId: b.klant, sequenceType: "first" }),
    }),
  })
  if (!r.ok) throw new Error(`Mollie ${r.status}: ${await r.text()}`)
  return (await r.json()) as MollieBetaling
}

export async function haalBetaling(id: string) {
  const r = await fetch(`${API}/${encodeURIComponent(id)}`, { headers: kop(), cache: "no-store" })
  if (!r.ok) return null
  return (await r.json()) as MollieBetaling
}

// Voor Dashboard › Geld: de laatste betalingen uit Mollie, om aan een klant of
// factuur te koppelen (Nick, 31 okt 2026). Alleen lezen; koppelen gebeurt in het CRM.
export type MollieRegel = { id: string; status: MollieStatus; bedrag: number; omschrijving: string; datum: string; betaald?: string; naam?: string }

export async function lijstBetalingen(aantal = 50): Promise<MollieRegel[] | null> {
  if (!mollieAan()) return null
  const r = await fetch(`${API}?limit=${aantal}`, { headers: kop(), cache: "no-store" })
  if (!r.ok) return null
  const j = (await r.json()) as { _embedded?: { payments?: { id: string; status: MollieStatus; amount: { value: string }; description: string; createdAt: string; paidAt?: string; details?: { consumerName?: string; cardHolder?: string } }[] } }
  return (j._embedded?.payments ?? []).map((b) => ({
    id: b.id,
    status: b.status,
    bedrag: Number(b.amount.value),
    omschrijving: b.description,
    datum: b.createdAt,
    betaald: b.paidAt,
    naam: b.details?.consumerName ?? b.details?.cardHolder,
  }))
}

export async function haalRegel(id: string) {
  const r = await fetch(`${API}/${encodeURIComponent(id)}`, { headers: kop(), cache: "no-store" })
  if (!r.ok) return null
  const b = (await r.json()) as { id: string; status: MollieStatus; amount: { value: string }; description: string; createdAt: string; paidAt?: string }
  return { id: b.id, status: b.status, bedrag: Number(b.amount.value), omschrijving: b.description, datum: b.createdAt, betaald: b.paidAt }
}

// Een betaallink voor een factuur (5 nov 2026). Anders dan een betaling
// verloopt een link niet na een kwartier: de klant kan hem dagen later openen.
// Wat er via de link binnenkomt staat in de lijst op Geld, om te koppelen.
export async function maakBetaallink(b: { bedrag: number; omschrijving: string; terug: string }) {
  const r = await fetch("https://api.mollie.com/v2/payment-links", {
    method: "POST",
    headers: kop(),
    body: JSON.stringify({ amount: { currency: "EUR", value: b.bedrag.toFixed(2) }, description: b.omschrijving.slice(0, 255), redirectUrl: b.terug }),
  })
  if (!r.ok) throw new Error(`Mollie ${r.status}: ${await r.text()}`)
  const j = (await r.json()) as { _links?: { paymentLink?: { href?: string } } }
  return j._links?.paymentLink?.href ?? null
}

// Abonnementen (de maandmail, 28 dec 2026): een klant, een eerste betaling via iDEAL en
// daarna elk jaar een SEPA-incasso die Mollie zelf uitvoert.
async function vraag<T>(pad: string, method = "GET", body?: unknown, sleutel?: string): Promise<T> {
  const r = await fetch(`https://api.mollie.com/v2${pad}`, {
    method,
    headers: { ...kop(), ...(sleutel && { "Idempotency-Key": sleutel }) },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  })
  if (!r.ok) throw new Error(`Mollie ${method} ${r.status}`)
  return (await r.json()) as T
}

/** Staat SEPA-incasso aan in het Mollie-profiel? Zo niet, dan verkopen we geen abonnement. */
export async function incassoAan() {
  if (!mollieAan()) return false
  try {
    const j = await vraag<{ _embedded: { methods: { id: string }[] } }>("/methods?sequenceType=recurring")
    return j._embedded.methods.some((m) => m.id === "directdebit")
  } catch {
    return false
  }
}

export const maakKlant = (naam: string, email: string) => vraag<{ id: string }>("/customers", "POST", { name: naam, email })

export const maakAbonnement = (a: { klant: string; bedrag: number; start: string; omschrijving: string; webhook: string; sleutel: string }) =>
  vraag<{ id: string }>(
    `/customers/${a.klant}/subscriptions`,
    "POST",
    { amount: { currency: "EUR", value: a.bedrag.toFixed(2) }, interval: "12 months", startDate: a.start, description: a.omschrijving, webhookUrl: a.webhook },
    a.sleutel,
  )

export const stopAbonnement = (klant: string, abonnement: string) => vraag(`/customers/${klant}/subscriptions/${abonnement}`, "DELETE")
