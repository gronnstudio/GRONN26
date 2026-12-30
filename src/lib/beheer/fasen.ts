// De stappen van een post en het archief, zonder server-code: ook het sleepbord in de browser gebruikt dit.

export const FASEN = ["Idee", "Script", "Filmen", "Monteren", "Ingepland", "Geplaatst"] as const
export type Fase = (typeof FASEN)[number]
/** Elke stap zijn kleur, zoals op de Pipeline. De naam staat er altijd bij. */
export const FASE_KLEUR: Record<Fase, string> = { Idee: "#e3a008", Script: "#7c5cc4", Filmen: "#1f8fb3", Monteren: "#3b6fd1", Ingepland: "#17917f", Geplaatst: "#4f9d4a" }

/** Nick, 30 dec 2026: "alles dat 10 dagen of langer op geel staat zetten we op rood, een nieuwe kleur, archief maar niet verwijderd". */
export const ARCHIEF_NA = 10
export const ARCHIEF_KLEUR = "#c93a32"

type Oud = { fase: Fase; datum: string; sinds?: string; archief?: boolean }
/** Hoeveel dagen een idee al geel is. De Studio begon op 30 december 2026; ouder dan dat is er niets. */
export const dagenGeel = (p: Pick<Oud, "sinds">, nu: string) => Math.round((Date.parse(nu) - Date.parse(p.sinds ?? "2026-12-30")) / 864e5)
/** In het archief: zelf weggelegd, of tien dagen een idee gebleven zonder dag die nog komt. */
export const inArchief = (p: Oud, nu: string) => Boolean(p.archief) || (p.fase === "Idee" && p.datum < nu && dagenGeel(p, nu) >= ARCHIEF_NA)
