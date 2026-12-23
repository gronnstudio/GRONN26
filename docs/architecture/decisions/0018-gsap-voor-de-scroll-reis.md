# ADR 0018 · GSAP voor de scroll-reis

22 dec 2026 · **Aangenomen voor de proef** (Nick, opzet "scroll-website": "GSAP + ScrollTrigger voor
pinned scènes en scrubbing, Lenis voor soepel scrollen").

**Vraag.** De proefpagina `/proef/scroll-reis` heeft één vastgezet scherm waarin teksten, een
plattegrond, foto's en beelden op vaste plekken in de scrollweg komen en gaan.

**Besluit.** `gsap` met ScrollTrigger, alleen geladen op deze pagina. Eén tijdlijn, waarin één
seconde één scherm scrollen is. De beelden zelf tekent `reis-gl.ts`, ook het vollopen van de vijver:
dat vraagt geen filmbeelden en scheelt enkele MB. Licentie: GSAP is gratis, ook zakelijk.

**Gevolg.** Kiest Nick deze pagina niet, dan: `src/app/proef/scroll-reis`, `src/components/scroll-reis`,
`public/scroll-reis` weg en `npm uninstall gsap`.
