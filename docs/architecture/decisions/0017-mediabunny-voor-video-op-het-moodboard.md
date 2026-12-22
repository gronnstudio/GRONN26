# ADR 0017 · mediabunny voor video op het moodboard

22 dec 2026 · **Aangenomen** (Nick: "Maak video op moodboard ook mogelijk, denk na over allerhande
veelvoorkomende formaten").

**Vraag.** Een iPhone filmt in mov met HEVC, Android en WhatsApp in mp4, een schermopname is vaak
webm. Geen enkele browser speelt dat allemaal af, en een video past niet in één verzoek aan Vercel.

**Besluit.** `mediabunny` 1.66.8 (MPL-2.0, geen eigen afhankelijkheden), vaste versie. De browser van
de klant maakt met WebCodecs een mp4 (H.264, hooguit 1280px, 2,5 Mbps, drie minuten) en een
stilstaand beeld. Leest mp4, mov, m4v, 3gp, webm, mkv en ts. Alleen de omgezette video gaat naar de
server, zonder plaatsbepaling, in delen van 4 MB via dezelfde route als de foto's.

**Grootte.** Alleen opgehaald als iemand op `/moodboard` een video kiest.

**Afgewogen.** ffmpeg.wasm: leest ook avi en wmv, maar is ruim 30 MB en veel trager. Omzetten op de
server: het origineel gaat dan naar ons toe en er is een betaalde dienst nodig. Niet omzetten: een
iPhone-video speelt dan op veel computers niet af.

**Gevolg.** Avi en wmv werken niet, en een browser zonder HEVC kan geen HEVC omzetten. De klant krijgt
dan een melding met het advies hem via WhatsApp te sturen. Weghalen = `video.ts` en de soort `video`
verwijderen en `npm uninstall mediabunny`.
