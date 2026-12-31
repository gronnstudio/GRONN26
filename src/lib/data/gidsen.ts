// Digitale gidsen als PDF (eigenaar, 31 dec 2026: "Zet op in de shop. Symbolische
// bedragen! En spotprijs voor de bundel."). Acht gidsen van 27 à 28 pagina's; de
// bestanden staan privé in prive/gidsen en gaan alleen via /api/gids naar een koper.

export type Gids = { slug: string; titel: string; zin: string; paginas: number; bestand: string }

export const GIDSEN: Gids[] = [
  { slug: "moestuinkalender", titel: "Moestuinkalender", zin: "Per maand wat je zaait, plant en oogst, met zaaitabel en jaarplanner.", paginas: 28, bestand: "1-moestuinkalender.pdf" },
  { slug: "regenwater", titel: "Regenwater opvangen", zin: "Van regenpijp tot wadi, met rekenvoorbeelden en water geven zonder pomp.", paginas: 27, bestand: "2-regenwater.pdf" },
  { slug: "voedselbos", titel: "Voedselbos in je achtertuin", zin: "De zeven lagen, 43 planten en drie plannen van 25 tot 250 m².", paginas: 28, bestand: "3-voedselbos.pdf" },
  { slug: "bushcraft", titel: "Bushcraft in Nederland", zin: "Regels, uitrusting, vuur, tarp en knopen, veilig en spoorloos.", paginas: 27, bestand: "4-bushcraft.pdf" },
  { slug: "helder-vijverwater", titel: "Helder vijverwater", zin: "Van groene soep naar helder water, met een 30-dagenplan en logboek.", paginas: 28, bestand: "5-helder-vijverwater.pdf" },
  { slug: "vijver-aanleggen", titel: "Zelf een vijver aanleggen", zin: "Plek, maten, folie berekenen, graven en planten, met weekendplan.", paginas: 28, bestand: "6-vijver-aanleggen.pdf" },
  { slug: "bijen-vlindertuin", titel: "Bijen- en vlindertuin", zin: "40 planten, bloeikalender, nestplekken en drie plantplannen.", paginas: 28, bestand: "7-bijen-vlindertuin.pdf" },
  { slug: "ontwerp-je-tuin", titel: "Ontwerp je eigen tuin", zin: "Werkboek van opmeten tot plan, met ruitjesbladen en begroting.", paginas: 28, bestand: "8-ontwerp-je-tuin.pdf" },
]

/** Prijs per gids en voor alle acht samen, in hele euro's incl. btw. */
export const GIDS_PRIJS = 3
export const BUNDEL_PRIJS = 9
/** Zo vaak werkt de downloadlink per gids; daarna een appje naar Nick. */
export const GIDS_DOWNLOADS = 10

export const gids = (slug: string) => GIDSEN.find((g) => g.slug === slug)
