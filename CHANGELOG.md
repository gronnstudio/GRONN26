# Wijzigingen

Releases van gronn.studio (site en systeem). Versie = datum van de release
([ADR 0010](docs/architecture/decisions/0010-versies-en-releases.md)).
Elke PR die iets merkbaars verandert, zet een regel onder "Nog niet uitgebracht".
De details van het CRM staan in [docs/CHANGELOG.md](docs/CHANGELOG.md).

## Nog niet uitgebracht

- **23 dec 2026 · De kruiwagen leidt de 3D-tuin** (preview): één oranje kruiwagen rijdt voorop in de scroll en brengt per hoofdstuk iets anders: gereedschap, stenen, water en planten. De tuin ontstaat achter hem, met één korte tekst tegelijk. "Pak vast en stuur" laat je zelf rijden (slepen, toetsen of een plek kiezen); "Zelf rondlopen" heet nu "Zelf rijden" (`public/tuin3d/kar.js`).
- **23 dec 2026 · Meer interactie in de 3D-tuin** (preview): "Stel je tuin samen" met drie keuzes (vijver, terras, beplanting) die de tuin direct veranderen en via `?tuin=` klaarstaan in het formulier van Kennismaken; planten aanklikken voor naam, foto en aantal; water met kringen en vissen die komen kijken; planten die opzij buigen; een knop voor dag en avond.
- **23 dec 2026 · Eén 3D-tuin met scroll en keuzes** (preview, `/tuin3d/index.html`, noindex): de 3D-tuin (three.js, eigen kopie in `public/tuin3d`) blijft een scrollreis, en met "Zelf rondlopen" loop je vrij door dezelfde tuin: toetsen, slepen, tikken, of een plek kiezen. Eigen foto's in lijsten en de plantafel openen groot.
- **23 dec 2026 · Proefpagina één film, één tuin** (preview, `/proef/tuinfilm`, noindex): nieuw ontwerp. Eén film van bijna anderhalve minuut loopt achter de hele pagina door: een potlood tekent het plan, kale grond, lijnen, wit, een tuin in cottagestijl, onder water, een tafel met het plan en plantkaartjes, en de avond. Scrollen stuurt de camera; rondkijken met de muis, eigen foto's in lijsten in de tuin (de tuin wordt eromheen donker, klik opent ze groot), lampen aandoen, geluid aan en uit (nieuw: potlood, CC0). Proefkwaliteit: 480p, 12 losse beelden per seconde in `public/tuinfilm`; `momenten.json` zegt op welke seconde elk vast beeld valt. Minder beweging: per onderdeel een stil beeld.
- **23 dec 2026 · Proefpagina tuinvlucht** (preview, `/proef/tuinvlucht`, noindex): dezelfde opzet als de scroll-reis, maar met één doorlopende cameravlucht door een 3D-model van de tuin, van lege kuil tot avondtuin. Het model en de camera staan in `scripts/blender-tuin`; de site toont losse beelden op een canvas (`vlucht.ts`), liggend en staand.
- **22 dec 2026 · Proefpagina scroll-reis** (preview, `/proef/scroll-reis`, noindex): opzet van Nick, los van de huidige site, met eigen kleuren en letters. Poort met geluidskeuze en laadpercentage, zes hoofdstukken van kale tuin tot avondtuin, een plattegrond die zichzelf tekent, een vijver die volloopt bij het scrollen, hoofdstukbalk, uitnodiging en voet. GSAP ScrollTrigger (ADR 0018). Minder beweging: stille beelden met een fade.
- **22 dec 2026 · Hele site in 3D** (preview):
  - Voorpagina: tussen de camerastandpunten vloeit het beeld nu zacht in elkaar over; de waterlijn (onder water en weer boven) is gebleven. Planten bewegen in de wind. De avondtuin loopt door achter de voet.
  - Voorpagina: een knop speelt de hele reis vanzelf af (stopt zodra je zelf scrolt), en zeven rondjes rechts vliegen je naar een hoofdstuk.
  - Kennismaken, Shop, Journaal (herfst wordt winter) en de drie vijverpagina's hebben een eigen 3D-opening (beelden 14 tot en met 20 in `public/reis/`). Eigen foto's staan daar onder de opening, nooit onder tekst.
  - Natuurgeluid met een knop rechtsboven, standaard uit (`klank.ts`, `geluid.tsx`): vogels, water, onder water en avond lopen mee met de scène. Vier bestanden van samen 1 MB, pas geladen na de klik. Opnames van BigSoundBank (CC0), nummers 2749, 0996, 3430 en 0110.
