// De plattegrond van hoofdstuk 02, als lijnen die zichzelf tekenen bij het scrollen. Dezelfde
// tuin als in de beelden, van boven gezien. De beplanting wordt uitgerekend met een vaste reeks
// "toeval": planten zoeken een vrije plek in de border en komen nooit op het water of het pad.

type Punt = [number, number]
export type Lijn = { d: string; soort?: "dik" | "licht" | "vlak" | "groen" }

let zaad = 11
const toeval = () => { zaad = (zaad * 16807) % 2147483647; return zaad / 2147483647 }
const n = (x: number) => x.toFixed(1)

/** vloeiende gesloten vorm door punten (Catmull-Rom) */
function vorm(p: Punt[]) {
  const l = p.length
  let d = `M${n(p[0][0])} ${n(p[0][1])}`
  for (let i = 0; i < l; i++) {
    const [a, b, c, e] = [p[(i + l - 1) % l], p[i], p[(i + 1) % l], p[(i + 2) % l]]
    d += `C${n(b[0] + (c[0] - a[0]) / 6)} ${n(b[1] + (c[1] - a[1]) / 6)} ${n(c[0] - (e[0] - b[0]) / 6)} ${n(c[1] - (e[1] - b[1]) / 6)} ${n(c[0])} ${n(c[1])}`
  }
  return d + "Z"
}
const hoekig = (p: Punt[]) => `M${p.map((q) => q.map(n).join(" ")).join("L")}Z`

const VIJVER: Punt[] = [[470, 392], [540, 366], [640, 372], [735, 352], [806, 388], [822, 452], [772, 506], [742, 566], [664, 596], [580, 574], [512, 556], [454, 508], [440, 446]]
const MIDDEN: Punt = [636, 470]
const diep = (s: number) => VIJVER.map(([x, y]) => [MIDDEN[0] + (x - MIDDEN[0]) * s, MIDDEN[1] + (y - MIDDEN[1]) * s] as Punt)
const TERRAS: Punt[] = [[392, 200], [668, 200], [668, 334], [610, 334], [610, 384], [392, 384]]
const PAD_BUITEN: Punt[] = [[392, 300], [340, 352], [318, 430], [330, 510], [376, 584], [440, 632]]
const PAD_BINNEN: Punt[] = [[392, 384], [380, 432], [386, 490], [418, 546], [474, 588]]
const STAPSTENEN: Punt[] = [[470, 648], [524, 660], [580, 676], [640, 680], [698, 698]]
const TRAP: Punt[] = [[392, 200], [500, 200], [500, 60], [392, 60]]

const KEIEN: [number, number, number][] = [
  [700, 352, 26], [752, 344, 20], [826, 392, 30], [842, 452, 26], [806, 510, 28], [772, 566, 24], [712, 600, 30],
  [560, 588, 28], [610, 606, 16], [924, 470, 40], [880, 610, 34], [1010, 596, 44], [250, 640, 38], [212, 470, 32], [760, 200, 30], [1040, 330, 30],
]
function kei(x: number, y: number, r: number): Lijn[] {
  const draai = toeval() * 6, hoeken = 6 + Math.floor(toeval() * 3)
  const p = Array.from({ length: hoeken }, (_, i) => {
    const h = draai + (i / hoeken) * Math.PI * 2, s = r * (0.82 + toeval() * 0.3)
    return [x + Math.cos(h) * s * 1.12, y + Math.sin(h) * s * 0.88] as Punt
  })
  const nok: Punt = [x + (toeval() - 0.5) * r * 0.5, y + (toeval() - 0.5) * r * 0.4]
  return [
    { d: hoekig(p), soort: "vlak" },
    { d: [0, 2, 4].map((i) => `M${n(nok[0])} ${n(nok[1])}L${n(p[i][0])} ${n(p[i][1])}`).join(""), soort: "licht" },
  ]
}

/** ligt een punt in een veelhoek, of dichterbij dan `marge`? */
function raakt([x, y]: Punt, p: Punt[], marge: number) {
  let binnen = false
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [ax, ay] = p[i], [bx, by] = p[j]
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) binnen = !binnen
    const t = Math.min(1, Math.max(0, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)))
    if (Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)) < marge) return true
  }
  return binnen
}
const BEEK: Punt[] = [[1140, 128], [1050, 158], [990, 214], [920, 236], [868, 282], [806, 366], [842, 392], [900, 316], [946, 272], [1010, 256], [1070, 206], [1140, 182]]
const PAD: Punt[] = [...PAD_BUITEN, ...[...PAD_BINNEN].reverse()]

