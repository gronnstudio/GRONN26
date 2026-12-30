// Agenda's lezen: de .ics van een iPhone-, Google- of Outlook-agenda naar regels per dag, in Nederlandse tijd.
// Alleen wat een gewone agenda gebruikt: hele dagen, tijden, meerdaags, herhalen en uitzonderingen.
const NL = "Europe/Amsterdam"
const DAG = 86_400_000

export type Afspraak = { id: string; datum: string; wat: string; van?: string; tot?: string }

const klokken = new Map<string, Intl.DateTimeFormat>()
const klok = (tz: string) => {
  if (!klokken.has(tz)) klokken.set(tz, new Intl.DateTimeFormat("sv-SE", { timeZone: tz, dateStyle: "short", timeStyle: "short" }))
  return klokken.get(tz)!
}
/** Een moment als "JJJJ-MM-DD UU:MM" op de klok van die plek. */
const opKlok = (ms: number, tz = NL) => klok(tz).format(ms)
/** De kloktijd van een plek naar het echte moment; twee keer, zodat het rond de zomertijd klopt. */
export function moment(datum: string, tijd: string, tz = NL) {
  const doel = Date.parse(`${datum}T${tijd}:00Z`)
  let t = doel
  for (let i = 0; i < 2; i++) t += doel - Date.parse(`${opKlok(t, tz).replace(" ", "T")}:00Z`)
  return t
}
const plus = (d: string, n: number) => new Date(Date.parse(`${d}T12:00Z`) + n * DAG).toISOString().slice(0, 10)
const tussen = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / DAG)

type Tijdstip = { datum: string; tijd?: string; tz: string }
type Veld = { naam: string; opties: string; waarde: string }

function tijdstip({ opties, waarde }: Veld): Tijdstip | undefined {
  const m = /^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)\d\d(Z?))?/.exec(waarde)
  if (!m) return
  let tz = m[6] ? "UTC" : /TZID="?([^;"]+)/.exec(opties)?.[1] ?? NL
  try {
    klok(tz)
  } catch {
    tz = NL
  }
  return { datum: `${m[1]}-${m[2]}-${m[3]}`, tijd: m[4] && `${m[4]}:${m[5]}`, tz }
}

const WEEK = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"]

