# ADR 0015 · Lenis voor zachter scrollen op desktop

18 dec 2026 · **Vervallen op 23 dec 2026** (de voorpagina ging terug naar "Een tuin die met je meegroeit", zonder Lenis). Eerder aangenomen (Nick: "Lenis voor desktop en langere scrollweg op mobiel?").

**Vraag.** De voorpagina bestaat uit scrollgestuurde overgangen (seizoenen, schakelaar, fades,
de lijn die tekent). Met een muiswiel of trackpad schoot je er te snel doorheen.

**Besluit.** `lenis` (1.x, ±4 kB, geen afhankelijkheden) alleen op de voorpagina, alleen vanaf
1024 px met een fijne aanwijzer (muis of trackpad) en nooit bij "minder beweging" of `html.stil`.
Lenis scrollt het venster zelf, dus `position: sticky`, scroll-timelines en de bestaande
scroll-listeners blijven werken. Op de telefoon blijft het scrollen native: daar is de
scrollweg 1,5 keer zo lang (`--traag` in `voorpagina-proef.css`).

**Afgewogen.** Zelf een wielvertraging schrijven: meer code en fouten dan een klein, bekend
pakket. Lenis ook op de telefoon: native iOS-scrollen afremmen voelt onnatuurlijk aan.

**Gevolg.** Weghalen = `<TraagScrollen />` uit `voorpagina.tsx` halen, `traag-scrollen.tsx`
verwijderen en `npm uninstall lenis`.
