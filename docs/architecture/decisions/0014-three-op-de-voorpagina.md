# ADR 0014 · three.js ook op de voorpagina

8 dec 2026 · **Verworpen** op 11 dec 2026 (Nick: "de objecten doen allemaal afbreuk"). De code staat nog in de geschiedenis (commit 72dc49f). Wat bleef: de tekstbeweging zonder three.js en een scrollfilm van zes stilstaande beelden.

**Vraag.** Nick: "kijk naar desteinsemeent.nl en zie of we zoiets ook voor
gronn.studio kunnen doen?" Daar reist één echt 3D-object (een appel) met je mee
over de pagina, met glas, koppen die regel voor regel omhoog schuiven en een
bloemenrand die opzij buigt voor de muis. Die rand doen we hier niet: Nick
haalde planten bij de voet in okt 2026 weg.

**Besluit.** Geen nieuwe afhankelijkheid: dezelfde `three` 0.187.0 als de
QR-boom (ADR 0013), met de loaders uit `three/examples`. Geen React Three
Fiber. Het zit in `src/components/beleving/` en wordt op de voorpagina pas na de
eerste verf met een dynamische import geladen; andere pagina's laden het niet.
Niet bij de Tuinplan-weergave, een zuinige verbinding of zonder WebGL2. Bij
minder beweging staat alles stil.

Het object is een steen met mos (Poly Haven, CC0) met waterdruppels van glas:
de steen hoort bij vijver én tuin (oevers, watervallen, stapstenen), de
druppels zijn het water. Modellen zijn verkleind met gltf-transform (meshopt,
webp, 512–1024 px): samen ongeveer 0,9 MB, pas geladen als de pagina er staat.

Nicks eigen foto's (projecten en Nick zelf) liggen boven de 3D-laag; de steen
gaat er nooit overheen. Over sfeerbeelden en AI-visualisaties mag hij zweven.

**Afgewogen.** React Three Fiber zoals op De Steinse Meent: twee extra
pakketten voor wat in gewone three een paar honderd regels is. Een video of
Lottie: niet interactief en zwaarder.

**Gevolg.** Weghalen = `<Beleving />` en `<Regels />` uit
`src/components/landschap/voorpagina.tsx` halen en `src/components/beleving/`
plus `public/beleving/` verwijderen.
