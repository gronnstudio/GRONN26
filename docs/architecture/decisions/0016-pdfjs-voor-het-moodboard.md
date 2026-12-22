# ADR 0016 · pdf.js voor het moodboard

22 dec 2026 · **Aangenomen** (Nick: "pdf ook ondersteunen").

**Vraag.** Klanten hebben vaak al een ontwerp of plattegrond als pdf. Een browser kan een pdf wel
tonen, maar niet als afbeelding op een canvas zetten.

**Besluit.** `pdfjs-dist` 6.5.438 (Mozilla, Apache-2.0, actief onderhouden), vaste versie. Elke pagina
wordt in de browser een JPG en is daarna een gewone foto op het bord, met hooguit tien pagina's per
pdf. De pdf zelf gaat niet naar de server. We gebruiken de legacy-build, voor oudere telefoons.

**Grootte.** Ongeveer 0,5 MB plus een worker van 1,3 MB (ongecomprimeerd), alleen opgehaald als
iemand op `/moodboard` een pdf kiest. Andere pagina's merken er niets van.

**Afgewogen.** Op de server omzetten: dan gaat de pdf van de klant wel naar ons toe, en is er ook
een pakket nodig. Vragen om een schermafbeelding: kon al, maar is een drempel.

**Gevolg.** `public/pdfjs/` bevat drie wasm-bestanden uit hetzelfde pakket, nodig voor gescande
pdf's. Bij een nieuwe versie die opnieuw kopiëren uit `node_modules/pdfjs-dist/wasm/`;
`tests/moodboard.spec.ts` bewaakt dat ze gelijk zijn. Weghalen = `pdf.ts` en `public/pdfjs/`
verwijderen en `npm uninstall pdfjs-dist`.
