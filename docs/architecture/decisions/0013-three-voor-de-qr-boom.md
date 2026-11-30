# ADR 0013 · three.js voor de QR-boom

30 nov 2026 · **Besloten**

**Vraag.** Nick wil de QR-boom (`/qr`) zoals in de reel die hij stuurde: een
QR-code die van bovenaf een code is en schuin bekeken een boom van blokjes
op een grond van QR-modules. De eerste versie in plat SVG was volgens hem
"never nooit hetzelfde".

**Besluit.** `three` 0.187.0 (MIT, onderhouden door mrdoob en een grote
gemeenschap, geen eigen afhankelijkheden). Alleen gewone three, geen React
Three Fiber. Het zit alleen in de bundel van `/qr`; geen andere pagina laadt
het. Eén `InstancedMesh` voor alle blokjes en een orthografische camera, zodat
het bovenaanzicht precies de QR-modules toont en scanbaar blijft.

**Afgewogen.** Blokjes in CSS 3D: honderden elementen met elk zes vlakken,
haperend op een telefoon en zonder licht. Zelf WebGL schrijven: veel code
voor wat three al goed doet.

**Gevolg.** Eén afhankelijkheid erbij (plus `@types/three` voor de types).
Wil iemand hem weg, dan is alleen `src/components/qr-boom/` te vervangen.
