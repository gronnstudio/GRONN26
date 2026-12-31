# Wijzigingen

Releases van gronn.studio (site en systeem). Versie = datum van de release
([ADR 0010](docs/architecture/decisions/0010-versies-en-releases.md)).
Elke PR die iets merkbaars verandert, zet een regel onder "Nog niet uitgebracht".
De details van het CRM staan in [docs/CHANGELOG.md](docs/CHANGELOG.md).

## Nog niet uitgebracht

- **31 dec 2026 · Papierwinkel in het dashboard** (Nick: "alle papierwinkel bij elkaar"): alle documenten op één pagina, per rubriek, met bij elk stuk wat erin staat en voor wie het is. Zoeken op naam en inhoud, zelf een document erbij zetten. Drive is een tabje van dit onderdeel geworden.
- **31 dec 2026 · Samenwerkingen in het dashboard** (Nick: "in een handige opzet neerzetten op het dashboard"): onder Projecten staat een tabje Samenwerkingen. Per partner één pagina met hoe het ervoor staat, wat er nog moet als vinkjes, de documenten, de afspraken en de berichten om te kopiëren.
- **31 dec 2026 · Drive in het dashboard** (Nick: "alles wat we nu in Drive hebben staan"): mappen openen en zoeken op naam, een bestand opent in Drive. Alleen het recht om namen te lezen; één keer toestaan met de Google-inlog.
- **31 dec 2026 · Niet vergeten** (Nick: "een soort tweede brein", "zodat we niks vergeten"): op elke klantkaart staan de vaste punten van de fase waar de klus in zit, om af te vinken. Vul je het budget van de klant in, dan waarschuwt het dashboard als de offerte of calculatie erboven komt. Werkt er een partner mee, dan komen overeenkomst, verzekering en btw erbij. De lijst staat op één plek: `src/lib/crm/brein.ts`.
- **31 dec 2026 · Eén moodboardknop**: op de klantpagina staat "Bekijk moodboard" alleen nog bovenaan, en die knop opent het volledige bord in plaats van de losse afbeelding.
- **31 dec 2026 · Bedragen verbergen**: naast Vraag Greun staat een knop die alle bedragen in het dashboard afdekt, tot je hem weer aanzet, uitlogt of de browser afsluit. Printen en de PDF voor de klant blijven gewoon kloppen.
- **31 dec 2026 · Beveiligingsupdate**: Next.js van 16.3.8 naar 16.5.3, dat dicht bekende lekken. Aan de site verandert niets zichtbaars.
- **31 dec 2026 · Voorpagina lichter op de computer** (Nick: "hoe lichter maken dan?"): de openingsfilm laadt pas als je gaat scrollen, dus van 17 naar 1,5 MB bij het openen. De beelden zelf zijn gelijk gebleven. Het oude adres /diensten gaat nu naar de prijzen.
- **30 dec 2026 · Agenda met tijden, en je iPhone erbij** (Nick: "kan daar geen tijd aan verbinden", "zie niks uit agenda in dashboard verschijnen"): een afspraak krijgt een begin- en eindtijd en is te wijzigen. Met de link van je iPhone-agenda staan die afspraken ook in de Agenda en op het Overzicht.
- **30 dec 2026 · Ontwerpen begint met het nieuwste** (Nick: "enkel laatste versies tonen"): op Ontwerpen staat van elke klant alleen de nieuwste versie. Oudere versies en moodboards kies je bij de klant; na verversen staat hij weer op de nieuwste.
- **30 dec 2026 · Ontwerpen op stapels** (Nick: "stapel visualisatie tot stapel, per datum"): per dag één kader, met daarin een stapel per ontwerp. Stukken waarvan de naam tot de dubbele punt gelijk is, horen bij elkaar. Openen legt eerst de beelden uit en daaronder apart de PDF's.
- **30 dec 2026 · Ontwerpen uit de chat in het dashboard**: wat Claude voor een klant tekent, kan hij nu zelf bij die klant onder Ontwerpen zetten. Alleen erbij zetten; wijzigen en weghalen doe je zelf.
- **30 dec 2026 · Studio denkt vooruit** (Nick: "dat jij me het zware werk uit handen neemt"):
  - Claude houdt zelf ideeën voor je klaar en vult ze aan als er minder dan vijf liggen. Met één knop krijg je er vijf bij.
  - Een idee dat tien dagen geel blijft, wordt rood en gaat naar het archief. Er gaat niets weg en terugzetten kan altijd.
  - Kaarten sleep je naar een andere stap, naar een dag in je week of naar het archief.