const golfrand = (x: number, y: number, r: number, lobben: number, diepte: number) => vorm(Array.from({ length: lobben * 2 }, (_, i) => {
  const h = (i / (lobben * 2)) * Math.PI * 2, s = r * (i % 2 ? 1 : 1 - diepte) * (0.95 + toeval() * 0.1)
  return [x + Math.cos(h) * s, y + Math.sin(h) * s] as Punt
}))
function beplanting() {
  const uit: Lijn[] = [], staat: [number, number, number][] = [...KEIEN]
  for (let poging = 0; poging < 2600 && uit.length < 150; poging++) {
    const x = 74 + toeval() * 1052, y = 74 + toeval() * 652, r = 9 + toeval() ** 2 * 17
    // de border volgt de rand van de tuin en waaiert uit rond de beekloop
    const rand = Math.min(x - 60, 1140 - x, y - 60, 740 - y), golf = 74 + 26 * Math.sin(x / 74) + 20 * Math.cos(y / 60)
    if (rand < r + 5 || (rand > golf && !(x > 850 && y < 420))) continue
    if (staat.some(([a, b, c]) => Math.hypot(a - x, b - y) < c + r + 1)) continue
    if ([[VIJVER, 34], [TERRAS, 6], [PAD, 8], [BEEK, 6], [TRAP, 5]].some(([p, m]) => raakt([x, y], p as Punt[], r + (m as number)))) continue
    if (STAPSTENEN.some(([a, b]) => Math.hypot(a - x, b - y) < r + 26)) continue
    staat.push([x, y, r])
    if (r > 15) uit.push({ d: golfrand(x, y, r, 7, 0.13) + `M${n(x + 1.5)} ${n(y)}A1.5 1.5 0 1 1 ${n(x + 1.5)} ${n(y - 0.1)}`, soort: "groen" })
    else if (toeval() > 0.45) uit.push({ d: golfrand(x, y, r, 5, 0.16), soort: "groen" })
    else uit.push({ d: Array.from({ length: 9 }, (_, i) => { const h = (i / 9) * Math.PI * 2 + r; return `M${n(x + Math.cos(h) * 1.5)} ${n(y + Math.sin(h) * 1.5)}L${n(x + Math.cos(h) * r)} ${n(y + Math.sin(h) * r)}` }).join(""), soort: "groen" })
  }
  return uit
}
const boom = (x: number, y: number, r: number): Lijn[] => [
  { d: golfrand(x, y, r, 13, 0.07) },
  { d: golfrand(x + r * 0.05, y + r * 0.05, r * 0.86, 11, 0.09), soort: "licht" },
  { d: Array.from({ length: 11 }, (_, i) => { const h = (i / 11) * Math.PI * 2 + toeval() * 0.3, s = r * (0.45 + toeval() * 0.3); return `M${n(x)} ${n(y)}L${n(x + Math.cos(h) * s)} ${n(y + Math.sin(h) * s)}` }).join(""), soort: "licht" },
]

export const PLAN: Lijn[] = [
  { d: "M60 60H1140V740H60Z", soort: "dik" },
  // beekloop, vijver met dieptelijnen
  { d: "M1140 128C1100 132 1070 144 1050 158C1020 184 1016 206 990 214C960 224 940 224 920 236C892 252 880 266 868 282C846 312 826 338 806 366" },
  { d: "M1140 182C1112 184 1090 194 1070 206C1040 228 1036 246 1010 256C984 262 964 262 946 272C922 286 912 300 900 316C880 344 862 368 842 392" },
  { d: "M1100 158C1064 170 1046 204 1016 226M984 240C944 250 916 268 896 292M880 312C866 330 856 346 844 362", soort: "licht" },
  { d: vorm(VIJVER), soort: "dik" },
  { d: vorm(diep(0.84)), soort: "licht" }, { d: vorm(diep(0.64)), soort: "licht" }, { d: vorm(diep(0.4)), soort: "licht" },
  // terras, half over het water, met tegels in wildverband
  { d: hoekig(TERRAS), soort: "vlak" },
  { d: "M392 262H500M500 200V320M392 322H560M500 246H668M576 200V246M560 246V384M560 300H668M448 262V322M470 322V384M614 246V300", soort: "licht" },
  // de trap omhoog
  { d: "M392 200V60M500 200V60M392 172H500M392 144H500M392 116H500M392 88H500" },
  // het gebogen pad langs het water
  { d: "M392 300C356 326 326 370 318 430C314 470 318 490 330 510C340 536 356 562 376 584C396 606 416 620 440 632L474 588C452 576 432 562 418 546C400 526 390 508 386 490C380 470 378 452 380 432C382 414 388 398 392 384Z", soort: "vlak" },
  { d: "M352 338L386 402M322 402L380 432M316 456L382 470M326 502L396 512M352 552L420 548M398 604L446 568", soort: "licht" },
  ...STAPSTENEN.map(([x, y]) => ({ d: golfrand(x, y, 21, 4, 0.06), soort: "vlak" as const })),
  ...KEIEN.flatMap(([x, y, r]) => kei(x, y, r)),
  ...beplanting(),
  ...boom(168, 176, 84), ...boom(276, 128, 52), ...boom(890, 146, 66), ...boom(1066, 440, 62), ...boom(142, 566, 58), ...boom(944, 676, 50),
  { d: "M560 772H860M560 765V779M620 768V776M680 768V776M860 765V779", soort: "licht" },
  { d: "M1112 804V764M1112 764L1105 778M1112 764L1119 778" },
]
export const NAMEN: { x: number; y: number; tekst: string }[] = [
  { x: 640, y: 480, tekst: "vijver" },
  { x: 500, y: 296, tekst: "terras" },
  { x: 1000, y: 246, tekst: "beekloop" },
  { x: 898, y: 779, tekst: "5 m" },
]
