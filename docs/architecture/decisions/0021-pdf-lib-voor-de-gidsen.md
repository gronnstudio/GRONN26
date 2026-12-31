# ADR 0021 · pdf-lib voor de digitale gidsen

31 dec 2026 · **Besloten**

Nick verkoopt acht PDF-gidsen in de shop en vroeg om een beveiliging tegen
doorsturen. Echte kopieerbeveiliging (DRM) bestaat niet voor een gewone PDF: een
wachtwoord gaat mee met het bestand en elke lezer kan een schermafdruk maken.
Wat wel werkt, en wat Gumroad en de meeste uitgevers doen: elke koper krijgt een
eigen exemplaar met zijn naam, e-mail en bestelnummer onderaan elke pagina, en de
downloadlink werkt een beperkt aantal keer.

Daarvoor moet de server een bestaande PDF aanpassen. jsPDF (al in gebruik) maakt
alleen nieuwe PDF's en pdfjs-dist leest alleen.

| | |
| --- | --- |
| Pakket | `pdf-lib` 1.17.1, vastgezet |
| Licentie | MIT |
| Grootte | alleen server-side (`src/lib/stempel.ts`), niets in de browser |
| Onderhoud | sinds 2022 geen nieuwe versie, maar stabiel en veel gebruikt; we gebruiken alleen laden, tekst zetten en opslaan |
| Alternatief | met de hand een incrementele update aan de PDF schrijven: foutgevoelig |

Valt pdf-lib weg, dan blijft de download werken zonder stempel door `stempel()`
te vervangen door het bestand zelf.

## Opslag

De repo is openbaar. De gidsen staan daarom versleuteld (AES-256-GCM) in
`prive/gidsen/*.pdf.enc`; de sleutel staat alleen als `GIDSEN_SLEUTEL` in Vercel.
Zonder sleutel staat kopen uit. Nieuwe versie van een gids: nieuwe sleutel maken,
`node scripts/gidsen-versleutel.mjs <map>` draaien en de variabele in Vercel vervangen.
De onversleutelde PDF's staan in de projectbestanden, nooit in git (`.gitignore`).