- **30 dec 2026 · Overzicht laat alles zien**: elk onderdeel van het bedrijf heeft een tegel, van aanvragen tot winkel. De schermen binnen een onderdeel zijn nu duidelijke tabjes.
- **30 dec 2026 · Voorpagina op één lijn** (Nick: "knoppen en dock zitten her en der"): op een groot scherm staan weergave, menu, geluid en volledig scherm naast elkaar onderin, even hoog. Bij de naam staat [greun], zoals je het uitspreekt.
- **30 dec 2026 · Moodboard met een kernwoord** (Nick: "maak in midden een soort brein, codewoord"): een kernwoord in het midden met de foto's in groepen eromheen. Een foto sleep je naar een groep of je kiest de groep in de balk; bij een groep brengt Dichterbij je er naartoe. Ook op de afbeelding en online.
- **30 dec 2026 · Winst per klus**: op Projecten zie je per klus wat er na inkoop overblijft en wat je per uur overhoudt, naast wat je vooraf had gerekend. Loopt een klus nog, dan staat er wat het wordt; bij een klus die uitloopt zakt dat bedrag mee.
- **30 dec 2026 · Moodboard ligt vanzelf netjes** (Nick: "ook als klant alles op een hoop gooit"): foto's komen in een raster dat het canvas vult. Een oud bord dat een hoop of een lange sliert is, wordt bij het openen rechtgelegd. Wat iemand zelf neerlegde blijft liggen; de knop Ordenen legt alles recht, en terugzetten kan. Nieuw: het moodboard op volledig scherm.
- **30 dec 2026 · Studio verfijnd en kleur in de pipeline** (Nick: "maak studio veel verfijnder"):
  - De Studio opent met wat nu aan de beurt is, met het beeld erbij. Daaronder je week in zeven dagen met plaatjes, en alle posts per stap.
  - Op het blad van een post zie je hoe hij er op Instagram uitziet.
  - Elke fase heeft een eigen kleur, op de kaarten in de pipeline en in de Studio.
- **30 dec 2026 · Ontwerpen bij de klant** (Nick: "dan kunnen we alles ook aan klant koppelen"):
  - Nieuw in de zijbalk: Ontwerpen. Tekeningen, PDF's en links, elk bij een klant; moodboards van klanten staan er vanzelf bij. Bij de klant zelf een eigen tabblad.
  - Agenda en Geld hebben een eigen plek in de zijbalk. Doorlichtingen staat onder Aanvragen, Drafts en log onder Overzicht.
- **30 dec 2026 · Niets blijft liggen**:
  - Klus klaar maar nog geen factuur, en akkoord maar nog geen dag: allebei staan ze nu vanzelf in je takenlijst.
  - Bij een offerte met een link zie je of en wanneer de klant hem voor het eerst opende. Als je zelf kijkt, telt dat niet.
- **30 dec 2026 · Overzicht met één lijst**:
  - Het bericht dat klaarstaat, zit bij de taak zelf. Geld per maand laat zien wat er gefactureerd is, wat inkoop was en wat overblijft.
  - In de pipeline krijgt een klant zonder volgende stap een oranje uitroepteken.
- **30 dec 2026 · Greun praat en luistert beter** (Nick: "geef een natuurlijker sprekende nederlandse stem"):
  - Een natuurlijke Nederlandse stem in plaats van de computerstem van het apparaat, ook op de iPhone.
  - Greun hoort beter wanneer je klaar bent met praten, ook buiten met geluid eromheen, en herkent de namen van je klanten.
  - Praat Greun, dan tik je op Onderbreek en luistert hij meteen. Bedragen, maten en datums spreekt hij goed uit.
- **30 dec 2026 · Slepen, moodboard en inplannen**:
  - In de pipeline sleep je de hele kaart, met de muis of met je vinger (even vasthouden). De keuzelijst is weg.
  - Heeft een klant een moodboard gemaakt, dan staat er een knop "Bekijk moodboard" op de kaart en bij de klant.
  - Een post inplannen lukt ook met open vragen: alleen de zin met de vraag valt weg, en je ziet vooraf wat er online komt.
