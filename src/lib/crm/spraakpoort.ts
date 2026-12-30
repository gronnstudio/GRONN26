import "server-only"

// Spraak loopt via de AI Gateway van Vercel, met de modellen van ElevenLabs (ADR 0020). Er is geen
// sleutel nodig: Vercel geeft elke aanvraag een eigen, kort geldig bewijs mee. Lokaal staat het uit.
export const spraakAan = () => Boolean(process.env.VERCEL)

/** Eén aanroep. Geeft niets terug als het niet lukte, met de reden in het logboek. */
export async function vraagSpraak<T>(soort: "speech" | "transcription", model: string, bewijs: string | null, inhoud: object): Promise<T | undefined> {
  const r = await fetch(`https://ai-gateway.vercel.sh/v4/ai/${soort}-model`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${bewijs ?? ""}`,
      "ai-gateway-protocol-version": "0.0.1",
      [`ai-${soort}-model-specification-version`]: "4",
      "ai-model-id": model,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(inhoud),
    signal: AbortSignal.timeout(25_000),
  }).catch(() => null)
  if (r?.ok) return (await r.json()) as T
  console.error(`Greun: ${soort} mislukt`, r?.status, (await r?.text().catch(() => ""))?.slice(0, 200))
}
