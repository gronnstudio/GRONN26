"use client"

import { useRef, useState } from "react"
import { useFormStatus } from "react-dom"
import { meld } from "../melding"

/** Een knop voor een server-actie: dicht zolang hij bezig is, zodat een tweede tik niets dubbel doet. */
export function Knop({ children, className = "knop", bezig, ...rest }: React.ComponentProps<"button"> & { bezig?: string }) {
  const { pending } = useFormStatus()
  return (
    <button {...rest} disabled={pending} className={className}>{pending && bezig ? bezig : children}</button>
  )
}

/** Eén knop die één ding doet, met daarna een korte melding dat het gebeurd is, of waarom het niet kon. */
export function Doe({ actie, klaar, children, ...knop }: { actie: () => Promise<string | void>; klaar?: string; children: React.ReactNode } & Omit<React.ComponentProps<"button">, "onClick">) {
  return (
    <form
      action={async () => {
        const mis = await actie()
        if (mis || klaar) meld((mis || klaar)!)
      }}
    >
      <Knop {...knop}>{children}</Knop>
    </form>
  )
}

/** Een actie mag een zin teruggeven als het niet kon; dan blijft het formulier staan met die zin erbij. */
export type Bewaar = (d: FormData) => Promise<string | void>

/** Een knop die een venster met een formulier opent. Het venster gaat pas dicht als het bewaard is. */
export function Venster({ knop, className = "knop", titel, uitleg, bewaar = "Opslaan", klaar = "Opgeslagen", actie, begin = false, children }: { knop: React.ReactNode; className?: string; titel: string; uitleg?: string; bewaar?: string; klaar?: string; actie: Bewaar; begin?: boolean; children: React.ReactNode }) {
  const doos = useRef<HTMLDialogElement | null>(null)
  // Dicht staat er niets op de pagina, dus elke keer openen begint met de velden van nu.
  const [open, setOpen] = useState(begin)
  const [fout, setFout] = useState("")
  return (
    <>
      <button type="button" className={className} onClick={() => { setFout(""); setOpen(true) }}>{knop}</button>
      {open && (
        <dialog
          ref={(d) => {
            doos.current = d
            if (d && !d.open) d.showModal()
          }}
          aria-label={titel}
          onClose={() => setOpen(false)}
          onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
        >
          <form
            // Ging het mis, dan blijft staan wat je invulde; React maakt een formulier anders altijd leeg.
            onReset={(e) => e.preventDefault()}
            action={async (d) => {
              const mis = await actie(d)
              setFout(mis || "")
              if (mis) return
              doos.current?.close()
              meld(klaar)
            }}
          >
            <h2>{titel}</h2>
            {uitleg && <p className="dim">{uitleg}</p>}
            <div className="velden">{children}</div>
            {fout && <p role="alert" className="rood fout">{fout}</p>}
            <div className="rij">
              <Knop className="knop vol">{bewaar}</Knop>
              <button type="button" className="knop" onClick={() => doos.current?.close()}>Niet doen</button>
            </div>
          </form>
        </dialog>
      )}
    </>
  )
}

/** Een formulier dat gewoon op de pagina staat, met onderaan één knop. */
export function Vorm({ bewaar = "Opslaan", klaar = "Opgeslagen", bezig, actie, naast, children }: { bewaar?: string; klaar?: string; bezig?: string; actie: Bewaar; naast?: React.ReactNode; children: React.ReactNode }) {
  const [fout, setFout] = useState("")
  const mislukt = useRef(false)
  return (
    <form
      className="vorm"
      onReset={(e) => mislukt.current && e.preventDefault()}
      action={async (d) => {
        const mis = await actie(d)
        mislukt.current = !!mis
        setFout(mis || "")
        if (!mis) meld(klaar)
      }}
    >
      {children}
      {fout && <p role="alert" className="rood fout">{fout}</p>}
      <div className="rij onderaan"><Knop className="knop vol" bezig={bezig}>{bewaar}</Knop>{naast}</div>
    </form>
  )
}

/** Weghalen dat niet terug kan: eerst het woord "verwijderen" typen. De actie controleert dat woord zelf ook. */
export function Verwijder({ wat, knop = "Verwijderen", className = "link", actie }: { wat: string; knop?: React.ReactNode; className?: string; actie: Bewaar }) {
  return (
    <Venster knop={knop} className={className} titel={`${wat} verwijderen`} uitleg="Dit kan niet terug." bewaar="Verwijderen" klaar="Verwijderd" actie={actie}>
      <label className="heel">Typ het woord verwijderen<input name="bevestig" required pattern="\s*[Vv]erwijderen\s*" title="Typ het woord verwijderen" autoComplete="off" /></label>
    </Venster>
  )
}

/** Wat je niet elke dag nodig hebt, achter één knop. Dicht bij Escape en bij een klik ernaast. */
export function Meer({ bij, children }: { bij: string; children: React.ReactNode }) {
  const doos = useRef<HTMLDetailsElement>(null)
  return (
    <details
      ref={doos}
      className="meer"
      onKeyDown={(e) => {
        if (e.key !== "Escape" || !doos.current?.open || (e.target as Element).closest("dialog")) return
        doos.current.open = false
        doos.current.querySelector("summary")?.focus()
      }}
      onBlur={(e) => {
        const naar = e.relatedTarget as Node | null
        if (naar && !e.currentTarget.contains(naar)) e.currentTarget.open = false
      }}
    >
      <summary className="knop">Meer<span className="weg-uit-beeld"> bij {bij}</span></summary>
      <div>{children}</div>
    </details>
  )
}

/** Kopieert het hele adres van een pagina, bijvoorbeeld de privélink van een offerte. */
export function Kopieer({ pad, className = "link", children = "Link kopiëren" }: { pad: string; className?: string; children?: React.ReactNode }) {
  return (
    <button
      type="button"
      className={className}
      onClick={async () => {
        const adres = new URL(pad, location.origin).toString()
        try {
          await navigator.clipboard.writeText(adres)
          meld("Link gekopieerd")
        } catch {
          prompt("Kopieer de link:", adres)
        }
      }}
    >
      {children}
    </button>
  )
}

/** Een tekst kopiëren, bijvoorbeeld een appje dat Nick zelf verstuurt. */
export function KopieerTekst({ tekst, wat }: { tekst: string; wat: string }) {
  return (
    <button
      type="button"
      className="knop"
      style={{ justifySelf: "start", marginTop: 8 }}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(tekst)
          meld("Gekopieerd. Versturen doe je zelf.")
        } catch {
          meld("Kopiëren lukte niet. Selecteer de tekst met de hand.")
        }
      }}
    >
      Kopieer<span className="weg-uit-beeld">: {wat}</span>
    </button>
  )
}