- **22 dec 2026 · Werk, Studio en Prijzen openen in 3D** (preview): Werk vliegt van een vijver met waterval door een stenen poort de tuin in, Studio kijkt vanuit de werkplaats naar buiten, Prijzen toont het materiaal aan het begin van een project (`reis-opening.tsx`, beelden 10–13 in `public/reis/`). Minder beweging of geen WebGL: één stil beeld.
- **22 dec 2026 · Voorpagina als 3D-reis** (preview): scrollen vliegt je van tekening naar tuin, langs het water, eronder, over het tuinpad, naar de ontwerptafel en de avond. Acht beelden met een dieptekaart op één WebGL-canvas (`reis.tsx`, `reis-gl.ts`, `public/reis/`): 2,9 MB op desktop, 1,4 MB op de telefoon. Het water stroomt ook als je stilstaat. Vervangt alle secties van de voorpagina. Minder beweging of geen WebGL: dezelfde hoofdstukken met stille beelden.
- **22 dec 2026 · Moodboard** (preview):
  - Nieuwe pagina `/moodboard`: foto's toevoegen, slepen, plakken, schalen en notities op een canvas; het bord blijft in de browser bewaard.
  - Het canvas zelf is rechtsonder groter te slepen; de maat blijft bewaard in de browser.
  - Ook pdf's: elke pagina (hooguit tien) komt als afbeelding op het bord.
  - Ook video's: mp4, mov, webm, mkv en 3gp worden in de browser een mp4 (hooguit vijf per bord, drie minuten per stuk) en spelen op het bord af. Bij versturen met een video wordt het bord ook online bewaard en staat de link bij de aanvraag.
  - Versturen zet het bord als één afbeelding privé bij Aanvragen in het dashboard. Na 30 dagen weg, tenzij er een klant van gemaakt is.
  - Bewaar online geeft een persoonlijke link zonder inlog, om op een ander apparaat of samen verder te gaan. 90 dagen na de laatste keer bewaren weg.
  - Privacyverklaring aangevuld met het moodboard.
- **13 dec 2026 · Randknoppen, fotohoeken, vijverfilm, voet**:
  - Links aan de rand één kolom van vijf ronde knoppen van 48px met gelijke ruimte: Instagram, LinkedIn en WhatsApp in hun eigen merkkleur, daaronder Sneltoetsen en Weergave in huisstijl. Rechts is leeg.
  - Fotohoeken: kaders rond foto's volgen nu dezelfde hoek als de foto (24px), dus geen grijze randjes meer in de hoeken.
  - Vijverfilm op de telefoon: de hele foto blijft zichtbaar in plaats van ingezoomd en afgesneden.
  - Voet: "Inloggen eigenaar" met stippelrand is nu het woord "Dashboard".
