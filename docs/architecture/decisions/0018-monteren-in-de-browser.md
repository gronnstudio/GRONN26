# ADR 0018 · Monteren in de browser

30 dec 2026 · **Voorgesteld** (Nick: "ik wil alles in hetzelfde studio blad kunnen doen").

**Vraag.** Een reel of carrousel maken op het blad van de post, ook op de iPhone.

**Besluit.** De browser monteert zelf, met `mediabunny` (al aanwezig, ADR 0017) en `<canvas>`: knippen,
tekst in beeld en het geluid van de opname, naar een mp4 van 1080 × 1920. Claude krijgt hooguit twintig
kleine stilstaande beelden en de momenten waarop er iets te horen is, en geeft een lijst knippen terug.
Nick stelt bij en maakt de video. Geen nieuwe afhankelijkheid, geen videoserver.

**Wat het kost.** Claude hoort niet wat er gezegd wordt. De woorden in beeld komen uit het script en
worden verdeeld over de hoorbare stukken, dus ze lopen ongeveer gelijk. Precies gelijk vraagt een
spraakdienst (ElevenLabs Scribe zit al in de assistent, maar er staat geen sleutel in Vercel).
Een browser zonder WebCodecs kan geen video maken en zegt dat. Muziek kiest Nick in Instagram.

**Aangevuld, 30 dec 2026.** Tekst staat op de foto, en Nicks gezicht staat op elk beeld op 30% van de
hoogte (`uitsnede` in `src/lib/beheer/montage.ts`). Waar het gezicht zit vraagt de browser aan Claude,
met één klein beeld per foto of stuk. Een gezichtsmodel in de browser is niet gekozen: het vraagt een
download van 14 MB en meldt gebruik aan Google. Lukt het zoeken niet, dan wordt het beeld toch gemaakt,
met een zin erbij.