- **30 dec 2026 · Pipeline en nieuw Overzicht** (Nick: "ik wil een gehele pipeline!"):
  - Eén blad van het eerste bericht tot betaald, nazorg en onderhoud, met geld per stap. Slepen of kiezen op de kaart. Het bord op Projecten is daarheen verhuisd.
  - Het Overzicht toont werk, geld en de Studio samen. De klantentabel staat bij Alle klanten.
- **23 dec 2026 · Niemand valt stil** (Nick: "zoek naar bronnen op internet om CRM te verbeteren"):
  - Een nieuwe aanvraag staat bovenaan op Vandaag, met een antwoord dat klaarstaat voor WhatsApp of mail.
  - Een offerte zonder antwoord komt na drie dagen terug in plaats van na zeven, met het bericht erbij.
  - Klanten zonder volgende stap waar een week niets gebeurde, komen onderaan Vandaag, hooguit drie tegelijk.
  - Twee weken na een oplevering staat nazorg klaar, met een vraag om een review. De link naar Google zet je bij Instellingen.
  - Een stap bij een opgeleverde klant kwam nooit op Vandaag. Dat is hersteld.
- **23 dec 2026 · Greun, de assistent in het dashboard**:
  - Greun kent de agenda, het geld, de uren en elke klant, en zoekt zelf een klant op als dat nodig is.
  - Vertel wat je deed of afsprak en Greun zet het klaar: notitie, volgende stap, fase, uren, afspraak of nieuwe klant. Pas na Doen of "ja" gebeurt het, en het kan weer ongedaan.
  - Praten: Greun stopt met opnemen als je stil bent, antwoordt hardop en luistert na een vraag vanzelf weer. In Chrome kan hij luisteren naar zijn naam.
  - Het blok over één klant is uit de vaste tekst voor de assistent gehaald: daar stond een adres in.
- **23 dec 2026 · Voorpagina terug** (preview, Nick: "zet website terug naar een tuin die groeit, met de hero die krimp na scrollen"):
  - De opening is weer "Een tuin die met je meegroeit.", met de foto die bij het scrollen krimpt tot een kader. Voorpagina en voet zijn die van voor 22 dec.
  - Seizoenen, schakelaar, vergelijking, grote werkwijze en Lenis zijn eraf. Moodboard, dashboard en de Beek-foto's blijven.
- **23 dec 2026 · Dashboard, deel 2: elk scherm opnieuw gemaakt**:
  - Klant, geld, offertes, facturen, inkoop, calculaties, planning, uren, aanvragen, catalogus, leveranciers, vragenlijst, media, social, Instagram, links en instellingen zijn van nul opgebouwd.
  - De opname van een tuin en het rekenblad ook: per regel zie je alleen wat, hoeveel en voor hoeveel, de rest staat onder Meer.
  - Toevoegen en weghalen gaat overal via een venster. Niets van de oude schermen en opmaak is over; gegevens en rekenregels zijn hetzelfde gebleven.
- **23 dec 2026 · Dashboard vervangen**:
  - Nieuw menu met vijf vakken: Vandaag, Klanten, Werk, Geld en Meer. Op de telefoon staat het onderaan.
  - Vandaag toont één taak groot en de rest eronder; een offerte zonder antwoord komt na zeven dagen vanzelf terug.
  - Eén klantpagina met de volgende stap, alles wat er gebeurde en de gegevens. Projecten als bord of lijst, met een pagina per project.
  - De oude zijbalk, startpagina en het klantenbord zijn weg. Alle gegevens en de andere schermen blijven.
- **22 dec 2026 · Moodboard** (preview):
  - Nieuwe pagina `/moodboard`: foto's toevoegen, slepen, plakken, schalen en notities op een canvas; het bord blijft in de browser bewaard.
  - Het canvas zelf is rechtsonder groter te slepen; de maat blijft bewaard in de browser.
  - Ook pdf's: elke pagina (hooguit tien) komt als afbeelding op het bord.
  - Ook video's: mp4, mov, webm, mkv en 3gp worden in de browser een mp4 (hooguit vijf per bord, drie minuten per stuk) en spelen op het bord af. Bij versturen met een video wordt het bord ook online bewaard en staat de link bij de aanvraag.
  - Onder elk bord 24 algemene vragen in vijf groepen, alles mag open blijven. De antwoorden horen bij het bord en komen bij de aanvraag te staan, niet in de mail.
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