- **13 dec 2026 · Projectpagina's en voorpagina** (PR #309, #310 live; PR #311 preview):
  - Nieuw project Parkeerplaats Beek (halfsteensverband, rood en grijs) met tijdlijn, video's en hergebruik.
  - Terras Geulle: voor/na-schuif, tijdlijn, meeschuivende fotostrip, foto's van na het invoegen.
  - Galerij: elke foto en video opent met vaste knoppen, vegen en afspelen; clips spelen vanzelf zonder geluid.
  - Voorpagina: nieuwste vijf projecten in een swipebare rij, geen dubbel "werk" meer.
  - Preview: vijverrenovatie met stappen als beeldkaarten en clips tussen de foto's; clips van Beek in de fotostrip.
  - Preview: beweging op projectpagina's (onthullen bij scrollen, tijdlijn kleurt mee, Bekijk-pil, leesbalk).
  - Preview: tekstlinks met pijl in een oranje bol; merkenband grijs met echte logo's en loopt door bij aanwijzen.
  - Preview: Instagram, LinkedIn en WhatsApp als randknoppen links; Sneltoetsen en Weergave klein rechts; WhatsApp uit het dock.
  - Preview: korte vervaging tussen pagina's; foto's en video's met dezelfde ronde hoek als het menu (24px).
  - Preview: Vijvers, Tuinen en Werk samen op één pagina Werk; /vijvers en /tuinen sturen door.

- Archief: de vorige site (gronn-studio) als naslag in `archief/`, buiten de build.
- Documentatie: README opnieuw, kennisbank met werkwijze, besluiten, opbouw van
  de site, overzicht van de ADR's en alle omgevingsvariabelen. ADR "GPT als
  reviewer" heet nu 0008 (twee ADR's droegen 0005).

## v2026.10.29 · De stand van 29 oktober 2026

De eerste release: alles wat sinds 4 okt 2026 in deze repo is gebouwd, tot en
met PR #159 (commit `b793e7d`).

### Site

- **Nieuwe site live** op gronn.studio sinds 9 okt; oude adressen van de vorige
  site worden doorgestuurd.
- **Opening en voorpagina:** vijver als opening, rustigere voorpagina, wie Nick
  is, Wat ik doe (Vijvers, Tuinen, Borderpakketten), vragen (lessen van
  danhoye.com).
- **Werk:** vijverrenovatie (met fotostapel) en terras Geulle; alleen echt werk.
- **Over mij:** het verhaal in hoofdstukken die zijwaarts schuiven.
- **Shop:** borderpakketten online bestellen en betalen via Mollie, cadeaubon
  met eigen bedrag, materialenpagina.
- **Journaal:** twintig stukken in tijdschriftopmaak.
- **Navigatie:** één glazen pil onderaan met Home, Werk, Studio, Shop en menu,
  Omhoog tijdens het lezen, komeet; brede balk bovenaan op desktop; zoeken met
  ⌘K en sneltoetsen; kruimelpad op elke subpagina.
- **Weergave:** Licht (aards zand) en Donker (warm aardebruin), Auto volgt de
  klok; twee layouts (Klassiek en Blueprint) 50/50 gemeten; minder beweging,
  groter, contrast, onderstreping; muziek.
- **Merk:** één oranje #FF5B04 uit het logo; voet in warm aardebruin.
- **Visitekaartje** voor Apple en Google Wallet, vCard, mailhandtekening.
- **Snelheid en toegankelijkheid:** AVIF/WebP, GSAP na de eerste verf,
  knopnamen gelijk aan de zichtbare tekst, zoomen aan.
- **Beveiliging:** basisheaders, veilig terugadres na inloggen.

### Systeem (dashboard en CRM)

- Dashboard met Vandaag, Aanvragen, Planning, Uren (urencriterium), Social,
  Leveranciers en Links; nieuw systeem met zijbalk, ⌘K en assistent Grønn.
- **CRM fase 0 en 1:** klanten en leads als pijplijn met klantkaart, tuinopname
  met geschiedenis en foto's, calculaties in centen met versies, catalogus met
  prijshistorie, aanvraag → klant zonder dubbelen.
- **Rekenblad Prijs berekenen:** vaste opslag per kostensoort, urenvoorstel,
  prijsoverzicht printen.
- **Offerte met privélink:** de klant bekijkt en geeft akkoord zonder inlog.
- Adres zoekt mee via PDOK.

### Werkwijze

- CI één keer per commit, met caches.
- Claude Code schrijft, GPT/Codex reviewt; `scripts/gpt.mjs` en de skills
  `/review-with-gpt` en `/vraag-gpt`.
- Plan voor intake en projectvoorbereiding (ADR 0005–0007, voorgesteld).