/** Valt deze dag in de herhaling? COUNT en UNTIL regelt de aanroeper. */
function past(regel: Record<string, string>, begin: string, d: string) {
  const a = new Date(`${begin}T12:00Z`)
  const b = new Date(`${d}T12:00Z`)
  const om = Number(regel.INTERVAL) || 1
  const maanden = (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + b.getUTCMonth() - a.getUTCMonth()
  const dagen = regel.BYDAY?.split(",")
  const opWeekdag = () => dagen!.some((x) => x.slice(-2) === WEEK[b.getUTCDay()])
  if (regel.FREQ === "DAILY") return tussen(begin, d) % om === 0 && (!dagen || opWeekdag())
  if (regel.FREQ === "WEEKLY") {
    const maandag = (x: Date, s: string) => plus(s, -((x.getUTCDay() + 6) % 7))
    return (tussen(maandag(a, begin), maandag(b, d)) / 7) % om === 0 && (dagen ? opWeekdag() : a.getUTCDay() === b.getUTCDay())
  }
  if (regel.FREQ === "YEARLY") {
    if ((b.getUTCFullYear() - a.getUTCFullYear()) % om) return false
    if (!(regel.BYMONTH?.split(",").map(Number) ?? [a.getUTCMonth() + 1]).includes(b.getUTCMonth() + 1)) return false
  } else if (regel.FREQ !== "MONTHLY" || maanden % om) return false
  const lengte = new Date(Date.UTC(b.getUTCFullYear(), b.getUTCMonth() + 1, 0)).getUTCDate()
  const dag = b.getUTCDate()
  if (dagen) {
    // "2TU" is de tweede dinsdag, "-1FR" de laatste vrijdag. BYSETPOS telt over alle genoemde dagen
    // samen: ma t/m vr met -1 is de laatste werkdag.
    const raak = (n: number) => dagen.some((x) => {
      const nr = Number(x.slice(0, -2))
      return x.slice(-2) === WEEK[(((b.getUTCDay() + n - dag) % 7) + 7) % 7] && (!nr || nr === Math.ceil(n / 7) || nr === -Math.ceil((lengte - n + 1) / 7))
    })
    const rij = Array.from({ length: lengte }, (_, i) => i + 1).filter(raak)
    return regel.BYSETPOS ? regel.BYSETPOS.split(",").some((n) => rij.at(Number(n) < 0 ? Number(n) : Number(n) - 1) === dag) : rij.includes(dag)
  }
  return (regel.BYMONTHDAY?.split(",").map((n) => (Number(n) < 0 ? lengte + Number(n) + 1 : Number(n))) ?? [a.getUTCDate()]).includes(dag)
}

/** Alle afspraken van `van` tot en met `tot`, een meerdaagse op elke dag. */
export function leesIcs(tekst: string, van: string, tot: string): Afspraak[] {
  const blokken = tekst.replace(/\r?\n[ \t]/g, "").split("BEGIN:VEVENT").slice(1).map((b) => {
    const velden = b.split("END:VEVENT")[0].replace(/BEGIN:VALARM[\s\S]*?END:VALARM/g, "").split(/\r?\n/).flatMap((r): Veld[] => {
      const m = /^([A-Z-]+)((?:;[^:;"=]+=(?:"[^"]*"|[^:;"]*))*):(.*)$/.exec(r)
      return m ? [{ naam: m[1], opties: m[2], waarde: m[3] }] : []
    })
    const een = (n: string) => velden.find((v) => v.naam === n)
    return { velden, een, uid: een("UID")?.waarde ?? "" }
  })
  // Eén keer verplaatst uit een reeks: die dag vervalt in de reeks zelf.
  const verplaatst = new Set(blokken.flatMap((b) => {
    const r = b.een("RECURRENCE-ID")
    return r ? [`${b.uid} ${tijdstip(r)?.datum}`] : []
  }))
  const uit: Afspraak[] = []
  for (const { velden, een, uid } of blokken) {
    const s = een("DTSTART") && tijdstip(een("DTSTART")!)
    if (!s || een("STATUS")?.waarde === "CANCELLED" || uid.endsWith("@gronn.studio")) continue
    const e = een("DTEND") && tijdstip(een("DTEND")!)
    const begin = s.tijd ? moment(s.datum, s.tijd, s.tz) : 0
    const duur = s.tijd && e?.tijd ? Math.max(0, moment(e.datum, e.tijd, e.tz) - begin) : 0
    const dagen = s.tijd ? 0 : Math.max(0, e ? tussen(s.datum, e.datum) - 1 : 0)
    const wat = (een("SUMMARY")?.waarde || "Afspraak").replace(/\\n/gi, " ").replace(/\\([\\;,])/g, "$1").slice(0, 160)
    const zet = (d: string) => {
      const t = s.tijd ? moment(d, s.tijd, s.tz) : 0
      const [eerste, klokVan] = s.tijd ? opKlok(t).split(" ") : [d]
      const [laatste, klokTot] = s.tijd ? opKlok(t + duur).split(" ") : [plus(d, dagen)]
      // Eindigt hij om middernacht, dan hoort de volgende dag er niet bij.
      const einde = laatste > eerste && klokTot === "00:00" ? plus(laatste, -1) : laatste
      for (let x = eerste < van ? van : eerste; x <= einde && x <= tot; x = plus(x, 1))
        uit.push({ id: `${uid}-${d}-${x}`, datum: x, wat, ...(x === eerste && klokVan ? { van: klokVan, ...(duur && laatste === eerste ? { tot: klokTot } : {}) } : {}) })
    }
    const herhaal = !een("RECURRENCE-ID") && een("RRULE")?.waarde
    if (!herhaal) {
      zet(s.datum)
      continue
    }
    const regel = Object.fromEntries(herhaal.split(";").map((x) => x.split("=")))
    const weg = new Set(velden.filter((v) => v.naam === "EXDATE").flatMap((v) => v.waarde.split(",").map((w) => {
      const t = tijdstip({ ...v, waarde: w })
      return t?.tijd ? opKlok(moment(t.datum, t.tijd, t.tz), s.tz).slice(0, 10) : t?.datum
    })))
    const grens = regel.UNTIL && tijdstip({ naam: "", opties: "", waarde: regel.UNTIL })
    const eind = grens ? (grens.tijd ? opKlok(moment(grens.datum, grens.tijd, grens.tz), s.tz).slice(0, 10) : grens.datum) : "9999"
    let over = Number(regel.COUNT) || Infinity
    const ruim = plus(van, -dagen - Math.ceil(duur / DAG) - 1)
    for (let d = over === Infinity && s.datum < ruim ? ruim : s.datum; d <= tot && d <= eind && over > 0; d = plus(d, 1)) {
      if (!past(regel, s.datum, d)) continue
      over--
      if (d >= ruim && !weg.has(d) && !verplaatst.has(`${uid} ${d}`)) zet(d)
    }
  }
  return uit.filter((a) => a.datum >= van && a.datum <= tot)
}
