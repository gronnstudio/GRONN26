# 0020 Spraak van Greun via de AI Gateway van Vercel

Datum: 30 dec 2026. Status: gekozen.

**Vraag.** Nick wil een natuurlijke Nederlandse stem en een betere spraakfunctie. De stem van ElevenLabs
was gebouwd, maar stond nooit aan omdat er een eigen sleutel voor nodig was. Greun viel terug op de
stem en de herkenning van de browser.

**Keuze.** Dezelfde modellen van ElevenLabs, via de AI Gateway van Vercel: `eleven-v4-turbo` om te praten,
`scribe-v3` om te verstaan. Vercel geeft elke aanvraag zelf een bewijs mee, dus geen sleutel en geen
nieuw pakket: twee gewone aanroepen in `src/lib/crm/spraakpoort.ts`.

**Kosten.** Het gratis tegoed is 5 dollar per maand ([Vercel](https://vercel.com/docs/ai-gateway/pricing)).
Een gesproken antwoord kost ongeveer een halve cent. Is het tegoed op, dan stopt het vanzelf en leest het
apparaat voor. Er wordt nooit automatisch bijgekocht.

**Gevolg.** Een opname en het gesproken antwoord gaan naar ElevenLabs, met namen van klanten erin. Dat
staat in de privacyverklaring. Telefoon, mail en adres gaan niet mee.
